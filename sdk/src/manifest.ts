import { z } from "zod";

export const MAP_THEME_SDK_VERSION = 1 as const;

const colorSchema = z.string().regex(/^#[0-9a-f]{6}([0-9a-f]{2})?$/i);

export const mapThemeManifestSchema = z.strictObject({
  schemaVersion: z.literal(MAP_THEME_SDK_VERSION),
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(64),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300),
  mode: z.enum(["LIGHT", "DARK"]),
  author: z.string().trim().min(1).max(80).optional(),
  license: z.string().trim().min(1).max(80).optional(),
  canvas: z.strictObject({
    canvas: colorSchema,
    surface: colorSchema,
    ink: colorSchema,
    muted: colorSchema,
    line: colorSchema,
    accent: colorSchema,
    accentStrong: colorSchema,
    grid: colorSchema,
  }),
  topography: z.strictObject({
    forest: colorSchema,
    forestOutline: colorSchema,
    water: colorSchema,
    waterOutline: colorSchema,
    relief: colorSchema,
    reliefOutline: colorSchema,
  }).optional(),
  roads: z.strictObject({
    surface: colorSchema,
    motorwaySurface: colorSchema.optional(),
    motorwayLaneMarking: colorSchema.optional(),
    motorwayCenterLine: colorSchema.optional(),
    motorwayDirectionArrow: colorSchema.optional(),
    motorwayOutline: colorSchema.optional(),
    surfaceEffect: z.enum(["NONE", "ASPHALT", "PAVED", "GRAVEL"]).optional(),
    urbanSurfaceEffect: z.enum(["NONE", "ASPHALT", "PAVED", "GRAVEL"]).optional(),
    ruralSurfaceEffect: z.enum(["NONE", "ASPHALT", "PAVED", "GRAVEL"]).optional(),
    pedestrianSurfaceEffect: z.enum(["NONE", "ASPHALT", "PAVED", "GRAVEL"]).optional(),
    sidewalkSurfaceEffect: z.enum(["NONE", "ASPHALT", "PAVED", "GRAVEL"]).optional(),
    cycleTrackSurfaceEffect: z.enum(["NONE", "ASPHALT", "PAVED", "GRAVEL"]).optional(),
    pavingJoint: colorSchema.optional(),
    pedestrianSurface: colorSchema,
    sidewalk: colorSchema,
    cycleTrack: colorSchema,
    laneMarking: colorSchema,
    centerLine: colorSchema,
    directionArrow: colorSchema,
    outline: colorSchema,
    outlineWidth: z.number().min(0).max(3).optional(),
    medianGrass: colorSchema,
    medianPlanted: colorSchema,
    medianPaved: colorSchema,
    barrierOuter: colorSchema,
    barrierInner: colorSchema,
    barrierStripe: colorSchema,
    showLaneMarkings: z.boolean().optional(),
    showCenterLine: z.boolean().optional(),
    showMedians: z.boolean().optional(),
    showBarriers: z.boolean().optional(),
    showCrosswalks: z.boolean().optional(),
    showDividedDirectionArrows: z.boolean().optional(),
    laneDash: z.string().regex(/^\d+(\.\d+)? \d+(\.\d+)?$/),
    centerDash: z.string().regex(/^\d+(\.\d+)? \d+(\.\d+)?$/),
  }),
});

export type MapThemeManifest = z.infer<typeof mapThemeManifestSchema>;
export type MapThemeMode = MapThemeManifest["mode"];

export function parseMapThemeManifest(input: unknown): MapThemeManifest {
  return mapThemeManifestSchema.parse(input);
}

export function isMapThemeManifest(input: unknown): input is MapThemeManifest {
  return mapThemeManifestSchema.safeParse(input).success;
}

export function createMapThemeManifest(
  manifest: MapThemeManifest,
): MapThemeManifest {
  return parseMapThemeManifest(manifest);
}
