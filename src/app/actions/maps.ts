"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser, requireUser } from "@/lib/auth";
import { getDatabase } from "@/lib/database";
import { findMapTheme } from "@/lib/map-themes";
import {
  getMapAccess,
  inviteUserToMap,
  isMapRole,
  isMapVisibility,
} from "@/lib/maps";
import { isBrushShape, type BrushShape, type EraserScope } from "@/lib/water-areas";
import { ROAD_MEDIAN_TYPES, ROAD_PRESET_CATEGORIES, type RoadPresetData } from "@/lib/road-presets";
import { splitRoadsAtIntersections } from "@/lib/road-network";
import type { RoadSegmentData } from "@/components/road-segment-layer";
import type { Point } from "@/lib/map-viewport";

export type MapFormState = { error: string | null };
export type EditMapFormState = { error: string | null; success: string | null };
export type InviteFormState = { error: string | null; success: string | null };

const mapSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500),
  visibility: z.unknown().refine(isMapVisibility),
});

const createMapSchema = mapSchema.extend({
  defaultThemeId: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
});

const invitationSchema = z.object({
  email: z.string().trim().email(),
  role: z.unknown().refine(isMapRole),
});

const waterAreaSchema = z.object({
  brushShape: z.unknown().refine(isBrushShape),
  brushWidth: z.number().min(2).max(500),
  points: z
    .array(z.object({ x: z.number().finite(), y: z.number().finite() }))
    .min(1)
    .max(10_000),
});

const waterMetadataSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500),
});

const areaDeletionSchema = z.object({
  waterIds: z.array(z.string().min(1)).max(10_000),
  forestIds: z.array(z.string().min(1)).max(10_000),
  reliefIds: z.array(z.string().min(1)).max(10_000),
});

const eraserStrokeSchema = waterAreaSchema.extend({
  scope: z.enum(["ALL", "WATER", "FORESTS", "RELIEF"]),
  waterAreaIds: z.array(z.string().min(1)).max(10_000),
  forestAreaIds: z.array(z.string().min(1)).max(10_000),
  reliefAreaIds: z.array(z.string().min(1)).max(10_000),
});

const splitAreaSchema = z.object({
  kind: z.enum(["WATER", "FORESTS", "RELIEF"]),
  areaId: z.string().min(1),
  eraserId: z.string().min(1),
  fragments: z.array(z.array(z.object({ x: z.number().finite(), y: z.number().finite() })).min(1).max(10_000)).max(1_000),
});

const roadPresetSchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.enum(ROAD_PRESET_CATEGORIES),
  lanesForward: z.number().int().min(0).max(8),
  lanesBackward: z.number().int().min(0).max(8),
  divided: z.boolean(),
  medianWidth: z.number().min(0).max(100),
  medianType: z.enum(ROAD_MEDIAN_TYPES),
  sidewalkLeft: z.boolean(),
  sidewalkRight: z.boolean(),
  cycleTrackLeft: z.boolean(),
  cycleTrackRight: z.boolean(),
  motorway: z.boolean(),
  defaultSpeed: z.number().int().min(1).max(300),
})
  .refine((value) => value.lanesForward + value.lanesBackward > 0, { path: ["lanesForward"] })
  .refine((value) => !value.motorway || value.category === "RURAL", { path: ["motorway"] });

const roadSegmentSchema = z.object({
  preset: z.object({ id: z.string().min(1), isCustom: z.boolean() }).and(roadPresetSchema),
  speed: z.number().int().min(1).max(300),
  method: z.enum(["STRAIGHT", "CURVE", "MIXED"]),
  points: z.array(z.object({ x: z.number().finite(), y: z.number().finite() })).min(2).max(10_000),
});

const roadMetadataSchema = z.object({
  segmentIds: z.array(z.string().min(1)).min(1).max(10_000),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500),
  preset: z.object({ id: z.string().min(1), isCustom: z.boolean() }).and(roadPresetSchema),
  speed: z.number().int().min(1).max(300),
});

const roadAxisDeletionSchema = z.array(z.string().min(1)).min(1).max(10_000);

