export const ROAD_ROUTING_CONTRACT_VERSION = 1 as const;

export {
  createPedestrianRoutingGraph,
  createPedestrianRoutingPaths,
  DEFAULT_ROAD_PEDESTRIAN_PROFILE,
  findFastestPedestrianRoute,
  findFastestPedestrianRouteThrough,
  nearestPedestrianPathLocation,
  nearestPedestrianRouteLocation,
  type RoadPedestrianPath,
  type RoadPedestrianPathKind,
  type RoadPedestrianProfile,
  type RoadPedestrianRoute,
  type RoadPedestrianRouteEdge,
  type RoadPedestrianRouteLocation,
  type RoadPedestrianRoutingGraph,
} from "./pedestrian-routing";

export {
  createSavedRoadRoute,
  createSavedRoadRouteCollection,
  DEFAULT_SAVED_ROAD_ROUTE_COLOR,
  isSavedRoadRouteColor,
  removeSavedRoadRoute,
  SAVED_ROAD_ROUTE_SCHEMA_VERSION,
  upsertSavedRoadRoute,
  type RoadRouteTravelMode,
  type SavedRoadRoute,
  type SavedRoadRouteCollection,
  type SavedRoadRouteInput,
  type SavedRoadRouteStop,
} from "./saved-routes";

export {
  createRoadRoutingGraph,
  DEFAULT_ROAD_VEHICLE_PROFILE,
  findFastestRoadRoute,
  findFastestRoadRouteThrough,
  nearestRoadRouteLocation,
  type RoadRoute,
  type RoadRouteEdge,
  type RoadRouteLaneStep,
  type RoadRouteLocation,
  type RoadRouteTurn,
  type RoadRoutingGraph,
  type RoadVehicleProfile,
} from "./routing";

export type {
  RoadAxisDirection,
  RoadRoutingPoint,
  RoadRoutingPreset,
  RoadRoutingPresetCategory,
  RoadRoutingRoad,
} from "./contracts";
