export {
  MapAreaLayer,
  MapRendererDefs,
  mapRendererIds,
  MapRendererLayer,
} from "@/map-renderer/map-renderer";

export {
  MAP_RENDERER_CONTRACT_VERSION,
  createMapRendererScene,
  type BrushShape,
  type EraserScope,
  type EraserStrokeData,
  type MapAreaData,
  type MapAreaKind,
  type MapRendererScene,
  type MapRendererSceneInput,
  type MapView,
  type Point,
  type RoadAxisDirection,
  type RoadDrawingMethod,
  type RoadMedianType,
  type RoadPresetCategory,
  type RoadPresetData,
  type RoadSegmentData,
} from "@/map-renderer/contracts";

export {
  mergeRoadContinuations,
  mergeRoundaboutFragments,
  roadAxisAtPoint,
  RoadAxisHighlight,
  RoadNetworkOverlay,
  RoadRoundaboutMask,
  RoadSegmentGraphic,
  RoadSegmentLayer,
  RoadThemeDefs,
} from "@/components/road-segment-layer";

export {
  centerInteriorRoadSnap,
  connectedRoadAxisIds,
  curvePoints,
  doubleTangentCurvePoints,
  nearestRoadSnap,
  roadContainsPoint,
  roadEndpointTangent,
  roadEndTangent,
  roadIntersections,
  roadPolylineLength,
  roundaboutPoints,
  smoothFreehandPoints,
  splitRoadsAtIntersections,
  type RoadFragment,
  type RoadIntersection,
  type RoadSnapTarget,
} from "@/lib/road-network";

export {
  createRoadRoutingGraph,
  findFastestRoadRoute,
  findFastestRoadRouteThrough,
  nearestRoadRouteLocation,
  DEFAULT_ROAD_VEHICLE_PROFILE,
  type RoadRoute,
  type RoadRouteEdge,
  type RoadRouteLaneStep,
  type RoadRouteLocation,
  type RoadRouteTurn,
  type RoadRoutingGraph,
  type RoadVehicleProfile,
} from "@mapper/road-routing";

export {
  asRoundaboutPreset,
  defaultRoundaboutInnerRadius,
  roadPresetWidthMeters,
  roadSnapOffsets,
} from "@/lib/road-presets";

export { RoadPresetPreview } from "@/components/road-preset-preview";
export {
  BUILT_IN_MAP_THEMES,
  findBuiltInMapTheme,
  mapThemeFromRecord,
  mapThemeStyle,
} from "@/map-renderer/map-theme";

export {
  mapThemeSdk,
  type MapTheme,
  type MapThemeSdk,
} from "@/map-renderer/map-theme-sdk";
