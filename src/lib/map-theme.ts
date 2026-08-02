import type { CSSProperties } from "react";

import {
  createMapThemeManifest,
  isMapThemeManifest,
  type MapThemeManifest,
} from "@/lib/map-theme-sdk";

type ThemeOverrides = {
  canvas: Partial<MapThemeManifest["canvas"]>;
  topography?: Partial<NonNullable<MapThemeManifest["topography"]>>;
  roads: Partial<MapThemeManifest["roads"]>;
};

const MAPPER_LIGHT_CHROME: MapThemeManifest["canvas"] = {
  canvas: "#f1edff",
  surface: "#fcfaff",
  ink: "#211333",
  muted: "#6f6285",
  line: "#d8cef0",
  accent: "#7c3aed",
  accentStrong: "#5b21b6",
  grid: "#4c1d951a",
};

const MAPPER_DARK_CHROME: MapThemeManifest["canvas"] = {
  canvas: "#0d0418",
  surface: "#160923",
  ink: "#f8f5ff",
  muted: "#b6a9cc",
  line: "#352143",
  accent: "#a78bfa",
  accentStrong: "#c4b5fd",
  grid: "#c4b5fd14",
};

const mapperLight = createMapThemeManifest({
  schemaVersion: 1,
  id: "mapper-light",
  name: "Mapper clair",
  description: "Le rendu clair historique de Mapper.",
  mode: "LIGHT",
  author: "Mapper",
  license: "MIT",
  canvas: MAPPER_LIGHT_CHROME,
  topography: {
    forest: "#166534",
    forestOutline: "#052e16",
    water: "#7dd3fc",
    waterOutline: "#0284c7",
    relief: "#a16207",
    reliefOutline: "#78350f",
  },
  roads: {
    surface: "#374151",
    pedestrianSurface: "#ede8d0",
    sidewalk: "#ede8d0",
    cycleTrack: "#10ac84",
    laneMarking: "#f8fafc",
    centerLine: "#f8fafc",
    directionArrow: "#f8fafc",
    outline: "#94a3b8",
    medianGrass: "#4d7c0f",
    medianPlanted: "#166534",
    medianPaved: "#78716c",
    barrierOuter: "#1e293b",
    barrierInner: "#cbd5e1",
    barrierStripe: "#475569",
    laneDash: "5 4",
    centerDash: "5 4",
  },
});

function variant(
  id: string,
  name: string,
  description: string,
  mode: "LIGHT" | "DARK",
  overrides: ThemeOverrides,
): MapThemeManifest {
  return createMapThemeManifest({
    ...mapperLight,
    id,
    name,
    description,
    mode,
    canvas: { ...mapperLight.canvas, ...overrides.canvas },
    topography: { ...mapperLight.topography!, ...overrides.topography },
    roads: { ...mapperLight.roads, ...overrides.roads },
  });
}