export async function createMapAction(
  _state: MapFormState,
  formData: FormData,
): Promise<MapFormState> {
  const data = createMapSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    visibility: formData.get("visibility"),
    defaultThemeId: formData.get("defaultThemeId") ?? undefined,
  });

  if (!data.success) {
    return { error: "Vérifiez le nom, la description et la confidentialité." };
  }

  const user = await requireUser();
  const requestedThemeId = data.data.defaultThemeId
    ?? (user.theme === "DARK" ? "mapper-dark" : "mapper-light");
  const defaultThemeId = await findMapTheme(requestedThemeId)
    ? requestedThemeId
    : "mapper-light";
  let map: { id: string };

  try {
    map = await getDatabase().mapDocument.create({
      data: {
        name: data.data.name,
        description: data.data.description,
        visibility: data.data.visibility,
        creatorId: user.id,
        defaultThemeId,
        themePreferences: {
          create: { userId: user.id, themeId: defaultThemeId },
        },
      },
      select: { id: true },
    });
  } catch {
    return { error: "La carte n’a pas pu être créée." };
  }

  redirect(`/maps/${map.id}`);
}

export async function updateMapThemeAction(
  mapId: string,
  themeId: string,
): Promise<boolean> {
  if (!await findMapTheme(themeId)) {
    return false;
  }

  const user = await getCurrentUser();
  if (!user) {
    return false;
  }

  const access = await getMapAccess(mapId, user.id);
  if (!access?.canEdit) {
    return false;
  }

  const database = getDatabase();
  await database.$transaction(async (transaction) => {
    await transaction.mapThemePreference.upsert({
      where: { mapId_userId: { mapId, userId: user.id } },
      create: { mapId, userId: user.id, themeId },
      update: { themeId },
    });

    if (access.isOwner) {
      await transaction.mapDocument.update({
        where: { id: mapId },
        data: { defaultThemeId: themeId },
      });
    }
  });

  revalidatePath(`/maps/${mapId}`);
  return true;
}

export async function updateMapAction(
  mapId: string,
  _state: EditMapFormState,
  formData: FormData,
): Promise<EditMapFormState> {
  const data = mapSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    visibility: formData.get("visibility"),
  });

  if (!data.success) {
    return {
      error: "Vérifiez le nom, la description et la confidentialité.",
      success: null,
    };
  }

  const user = await requireUser();
  const result = await getDatabase().mapDocument.updateMany({
    where: { id: mapId, creatorId: user.id },
    data: data.data,
  });

  if (result.count === 0) {
    return { error: "Cette carte ne peut pas être modifiée.", success: null };
  }

  revalidatePath("/workspace");
  revalidatePath(`/maps/${mapId}`);
  return { error: null, success: "Carte mise à jour." };
}

export async function deleteMapAction(mapId: string): Promise<void> {
  const user = await requireUser();
  const result = await getDatabase().mapDocument.deleteMany({
    where: { id: mapId, creatorId: user.id },
  });

  if (result.count === 0) {
    return;
  }

  revalidatePath("/workspace");
  revalidatePath("/library");
  redirect("/workspace");
}

export async function inviteMapAction(
  mapId: string,
  _state: InviteFormState,
  formData: FormData,
): Promise<InviteFormState> {
  const data = invitationSchema.safeParse({
    email: formData.get("email"),
    role: formData.get("role"),
  });

  if (!data.success) {
    return { error: "Renseignez un e-mail et un rôle valides.", success: null };
  }

  const user = await requireUser();
  const result = await inviteUserToMap({
    mapId,
    inviterId: user.id,
    email: data.data.email,
    role: data.data.role,
  });

  if (result === "FORBIDDEN") {
    return { error: "Seul le créateur peut gérer les invitations.", success: null };
  }
  if (result === "NOT_FOUND") {
    return { error: "Aucun compte ne correspond à cet e-mail.", success: null };
  }
  if (result === "OWNER") {
    return { error: "Le créateur possède déjà tous les droits.", success: null };
  }

  revalidatePath(`/maps/${mapId}`);
  revalidatePath("/workspace");
  return { error: null, success: "Invitation enregistrée." };
}

export async function createWaterAreaAction(
  mapId: string,
  input: { brushShape: BrushShape; brushWidth: number; points: { x: number; y: number }[] },
) {
  const data = waterAreaSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!data.success || !user) return null;
  const access = await getMapAccess(mapId, user.id);
  if (!access?.canEdit) return null;
  return getDatabase().waterArea.create({
    data: { mapId, ...data.data },
    select: { id: true, name: true, description: true, brushShape: true, brushWidth: true, points: true },
  });
}

export async function updateWaterAreaAction(
  waterAreaId: string,
  input: { name: string; description: string },
): Promise<boolean> {
  const data = waterMetadataSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!data.success || !user) return false;
  const area = await getDatabase().waterArea.findUnique({ where: { id: waterAreaId }, select: { mapId: true } });
  if (!area) return false;
  const access = await getMapAccess(area.mapId, user.id);
  if (!access?.canEdit) return false;
  await getDatabase().waterArea.update({ where: { id: waterAreaId }, data: data.data });
  return true;
}

