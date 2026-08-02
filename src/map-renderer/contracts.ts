export const MAP_RENDERER_CONTRACT_VERSION = 1 as const;

export type Point = { x: number; y: number };
export type MapView = Point & { z: number };

export type BrushShape = "ROUND" | "SQUARE";
export type MapAreaKind = "WATER" | "FORESTS" | "RELIEF";

export type MapAreaData = {
  id: string;
  name: string;
  description: string;
  brushShape: BrushShape;
  brushWidth: number;
  points: Point[];
};

export type EraserScope = "ALL" | MapAreaKind;
export type EraserStrokeData = Omit<MapAreaData, "name" | "description"> & {
  scope: EraserScope;
  waterAreaIds?: string[];
  forestAreaIds?: string[];
  reliefAreaIds?: string[];
};

export type RoadPresetCategory = "PEDESTRIAN" | "URBAN" | "RURAL";
export type RoadMedianType = "NONE" | "GRASS" | "PLANTED" | "PAVED";

export type RoadPresetData = {
  id: string;
  name: string;
  category: RoadPresetCategory;
  lanesForward: number;
  lanesBackward: number;
  divided: boolean;
  medianWidth: number;
  medianType: RoadMedianType;
  sidewalkLeft: boolean;
  sidewalkRight: boolean;
  cycleTrackLeft: boolean;
  cycleTrackRight: boolean;
  motorway: boolean;
  defaultSpeed: number;
  isCustom: boolean;
};

export type RoadDrawingMethod = "STRAIGHT" | "CURVE" | "MIXED";
export type RoadAxisDirection = "BACKWARD" | "FORWARD";

export type RoadSegmentData = {
  id: string;
  name: string;
  description: string;
  preset: RoadPresetData;
  speed: number;
  method: RoadDrawingMethod;
  points: Point[];
  sourceIds?: string[];
};

export type MapRendererScene = {
  schemaVersion: typeof MAP_RENDERER_CONTRACT_VERSION;
  waterAreas: MapAreaData[];
  forestAreas: MapAreaData[];
  reliefAreas: MapAreaData[];
  eraserStrokes: EraserStrokeData[];
  roadSegments: RoadSegmentData[];
};

export type MapRendererSceneInput = Omit<MapRendererScene, "schemaVersion">;

export function createMapRendererScene(input: MapRendererSceneInput): MapRendererScene {
  return { schemaVersion: MAP_RENDERER_CONTRACT_VERSION, ...input };
}