export const BUILT_IN_MAP_THEMES: MapThemeManifest[] = [
  mapperLight,
  variant("mapper-dark", "Mapper sombre", "Le rendu sombre historique de Mapper.", "DARK", {
    canvas: MAPPER_DARK_CHROME,
    roads: {},
  }),
  variant("interstate-light", "Interstate clair", "Signalétique et marquages inspirés du réseau routier nord-américain.", "LIGHT", {
    canvas: { canvas: "#e9efe7", surface: "#f8fbf7", ink: "#17251d", muted: "#607065", line: "#c5d1c7", accent: "#18794e", accentStrong: "#0f5f3c", grid: "#5b755b1c" },
    roads: { surface: "#4b5055", pedestrianSurface: "#d5d0c5", sidewalk: "#d5d0c5", cycleTrack: "#2f8f63", laneMarking: "#f8f6e9", centerLine: "#f4c542", directionArrow: "#f8f6e9", outline: "#6d747a", medianGrass: "#5f7f3d", medianPlanted: "#386641", medianPaved: "#81786d", laneDash: "7 5", centerDash: "12 3" },
  }),
  variant("interstate-dark", "Interstate sombre", "Interstate sur fond nocturne à fort contraste.", "DARK", {
    canvas: { canvas: "#101813", surface: "#18231c", ink: "#f2f7f3", muted: "#a8b8ac", line: "#304237", accent: "#64d69a", accentStrong: "#8ce8b5", grid: "#9bc5a315" },
    roads: { surface: "#343a40", pedestrianSurface: "#b8b1a3", sidewalk: "#b8b1a3", cycleTrack: "#277a53", laneMarking: "#fffdf0", centerLine: "#ffd447", directionArrow: "#fffdf0", outline: "#778087", medianGrass: "#47662f", medianPlanted: "#285533", medianPaved: "#6e675e", laneDash: "7 5", centerDash: "12 3" },
  }),
  variant("continental-50-light", "Continental 50 clair", "Cartographie routière européenne du milieu du XXe siècle.", "LIGHT", {
    canvas: MAPPER_LIGHT_CHROME,
    roads: { surface: "#555d63", surfaceEffect: "NONE", urbanSurfaceEffect: "ASPHALT", ruralSurfaceEffect: "ASPHALT", pedestrianSurfaceEffect: "NONE", sidewalkSurfaceEffect: "NONE", cycleTrackSurfaceEffect: "ASPHALT", pavingJoint: "#343a3f", pedestrianSurface: "#d9dee2", sidewalk: "#b9c2c8", cycleTrack: "#568b70", laneMarking: "#f5f7f6", centerLine: "#f5f7f6", directionArrow: "#edf1ef", outline: "#7b858c", outlineWidth: 0.45, medianGrass: "#4d7c0f", medianPlanted: "#166534", medianPaved: "#747d83", barrierOuter: "#354047", barrierInner: "#d8dee2", barrierStripe: "#65717a", laneDash: "10 6", centerDash: "15 5" },
  }),
  variant("continental-50-dark", "Continental 50 sombre", "Routes européennes des années 1950 sur le socle Mapper sombre.", "DARK", {
    canvas: MAPPER_DARK_CHROME,
    roads: { surface: "#414a50", surfaceEffect: "NONE", urbanSurfaceEffect: "ASPHALT", ruralSurfaceEffect: "ASPHALT", pedestrianSurfaceEffect: "NONE", sidewalkSurfaceEffect: "NONE", cycleTrackSurfaceEffect: "ASPHALT", pavingJoint: "#262c30", pedestrianSurface: "#747e85", sidewalk: "#5e6970", cycleTrack: "#47765e", laneMarking: "#f0f4f2", centerLine: "#f0f4f2", directionArrow: "#e5ebe8", outline: "#71808a", outlineWidth: 0.45, medianGrass: "#4d7c0f", medianPlanted: "#166534", medianPaved: "#616b71", barrierOuter: "#273138", barrierInner: "#cbd3d8", barrierStripe: "#5d6972", laneDash: "10 6", centerDash: "15 5" },
  }),
  variant("heritage-light", "Héritage clair", "Routes européennes d’avant 1930, surfaces pavées et marquages rares.", "LIGHT", {
    canvas: MAPPER_LIGHT_CHROME,
    roads: { surface: "#626b72", surfaceEffect: "NONE", urbanSurfaceEffect: "PAVED", ruralSurfaceEffect: "GRAVEL", pedestrianSurfaceEffect: "PAVED", sidewalkSurfaceEffect: "NONE", cycleTrackSurfaceEffect: "GRAVEL", pavingJoint: "#3f474d", pedestrianSurface: "#d5dade", sidewalk: "#c6cdd2", cycleTrack: "#668a78", laneMarking: "#f3f5f24d", centerLine: "#f3f5f280", directionArrow: "#f3f5f266", outline: "#818c94", outlineWidth: 0.6, medianGrass: "#4d7c0f", medianPlanted: "#166534", medianPaved: "#7b858c", barrierOuter: "#3c474e", barrierInner: "#d5dce0", barrierStripe: "#6c7880", laneDash: "3 14", centerDash: "5 12" },
  }),
  variant("heritage-dark", "Héritage sombre", "Routes européennes d’avant 1930 sur le socle Mapper sombre.", "DARK", {
    canvas: MAPPER_DARK_CHROME,
    roads: { surface: "#485259", surfaceEffect: "NONE", urbanSurfaceEffect: "PAVED", ruralSurfaceEffect: "GRAVEL", pedestrianSurfaceEffect: "PAVED", sidewalkSurfaceEffect: "NONE", cycleTrackSurfaceEffect: "GRAVEL", pavingJoint: "#2d3439", pedestrianSurface: "#717c83", sidewalk: "#667179", cycleTrack: "#4e7561", laneMarking: "#eef2ef52", centerLine: "#eef2ef85", directionArrow: "#eef2ef70", outline: "#74838d", outlineWidth: 0.6, medianGrass: "#4d7c0f", medianPlanted: "#166534", medianPaved: "#626d74", barrierOuter: "#2c363d", barrierInner: "#c8d0d5", barrierStripe: "#5d6971", laneDash: "3 14", centerDash: "5 12" },
  }),
  variant("navigator-light", "Navigator clair", "Rendu numérique lisible inspiré des applications de guidage.", "LIGHT", {
    canvas: { canvas: "#e8eef3", surface: "#ffffff", ink: "#202124", muted: "#69757f", line: "#d4dce2", accent: "#1a73e8", accentStrong: "#1557b0", grid: "#5f718014" },
    topography: { forest: "#b9d6a5", forestOutline: "#8fb777", water: "#9dd9f3", waterOutline: "#69b8dc", relief: "#d9c7a5", reliefOutline: "#b49b70" },
    roads: { surface: "#ffffff", motorwaySurface: "#f6c453", motorwayLaneMarking: "#75570b", motorwayCenterLine: "#75570b", motorwayDirectionArrow: "#654a08", motorwayOutline: "#b88916", pedestrianSurface: "#e7eaed", sidewalk: "#d9dee2", cycleTrack: "#84b99a", laneMarking: "#76838c", centerLine: "#b7790b", directionArrow: "#52616b", outline: "#9daab3", outlineWidth: 0, medianGrass: "#00000000", medianPlanted: "#00000000", medianPaved: "#00000000", barrierOuter: "#68747c", barrierInner: "#f4f6f7", barrierStripe: "#8e989f", showLaneMarkings: false, showCenterLine: false, showMedians: false, showBarriers: false, showCrosswalks: false, showDividedDirectionArrows: true, laneDash: "7 4", centerDash: "12 3" },
  }),
  variant("navigator-dark", "Navigator sombre", "Guidage numérique optimisé pour la conduite nocturne.", "DARK", {
    canvas: { canvas: "#17212b", surface: "#202d38", ink: "#eef3f7", muted: "#a8b5bf", line: "#344552", accent: "#6ca8ff", accentStrong: "#98c2ff", grid: "#b5ccdc10" },
    topography: { forest: "#47634c", forestOutline: "#304536", water: "#477b96", waterOutline: "#315a70", relief: "#71654f", reliefOutline: "#514735" },
    roads: { surface: "#43515c", motorwaySurface: "#d8aa3f", motorwayLaneMarking: "#513b08", motorwayCenterLine: "#513b08", motorwayDirectionArrow: "#463306", motorwayOutline: "#f0c65c", pedestrianSurface: "#68737b", sidewalk: "#5d6972", cycleTrack: "#477963", laneMarking: "#e2e9ee", centerLine: "#f0c75d", directionArrow: "#f5f8fa", outline: "#7f909c", outlineWidth: 0, medianGrass: "#00000000", medianPlanted: "#00000000", medianPaved: "#00000000", barrierOuter: "#303940", barrierInner: "#dbe2e7", barrierStripe: "#77848d", showLaneMarkings: false, showCenterLine: false, showMedians: false, showBarriers: false, showCrosswalks: false, showDividedDirectionArrows: true, laneDash: "7 4", centerDash: "12 3" },
  }),
];

