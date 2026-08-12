/** Coordinates in the map's metric world space. */
export type RoadRoutingPoint = {
  x: number;
  y: number;
};

export type RoadAxisDirection = "BACKWARD" | "FORWARD";
export type RoadRoutingPresetCategory = "PEDESTRIAN" | "RURAL" | "URBAN";

/**
 * Minimal road preset shape required by the routing engine.
 *
 * Applications may pass richer preset objects: TypeScript's structural typing
 * deliberately keeps the package independent from an editor or renderer model.
 */
export type RoadRoutingPreset = {
  category: RoadRoutingPresetCategory;
  cycleTrackLeft: boolean;
  cycleTrackRight: boolean;
  defaultSpeed: number;
  divided: boolean;
  id: string;
  lanesBackward: number;
  lanesForward: number;
  medianWidth: number;
  motorway: boolean;
  sidewalkLeft: boolean;
  sidewalkRight: boolean;
};

/** Minimal road shape accepted by every public routing function. */
export type RoadRoutingRoad = {
  id: string;
  points: RoadRoutingPoint[];
  preset: RoadRoutingPreset;
  speed: number;
};

// Internal aliases keep the algorithm concise without tying it to the app.
export type Point = RoadRoutingPoint;
export type RoadPresetData = RoadRoutingPreset;
export type RoadSegmentData = RoadRoutingRoad;