export async function createForestAreaAction(
  mapId: string,
  input: { brushShape: BrushShape; brushWidth: number; points: { x: number; y: number }[] },
) {
  const data = waterAreaSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!data.success || !user) return null;
  const access = await getMapAccess(mapId, user.id);
  if (!access?.canEdit) return null;
  return getDatabase().forestArea.create({
    data: { mapId, ...data.data },
    select: { id: true, name: true, description: true, brushShape: true, brushWidth: true, points: true },
  });
}

export async function updateForestAreaAction(
  forestAreaId: string,
  input: { name: string; description: string },
): Promise<boolean> {
  const data = waterMetadataSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!data.success || !user) return false;
  const area = await getDatabase().forestArea.findUnique({ where: { id: forestAreaId }, select: { mapId: true } });
  if (!area) return false;
  const access = await getMapAccess(area.mapId, user.id);
  if (!access?.canEdit) return false;
  await getDatabase().forestArea.update({ where: { id: forestAreaId }, data: data.data });
  return true;
}

export async function createReliefAreaAction(
  mapId: string,
  input: { brushShape: BrushShape; brushWidth: number; points: { x: number; y: number }[] },
) {
  const data = waterAreaSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!data.success || !user) return null;
  const access = await getMapAccess(mapId, user.id);
  if (!access?.canEdit) return null;
  return getDatabase().reliefArea.create({
    data: { mapId, ...data.data },
    select: { id: true, name: true, description: true, brushShape: true, brushWidth: true, points: true },
  });
}

export async function updateReliefAreaAction(
  reliefAreaId: string,
  input: { name: string; description: string },
): Promise<boolean> {
  const data = waterMetadataSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!data.success || !user) return false;
  const area = await getDatabase().reliefArea.findUnique({ where: { id: reliefAreaId }, select: { mapId: true } });
  if (!area) return false;
  const access = await getMapAccess(area.mapId, user.id);
  if (!access?.canEdit) return false;
  await getDatabase().reliefArea.update({ where: { id: reliefAreaId }, data: data.data });
  return true;
}

export async function deleteAllMapObjectsAction(mapId: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  const access = await getMapAccess(mapId, user.id);
  if (!access?.canEdit) return false;
  await getDatabase().waterArea.deleteMany({ where: { mapId } });
  await getDatabase().forestArea.deleteMany({ where: { mapId } });
  await getDatabase().reliefArea.deleteMany({ where: { mapId } });
  await getDatabase().eraserStroke.deleteMany({ where: { mapId } });
  await getDatabase().roadSegment.deleteMany({ where: { mapId } });
  return true;
}

export async function createEraserStrokeAction(
  mapId: string,
  input: { scope: EraserScope; brushShape: BrushShape; brushWidth: number; points: { x: number; y: number }[]; waterAreaIds: string[]; forestAreaIds: string[]; reliefAreaIds: string[] },
) {
  const data = eraserStrokeSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!data.success || !user) return null;
  const access = await getMapAccess(mapId, user.id);
  if (!access?.canEdit) return null;
  return getDatabase().eraserStroke.create({
    data: { mapId, ...data.data },
    select: { id: true, scope: true, brushShape: true, brushWidth: true, points: true, waterAreaIds: true, forestAreaIds: true, reliefAreaIds: true },
  });
}

export async function deleteMapAreasAction(
  mapId: string,
  input: { waterIds: string[]; forestIds: string[]; reliefIds: string[] },
): Promise<boolean> {
  const data = areaDeletionSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!data.success || !user) return false;
  const access = await getMapAccess(mapId, user.id);
  if (!access?.canEdit) return false;
  await getDatabase().waterArea.deleteMany({ where: { mapId, id: { in: data.data.waterIds } } });
  await getDatabase().forestArea.deleteMany({ where: { mapId, id: { in: data.data.forestIds } } });
  await getDatabase().reliefArea.deleteMany({ where: { mapId, id: { in: data.data.reliefIds } } });
  return true;
}

