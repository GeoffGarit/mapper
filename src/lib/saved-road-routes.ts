import { z } from "zod";

import {
  createSavedRoadRoute,
  isSavedRoadRouteColor,
  type RoadPedestrianProfile,
  type RoadVehicleProfile,
  type SavedRoadRoute,
  type SavedRoadRouteStop,
} from "@mapper/road-routing";
import { getDatabase } from "@/lib/database";
import { getMapAccess } from "@/lib/maps";

const pointSchema = z.object({ x: z.number().finite(), y: z.number().finite() });
const vehicleLocationSchema = z.object({
  distanceAlongRoad: z.number().finite().nonnegative(),
  point: pointSchema,
  roadId: z.string().min(1),
});
const pedestrianLocationSchema = z.object({
  distanceAlongPath: z.number().finite().nonnegative(),
  pathId: z.string().min(1),
  pathKind: z.enum(["CROSSWALK", "DEDICATED", "SIDEWALK_CONNECTION", "SIDEWALK_LEFT", "SIDEWALK_RIGHT"]),
  point: pointSchema,
  roadId: z.string().min(1),
});
const stopSchema = z.object({
  id: z.string().trim().min(1).max(100),
  location: z.union([vehicleLocationSchema, pedestrianLocationSchema]),
  name: z.string().trim().min(1).max(100),
});
const savedRouteInputSchema = z.object({
  color: z.string().refine(isSavedRoadRouteColor),
  name: z.string().trim().min(1).max(100),
  pedestrianProfile: z.object({ walkingSpeedKph: z.number().positive().max(30).optional() }).optional(),
  stops: z.array(stopSchema).min(2).max(1_000),
  travelMode: z.enum(["PEDESTRIAN", "VEHICLE"]),
  vehicleProfile: z.object({
    accelerationMps2: z.number().positive().max(30).optional(),
    decelerationMps2: z.number().positive().max(30).optional(),
    maxSpeedKph: z.number().nonnegative().max(500).optional(),
  }).optional(),
}).superRefine((route, context) => {
  const locationMatchesMode = route.stops.every((stop) => route.travelMode === "PEDESTRIAN"
    ? "pathId" in stop.location
    : "distanceAlongRoad" in stop.location);
  if (!locationMatchesMode) context.addIssue({ code: "custom", message: "Le type des arrêts ne correspond pas au mode de déplacement.", path: ["stops"] });
});

export type MapSavedRoadRouteInput = {
  color: string;
  name: string;
  pedestrianProfile?: Partial<RoadPedestrianProfile>;
  stops: SavedRoadRouteStop[];
  travelMode: "PEDESTRIAN" | "VEHICLE";
  vehicleProfile?: Partial<RoadVehicleProfile>;
};

type SavedRouteRecord = {
  color: string;
  id: string;
  name: string;
  pedestrianProfile: unknown;
  stops: unknown;
  travelMode: "PEDESTRIAN" | "VEHICLE";
  vehicleProfile: unknown;
};

function fromRecord(record: SavedRouteRecord): SavedRoadRoute {
  return createSavedRoadRoute({
    color: record.color,
    id: record.id,
    name: record.name,
    ...(record.pedestrianProfile ? { pedestrianProfile: record.pedestrianProfile as Partial<RoadPedestrianProfile> } : {}),
    stops: record.stops as SavedRoadRouteStop[],
    travelMode: record.travelMode,
    ...(record.vehicleProfile ? { vehicleProfile: record.vehicleProfile as Partial<RoadVehicleProfile> } : {}),
  });
}

function databaseData(input: z.infer<typeof savedRouteInputSchema>) {
  return {
    color: input.color.toUpperCase(),
    name: input.name,
    pedestrianProfile: input.pedestrianProfile,
    stops: input.stops,
    travelMode: input.travelMode,
    vehicleProfile: input.vehicleProfile,
  };
}

export async function listMapSavedRoadRoutes(mapId: string, userId?: string): Promise<SavedRoadRoute[] | null> {
  const access = await getMapAccess(mapId, userId);
  if (!access?.canRead) return null;
  return access.map.savedRoadRoutes.map((record) => fromRecord(record as SavedRouteRecord));
}

export async function createMapSavedRoadRoute(mapId: string, userId: string, input: MapSavedRoadRouteInput): Promise<SavedRoadRoute | null> {
  const parsed = savedRouteInputSchema.safeParse(input);
  if (!parsed.success) return null;
  const access = await getMapAccess(mapId, userId);
  if (!access?.canEdit) return null;
  const record = await getDatabase().savedRoadRoute.create({ data: { mapId, ...databaseData(parsed.data) } });
  return fromRecord(record as SavedRouteRecord);
}

export async function updateMapSavedRoadRoute(mapId: string, routeId: string, userId: string, input: MapSavedRoadRouteInput): Promise<SavedRoadRoute | null> {
  const parsed = savedRouteInputSchema.safeParse(input);
  if (!parsed.success) return null;
  const access = await getMapAccess(mapId, userId);
  if (!access?.canEdit) return null;
  const result = await getDatabase().savedRoadRoute.updateMany({ where: { id: routeId, mapId }, data: databaseData(parsed.data) });
  if (result.count !== 1) return null;
  const record = await getDatabase().savedRoadRoute.findUnique({ where: { id: routeId } });
  return record ? fromRecord(record as SavedRouteRecord) : null;
}

export async function deleteMapSavedRoadRoute(mapId: string, routeId: string, userId: string): Promise<boolean> {
  const access = await getMapAccess(mapId, userId);
  if (!access?.canEdit) return false;
  const result = await getDatabase().savedRoadRoute.deleteMany({ where: { id: routeId, mapId } });
  return result.count === 1;
}