export type MapTheme = MapThemeManifest;

export function findBuiltInMapTheme(id: string): MapThemeManifest | undefined {
  return BUILT_IN_MAP_THEMES.find((theme) => theme.id === id);
}

type RoadSurfaceEffect = NonNullable<MapThemeManifest["roads"]["surfaceEffect"]>;

function themedSurface(effect: RoadSurfaceEffect, surface: "road" | "pedestrian" | "sidewalk" | "cycle", solid: string) {
  const pattern = effect === "ASPHALT"
      ? `url(#mapper-road-asphalt-${surface})`
      : effect === "GRAVEL"
        ? `url(#mapper-road-gravel-${surface})`
        : solid;
  return {
    filter: "none",
    paint: pattern,
    pavingOpacity: effect === "PAVED" ? "1" : "0",
  };
}

const visibility = (value: boolean | undefined) => value === false ? "0" : "1";

export function mapThemeStyle(theme: MapThemeManifest): CSSProperties {
  const chrome = theme.mode === "DARK" ? MAPPER_DARK_CHROME : MAPPER_LIGHT_CHROME;
  const topography = theme.topography ?? mapperLight.topography!;
  const defaultRoadEffect = theme.roads.surfaceEffect ?? "NONE";
  const urbanSurface = themedSurface(theme.roads.urbanSurfaceEffect ?? defaultRoadEffect, "road", "var(--map-road-surface)");
  const ruralSurface = themedSurface(theme.roads.ruralSurfaceEffect ?? defaultRoadEffect, "road", "var(--map-road-surface)");
  const pedestrianSurface = themedSurface(theme.roads.pedestrianSurfaceEffect ?? "NONE", "pedestrian", "var(--map-road-pedestrian)");
  const sidewalkSurface = themedSurface(theme.roads.sidewalkSurfaceEffect ?? "NONE", "sidewalk", "var(--map-road-sidewalk)");
  const cycleSurface = themedSurface(theme.roads.cycleTrackSurfaceEffect ?? "NONE", "cycle", "var(--map-road-cycle)");
  return {
    colorScheme: theme.mode === "DARK" ? "dark" : "light",
    "--canvas": chrome.canvas,
    "--surface": chrome.surface,
    "--ink": chrome.ink,
    "--muted": chrome.muted,
    "--line": chrome.line,
    "--accent": chrome.accent,
    "--accent-strong": chrome.accentStrong,
    "--grid-color": chrome.grid,
    "--map-forest": topography.forest,
    "--map-forest-outline": topography.forestOutline,
    "--map-water": topography.water,
    "--map-water-outline": topography.waterOutline,
    "--map-relief": topography.relief,
    "--map-relief-outline": topography.reliefOutline,
    "--map-road-surface": theme.roads.surface,
    "--map-road-motorway-surface": theme.roads.motorwaySurface ?? theme.roads.surface,
    "--map-road-motorway-lane-marking": theme.roads.motorwayLaneMarking ?? theme.roads.laneMarking,
    "--map-road-motorway-center-line": theme.roads.motorwayCenterLine ?? theme.roads.centerLine,
    "--map-road-motorway-direction-arrow": theme.roads.motorwayDirectionArrow ?? theme.roads.directionArrow,
    "--map-road-motorway-outline": theme.roads.motorwayOutline ?? theme.roads.outline,
    "--map-road-pedestrian": theme.roads.pedestrianSurface,
    "--map-road-sidewalk": theme.roads.sidewalk,
    "--map-road-cycle": theme.roads.cycleTrack,
    "--map-road-urban-surface-paint": urbanSurface.paint,
    "--map-road-urban-surface-filter": urbanSurface.filter,
    "--map-road-rural-surface-paint": ruralSurface.paint,
    "--map-road-rural-surface-filter": ruralSurface.filter,
    "--map-road-pedestrian-surface-paint": pedestrianSurface.paint,
    "--map-road-pedestrian-surface-filter": pedestrianSurface.filter,
    "--map-road-sidewalk-surface-paint": sidewalkSurface.paint,
    "--map-road-sidewalk-surface-filter": sidewalkSurface.filter,
    "--map-road-cycle-surface-paint": cycleSurface.paint,
    "--map-road-cycle-surface-filter": cycleSurface.filter,
    "--map-road-urban-paving-opacity": urbanSurface.pavingOpacity,
    "--map-road-rural-paving-opacity": ruralSurface.pavingOpacity,
    "--map-road-pedestrian-paving-opacity": pedestrianSurface.pavingOpacity,
    "--map-road-sidewalk-paving-opacity": sidewalkSurface.pavingOpacity,
    "--map-road-cycle-paving-opacity": cycleSurface.pavingOpacity,
    "--map-road-paving-joint": theme.roads.pavingJoint ?? theme.roads.outline,
    "--map-road-gravel-highlight": theme.roads.outline,
    "--map-road-lane-marking": theme.roads.laneMarking,
    "--map-road-center-line": theme.roads.centerLine,
    "--map-road-direction-arrow": theme.roads.directionArrow,
    "--map-road-outline": theme.roads.outline,
    "--map-road-outline-width": `${theme.roads.outlineWidth ?? 0}px`,
    "--map-road-median-grass": theme.roads.medianGrass,
    "--map-road-median-planted": theme.roads.medianPlanted,
    "--map-road-median-paved": theme.roads.medianPaved,
    "--map-road-barrier-outer": theme.roads.barrierOuter,
    "--map-road-barrier-inner": theme.roads.barrierInner,
    "--map-road-barrier-stripe": theme.roads.barrierStripe,
    "--map-road-lane-marking-opacity": visibility(theme.roads.showLaneMarkings),
    "--map-road-center-line-opacity": visibility(theme.roads.showCenterLine),
    "--map-road-median-opacity": visibility(theme.roads.showMedians),
    "--map-road-barrier-opacity": visibility(theme.roads.showBarriers),
    "--map-road-crosswalk-opacity": visibility(theme.roads.showCrosswalks),
    "--map-road-divided-arrow-opacity": visibility(theme.roads.showDividedDirectionArrows),
    "--map-road-lane-dash": theme.roads.laneDash,
    "--map-road-center-dash": theme.roads.centerDash,
  } as CSSProperties;
}

export function mapThemeFromRecord(record: {
  id: string;
  manifest: unknown;
}): MapThemeManifest | null {
  if (!isMapThemeManifest(record.manifest)) {
    return null;
  }
  return record.manifest.id === record.id ? record.manifest : null;
}