export async function createRoadPresetAction(mapId: string, input: {
  name: string;
  category: "PEDESTRIAN" | "URBAN" | "RURAL";
  lanesForward: number;
  lanesBackward: number;
  divided: boolean;
  medianWidth: number;
  medianType: "NONE" | "GRASS" | "PLANTED" | "PAVED";
  sidewalkLeft: boolean;
  sidewalkRight: boolean;
  cycleTrackLeft: boolean;
  cycleTrackRight: boolean;
  motorway: boolean;
  defaultSpeed: number;
}) {
  const data = roadPresetSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!data.success || !user) return null;
  const access = await getMapAccess(mapId, user.id);
  if (!access?.canEdit) return null;
  const normalized = data.data.motorway
    ? { ...data.data, divided: true, sidewalkLeft: false, sidewalkRight: false, cycleTrackLeft: false, cycleTrackRight: false, medianType: "NONE" as const }
    : data.data.divided
      ? data.data
      : { ...data.data, medianWidth: 0, medianType: "NONE" as const };
  const database = getDatabase();
  const duplicate = await database.mapRoadPreset.findFirst({ where: { mapId, preset: { name: normalized.name } } });
  if (duplicate) return null;
  try {
    return await database.roadPreset.create({
      data: { ...normalized, mapSelections: { create: { mapId } } },
      select: { id: true, name: true, category: true, lanesForward: true, lanesBackward: true, divided: true, medianWidth: true, medianType: true, sidewalkLeft: true, sidewalkRight: true, cycleTrackLeft: true, cycleTrackRight: true, motorway: true, defaultSpeed: true },
    });
  } catch {
    return null;
  }
}

export async function createRoadSegmentAction(mapId: string, input: {
  preset: RoadPresetData;
  speed: number;
  method: "STRAIGHT" | "CURVE" | "MIXED";
  points: { x: number; y: number }[];
}) {
  const data = roadSegmentSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!data.success || !user) return null;
  const access = await getMapAccess(mapId, user.id);
  if (!access?.canEdit) return null;
  return getDatabase().$transaction(async (transaction) => {
    const existing = await transaction.roadSegment.findMany({ where: { mapId }, orderBy: { createdAt: "asc" } });
    const start = data.data.points[0];
    const endpointMatches: { road: (typeof existing)[number]; endpoint: "START" | "END" }[] = [];
    existing.forEach((road) => {
      const points = road.points as unknown as Point[];
      const first = points[0];
      const end = (road.points as unknown as Point[]).at(-1);
      if (end && Math.hypot(end.x - start.x, end.y - start.y) < 0.001) endpointMatches.push({ road, endpoint: "END" });
      else if (first && Math.hypot(first.x - start.x, first.y - start.y) < 0.001) endpointMatches.push({ road, endpoint: "START" });
    });
    const continuation = endpointMatches.length === 1
      && (endpointMatches[0].road.preset as unknown as RoadPresetData).id === data.data.preset.id
      && endpointMatches[0].road.speed === data.data.speed
      ? endpointMatches[0]
      : null;
    if (continuation) {
      const previousPoints = continuation.road.points as unknown as Point[];
      await transaction.roadSegment.update({
        where: { id: continuation.road.id },
        data: {
          preset: data.data.preset,
          speed: data.data.speed,
          method: continuation.road.method === data.data.method ? continuation.road.method : "MIXED",
          points: continuation.endpoint === "END"
            ? [...previousPoints, ...data.data.points.slice(1)]
            : [...data.data.points.slice(1).reverse(), ...previousPoints],
        },
      });
    } else {
      await transaction.roadSegment.create({
        data: { mapId, preset: data.data.preset, speed: data.data.speed, method: data.data.method, points: data.data.points },
      });
    }
    const stored = await transaction.roadSegment.findMany({ where: { mapId }, orderBy: { createdAt: "asc" } });
    const roads = stored.map((road): RoadSegmentData => ({
      id: road.id,
      name: road.name,
      description: road.description,
      preset: road.preset as unknown as RoadPresetData,
      speed: road.speed,
      method: road.method,
      points: road.points as unknown as Point[],
    }));
    const fragments = splitRoadsAtIntersections(roads);
    const fragmentCounts = new Map<string, number>();
    fragments.forEach(({ source }) => fragmentCounts.set(source.id, (fragmentCounts.get(source.id) ?? 0) + 1));
    const splitIds = [...fragmentCounts].filter(([, count]) => count > 1).map(([id]) => id);
    if (splitIds.length) {
      await transaction.roadSegment.deleteMany({ where: { mapId, id: { in: splitIds } } });
      for (const fragment of fragments.filter(({ source }) => splitIds.includes(source.id))) {
        await transaction.roadSegment.create({
          data: {
            mapId,
            name: fragment.source.name,
            description: fragment.source.description,
            preset: fragment.source.preset,
            speed: fragment.source.speed,
            method: fragment.source.method,
            points: fragment.points,
          },
        });
      }
    }
    return transaction.roadSegment.findMany({
      where: { mapId },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, description: true, preset: true, speed: true, method: true, points: true },
    });
  });
}

