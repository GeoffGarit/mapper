import type { RoadPedestrianProfile, RoadPedestrianRouteLocation } from "./pedestrian-routing";
import type { RoadRouteLocation, RoadVehicleProfile } from "./routing";

export const SAVED_ROAD_ROUTE_SCHEMA_VERSION = 1 as const;
export const DEFAULT_SAVED_ROAD_ROUTE_COLOR = "#22C55E";

export type RoadRouteTravelMode = "PEDESTRIAN" | "VEHICLE";

export type SavedRoadRouteStop = {
  id: string;
  location: RoadPedestrianRouteLocation | RoadRouteLocation;
  name: string;
};

export type SavedRoadRoute = {
  color: string;
  id: string;
  name: string;
  pedestrianProfile?: Partial<RoadPedestrianProfile>;
  schemaVersion: typeof SAVED_ROAD_ROUTE_SCHEMA_VERSION;
  stops: SavedRoadRouteStop[];
  travelMode: RoadRouteTravelMode;
  vehicleProfile?: Partial<RoadVehicleProfile>;
};

export type SavedRoadRouteCollection = {
  routes: SavedRoadRoute[];
  schemaVersion: typeof SAVED_ROAD_ROUTE_SCHEMA_VERSION;
};

export type SavedRoadRouteInput = Omit<SavedRoadRoute, "color" | "schemaVersion"> & { color?: string };

export function isSavedRoadRouteColor(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}

export function createSavedRoadRoute(input: SavedRoadRouteInput): SavedRoadRoute {
  const color = input.color ?? DEFAULT_SAVED_ROAD_ROUTE_COLOR;
  if (!isSavedRoadRouteColor(color)) throw new TypeError("A route color must be a six-digit hexadecimal color.");
  if (!input.id.trim() || !input.name.trim()) throw new TypeError("A saved route requires an id and a name.");
  if (input.stops.length < 2 || input.stops.some((stop) => !stop.id.trim() || !stop.name.trim())) {
    throw new TypeError("A saved route requires at least two named stops.");
  }
  return {
    ...input,
    color: color.toUpperCase(),
    name: input.name.trim(),
    schemaVersion: SAVED_ROAD_ROUTE_SCHEMA_VERSION,
    stops: input.stops.map((stop) => ({ ...stop, name: stop.name.trim() })),
  };
}

export function createSavedRoadRouteCollection(routes: SavedRoadRoute[] = []): SavedRoadRouteCollection {
  return { routes: [...routes], schemaVersion: SAVED_ROAD_ROUTE_SCHEMA_VERSION };
}

export function upsertSavedRoadRoute(collection: SavedRoadRouteCollection, route: SavedRoadRoute): SavedRoadRouteCollection {
  const index = collection.routes.findIndex((candidate) => candidate.id === route.id);
  return {
    ...collection,
    routes: index < 0
      ? [...collection.routes, route]
      : collection.routes.map((candidate) => candidate.id === route.id ? route : candidate),
  };
}

export function removeSavedRoadRoute(collection: SavedRoadRouteCollection, routeId: string): SavedRoadRouteCollection {
  return { ...collection, routes: collection.routes.filter((route) => route.id !== routeId) };
}