export async function updateRoadAxisAction(mapId: string, input: { segmentIds: string[]; name: string; description: string; preset: RoadPresetData; speed: number }): Promise<boolean> {
  const data = roadMetadataSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!data.success || !user) return false;
  const access = await getMapAccess(mapId, user.id);
  if (!access?.canEdit) return false;
  const result = await getDatabase().roadSegment.updateMany({
    where: { mapId, id: { in: data.data.segmentIds } },
    data: { name: data.data.name, description: data.data.description, preset: data.data.preset, speed: data.data.speed },
  });
  return result.count === data.data.segmentIds.length;
}

export async function deleteRoadAxisAction(mapId: string, segmentIds: string[]): Promise<boolean> {
  const data = roadAxisDeletionSchema.safeParse(segmentIds);
  const user = await getCurrentUser();
  if (!data.success || !user) return false;
  const access = await getMapAccess(mapId, user.id);
  if (!access?.canEdit) return false;
  const result = await getDatabase().roadSegment.deleteMany({ where: { mapId, id: { in: data.data } } });
  return result.count === data.data.length;
}

export async function deleteRoadPresetAction(mapId: string, presetId: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user || !presetId) return false;
  const access = await getMapAccess(mapId, user.id);
  if (!access?.canEdit) return false;
  const database = getDatabase();
  const result = await database.mapRoadPreset.deleteMany({ where: { mapId, presetId } });
  if (result.count > 0) await database.roadPreset.deleteMany({ where: { id: presetId, defaultSelection: null, mapSelections: { none: {} } } });
  return result.count > 0;
}

export async function splitMapAreaAction(input: {
  kind: "WATER" | "FORESTS" | "RELIEF";
  areaId: string;
  eraserId: string;
  fragments: { x: number; y: number }[][];
}) {
  const data = splitAreaSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!data.success || !user) return null;
  const database = getDatabase();
  let source: { id: string; mapId: string; name: string; description: string; brushShape: BrushShape; brushWidth: number } | null;
  if (data.data.kind === "WATER") {
    source = await database.waterArea.findUnique({ where: { id: data.data.areaId } });
  } else if (data.data.kind === "FORESTS") {
    source = await database.forestArea.findUnique({ where: { id: data.data.areaId } });
  } else {
    source = await database.reliefArea.findUnique({ where: { id: data.data.areaId } });
  }
  if (!source) return null;
  const access = await getMapAccess(source.mapId, user.id);
  if (!access?.canEdit) return null;

  return database.$transaction(async (transaction) => {
    const common = {
      mapId: source.mapId,
      name: source.name,
      description: source.description,
      brushShape: source.brushShape,
      brushWidth: source.brushWidth,
    };
    if (data.data.kind === "WATER") {
      await transaction.waterArea.delete({ where: { id: source.id } });
      const created = await Promise.all(data.data.fragments.map((points) => transaction.waterArea.create({ data: { ...common, points } })));
      const erasers = await transaction.eraserStroke.findMany({ where: { mapId: source.mapId, waterAreaIds: { has: source.id } }, select: { id: true, waterAreaIds: true } });
      await Promise.all(erasers.map((stroke) => transaction.eraserStroke.update({
        where: { id: stroke.id },
        data: { waterAreaIds: { set: [...stroke.waterAreaIds.filter((id) => id !== source.id), ...created.map((area) => area.id)] } },
      })));
      return created;
    }
    if (data.data.kind === "FORESTS") {
      await transaction.forestArea.delete({ where: { id: source.id } });
      const created = await Promise.all(data.data.fragments.map((points) => transaction.forestArea.create({ data: { ...common, points } })));
      const erasers = await transaction.eraserStroke.findMany({ where: { mapId: source.mapId, forestAreaIds: { has: source.id } }, select: { id: true, forestAreaIds: true } });
      await Promise.all(erasers.map((stroke) => transaction.eraserStroke.update({
        where: { id: stroke.id },
        data: { forestAreaIds: { set: [...stroke.forestAreaIds.filter((id) => id !== source.id), ...created.map((area) => area.id)] } },
      })));
      return created;
    }
    await transaction.reliefArea.delete({ where: { id: source.id } });
    const created = await Promise.all(data.data.fragments.map((points) => transaction.reliefArea.create({ data: { ...common, points } })));
    const erasers = await transaction.eraserStroke.findMany({ where: { mapId: source.mapId, reliefAreaIds: { has: source.id } }, select: { id: true, reliefAreaIds: true } });
    await Promise.all(erasers.map((stroke) => transaction.eraserStroke.update({
      where: { id: stroke.id },
      data: { reliefAreaIds: { set: [...stroke.reliefAreaIds.filter((id) => id !== source.id), ...created.map((area) => area.id)] } },
    })));
    return created;
  });
}
