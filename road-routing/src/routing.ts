import { roadIntersections, roadPresetWidthMeters } from "./geometry";
import type { Point, RoadAxisDirection, RoadSegmentData } from "./contracts";

const POINT_TOLERANCE = 0.001;

export type RoadRouteLocation = {
  distanceAlongRoad: number;
  point: Point;
  roadId: string;
};

export type RoadRouteEdge = {
  direction: RoadAxisDirection;
  distanceMeters: number;
  durationSeconds: number;
  from: string;
  id: string;
  maximumSpeedKph: number;
  points: Point[];
  roadId: string;
  to: string;
};

export type RoadVehicleProfile = {
  accelerationMps2: number;
  decelerationMps2: number;
  /** `0` means that the road limit is the only maximum speed. */
  maxSpeedKph: number;
};

export type RoadRouteTurn = "LEFT" | "RIGHT" | "STRAIGHT" | "U_TURN";

export type RoadRouteLaneStep = {
  changeRequired: boolean;
  direction: RoadAxisDirection;
  edgeId: string;
  laneCount: number;
  laneFromRight: number;
  roadId: string;
  turnAtEnd: RoadRouteTurn | null;
};

export type RoadRoutingGraph = {
  edges: RoadRouteEdge[];
  nodes: Map<string, Point>;
};

export type RoadRoute = {
  distanceMeters: number;
  durationSeconds: number;
  edges: RoadRouteEdge[];
  freeFlowDurationSeconds: number;
  intersectionCount: number;
  laneChanges: number;
  lanePoints: Point[];
  laneSteps: RoadRouteLaneStep[];
  legCount: number;
  locations: RoadRouteLocation[];
  points: Point[];
  roadIds: string[];
};

export const DEFAULT_ROAD_VEHICLE_PROFILE: RoadVehicleProfile = {
  accelerationMps2: 2.5,
  decelerationMps2: 3.5,
  maxSpeedKph: 0,
};

type LocatedPoint = { distance: number; point: Point };
type RoundaboutInterior = { center: Point; radius: number; roadId: string };

const distanceBetween = (first: Point, second: Point) => Math.hypot(second.x - first.x, second.y - first.y);
const nodeKey = (point: Point) => `${Math.round(point.x * 1000)},${Math.round(point.y * 1000)}`;
const isVehicleRoad = (road: RoadSegmentData) => road.preset.category !== "PEDESTRIAN" && (road.preset.lanesForward > 0 || road.preset.lanesBackward > 0);

function projectOnSegment(point: Point, start: Point, end: Point) {
  const delta = { x: end.x - start.x, y: end.y - start.y };
  const lengthSquared = delta.x * delta.x + delta.y * delta.y;
  const ratio = lengthSquared
    ? Math.max(0, Math.min(1, ((point.x - start.x) * delta.x + (point.y - start.y) * delta.y) / lengthSquared))
    : 0;
  const projected = { x: start.x + delta.x * ratio, y: start.y + delta.y * ratio };
  return { distance: distanceBetween(point, projected), point: projected, ratio };
}

function locateOnRoad(road: RoadSegmentData, point: Point, tolerance = POINT_TOLERANCE): LocatedPoint | null {
  let traveled = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;
  let nearest: LocatedPoint | null = null;
  for (const [index, end] of road.points.slice(1).entries()) {
    const start = road.points[index];
    const pieceLength = distanceBetween(start, end);
    const projection = projectOnSegment(point, start, end);
    if (projection.distance <= tolerance && projection.distance < nearestDistance) {
      nearest = {
        distance: traveled + pieceLength * projection.ratio,
        point: projection.point,
      };
      nearestDistance = projection.distance;
    }
    traveled += pieceLength;
  }
  return nearest;
}

function polylineMetrics(points: Point[]) {
  const cumulative = [0];
  points.slice(1).forEach((point, index) => cumulative.push(cumulative[index] + distanceBetween(points[index], point)));
  return cumulative;
}

function pointAtDistance(points: Point[], cumulative: number[], distance: number): Point {
  const total = cumulative.at(-1)!;
  const target = Math.max(0, Math.min(total, distance));
  const pieceIndex = cumulative.slice(1).findIndex((end) => end >= target);
  /* v8 ignore next -- target is clamped to the final cumulative distance */
  if (pieceIndex < 0) return points.at(-1)!;
  const startDistance = cumulative[pieceIndex];
  const pieceLength = cumulative[pieceIndex + 1] - startDistance;
  const ratio = pieceLength ? (target - startDistance) / pieceLength : 0;
  const start = points[pieceIndex];
  const end = points[pieceIndex + 1];
  return { x: start.x + (end.x - start.x) * ratio, y: start.y + (end.y - start.y) * ratio };
}

function polylineBetween(points: Point[], fromDistance: number, toDistance: number): Point[] {
  const cumulative = polylineMetrics(points);
  return [
    pointAtDistance(points, cumulative, fromDistance),
    ...points.filter((_, index) => index > 0 && index < points.length - 1 && cumulative[index] > fromDistance && cumulative[index] < toDistance),
    pointAtDistance(points, cumulative, toDistance),
  ];
}

function uniqueAnchors(anchors: LocatedPoint[]): LocatedPoint[] {
  return anchors
    .sort((first, second) => first.distance - second.distance)
    .filter((anchor, index, sorted) => index === 0 || Math.abs(anchor.distance - sorted[index - 1].distance) >= POINT_TOLERANCE);
}

function roundaboutInteriors(roads: RoadSegmentData[]): RoundaboutInterior[] {
  return roads.flatMap((road) => {
    if (!road.preset.id.endsWith("-roundabout")) return [];
    if (road.points.length < 4) return [];
    const first = road.points[0];
    const last = road.points.at(-1)!;
    if (distanceBetween(first, last) >= POINT_TOLERANCE) return [];
    const xs = road.points.map((point) => point.x);
    const ys = road.points.map((point) => point.y);
    const center = {
      x: (Math.min(...xs) + Math.max(...xs)) / 2,
      y: (Math.min(...ys) + Math.max(...ys)) / 2,
    };
    const radius = road.points.slice(0, -1).reduce((total, point) => total + distanceBetween(center, point), 0) / (road.points.length - 1);
    return [{ center, radius, roadId: road.id }];
  });
}

function crossesRoundaboutInterior(points: Point[], roadId: string, interiors: RoundaboutInterior[]) {
  const metrics = polylineMetrics(points);
  const middle = pointAtDistance(points, metrics, metrics.at(-1)! / 2);
  return interiors.some((roundabout) => roundabout.roadId !== roadId && distanceBetween(roundabout.center, middle) < roundabout.radius - POINT_TOLERANCE);
}

export function nearestRoadRouteLocation(
  roads: RoadSegmentData[],
  point: Point,
  maximumDistance: number,
): RoadRouteLocation | null {
  let nearest: (LocatedPoint & { roadId: string; separation: number }) | null = null;
  roads.filter(isVehicleRoad).forEach((road) => {
    const located = locateOnRoad(road, point, maximumDistance);
    if (!located) return;
    const candidate = { ...located, roadId: road.id, separation: distanceBetween(point, located.point) };
    if (!nearest || candidate.separation < nearest.separation) nearest = candidate;
  });
  if (!nearest) return null;
  const result = nearest as LocatedPoint & { roadId: string; separation: number };
  return { distanceAlongRoad: result.distance, point: result.point, roadId: result.roadId };
}

export function createRoadRoutingGraph(
  roads: RoadSegmentData[],
  extraLocations: RoadRouteLocation[] = [],
): RoadRoutingGraph {
  const vehicleRoads = roads.filter(isVehicleRoad);
  const intersections = roadIntersections(vehicleRoads);
  const interiors = roundaboutInteriors(vehicleRoads);
  const nodes = new Map<string, Point>();
  const edges: RoadRouteEdge[] = [];

  vehicleRoads.forEach((road) => {
    const first = road.points[0];
    const last = road.points.at(-1);
    if (!first || !last || road.points.length < 2) return;
    const totalLength = polylineMetrics(road.points).at(-1)!;
    const intersectionAnchors = intersections.flatMap((intersection) => {
        const located = locateOnRoad(road, intersection.point);
        return located ? [{ ...located, point: intersection.point }] : [];
      });
    const anchors = uniqueAnchors([
      ...intersectionAnchors,
      { distance: 0, point: first },
      { distance: totalLength, point: last },
      ...extraLocations.filter((location) => location.roadId === road.id).map((location) => ({ distance: location.distanceAlongRoad, point: location.point })),
    ]);
    anchors.forEach((anchor) => nodes.set(nodeKey(anchor.point), anchor.point));
    anchors.slice(1).forEach((toAnchor, index) => {
      const fromAnchor = anchors[index];
      const distanceMeters = toAnchor.distance - fromAnchor.distance;
      /* v8 ignore next -- uniqueAnchors removes coincident anchors */
      if (distanceMeters < POINT_TOLERANCE) return;
      const speed = road.speed > 0 ? road.speed : road.preset.defaultSpeed;
      const durationSeconds = distanceMeters / speed * 3.6;
      const forwardPoints = polylineBetween(road.points, fromAnchor.distance, toAnchor.distance);
      if (crossesRoundaboutInterior(forwardPoints, road.id, interiors)) return;
      const from = nodeKey(fromAnchor.point);
      const to = nodeKey(toAnchor.point);
      if (road.preset.lanesForward > 0) {
        edges.push({ direction: "FORWARD", distanceMeters, durationSeconds, from, id: `${road.id}:${from}:${to}:forward`, maximumSpeedKph: speed, points: forwardPoints, roadId: road.id, to });
      }
      if (road.preset.lanesBackward > 0) {
        edges.push({ direction: "BACKWARD", distanceMeters, durationSeconds, from: to, id: `${road.id}:${to}:${from}:backward`, maximumSpeedKph: speed, points: [...forwardPoints].reverse(), roadId: road.id, to: from });
      }
    });
  });
  return { edges, nodes };
}

function effectiveSpeedKph(edge: RoadRouteEdge, profile: RoadVehicleProfile) {
  return profile.maxSpeedKph > 0 ? Math.min(edge.maximumSpeedKph, profile.maxSpeedKph) : edge.maximumSpeedKph;
}

function findFastestLeg(
  graph: RoadRoutingGraph,
  start: RoadRouteLocation,
  end: RoadRouteLocation,
  profile: RoadVehicleProfile,
  intersectionKeys: Set<string>,
  roads: Map<string, RoadSegmentData>,
  journeyStart: boolean,
  journeyEnd: boolean,
): RoadRouteEdge[] | null {
  const startKey = nodeKey(start.point);
  const endKey = nodeKey(end.point);
  if (!graph.nodes.has(startKey) || !graph.nodes.has(endKey)) return null;
  if (startKey === endKey) return [];

  const outgoing = new Map<string, RoadRouteEdge[]>();
  graph.edges.forEach((edge) => outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge]));
  const distances = new Map<string, number>([[startKey, 0]]);
  const previous = new Map<string, RoadRouteEdge>();
  const unvisited = new Set(graph.nodes.keys());

  while (unvisited.size) {
    const current = [...unvisited].sort((first, second) => (distances.get(first) ?? Number.POSITIVE_INFINITY) - (distances.get(second) ?? Number.POSITIVE_INFINITY))[0];
    const currentDistance = distances.get(current) ?? Number.POSITIVE_INFINITY;
    if (!Number.isFinite(currentDistance) || current === endKey) break;
    unvisited.delete(current);
    for (const edge of outgoing.get(current) ?? []) {
      if (!unvisited.has(edge.to)) continue;
      const maximumSpeed = effectiveSpeedKph(edge, profile) / 3.6;
      const junctionSpeed = Math.min(maximumSpeed, roads.get(edge.roadId)!.preset.id.endsWith("-roundabout") ? 25 / 3.6 : 40 / 3.6);
      const startSpeed = journeyStart && edge.from === startKey ? 0 : intersectionKeys.has(edge.from) ? junctionSpeed : maximumSpeed;
      const endSpeed = journeyEnd && edge.to === endKey ? 0 : intersectionKeys.has(edge.to) ? junctionSpeed : maximumSpeed;
      const candidate = currentDistance + edgeTravelSeconds(edge.distanceMeters, startSpeed, endSpeed, maximumSpeed, profile.accelerationMps2, profile.decelerationMps2);
      if (candidate < (distances.get(edge.to) ?? Number.POSITIVE_INFINITY)) {
        distances.set(edge.to, candidate);
        previous.set(edge.to, edge);
      }
    }
  }

  if (!previous.has(endKey)) return null;
  const routeEdges: RoadRouteEdge[] = [];
  let cursor = endKey;
  while (cursor !== startKey) {
    const edge = previous.get(cursor);
    /* v8 ignore next -- every visited node except the start has a predecessor */
    if (!edge) return null;
    routeEdges.unshift(edge);
    cursor = edge.from;
  }
  return routeEdges;
}

function edgeVector(edge: RoadRouteEdge, atEnd: boolean): Point {
  const end = atEnd ? edge.points.at(-1)! : edge.points[1];
  const start = atEnd ? edge.points.at(-2)! : edge.points[0];
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  return { x: (end.x - start.x) / length, y: (end.y - start.y) / length };
}

function routeTurn(first: RoadRouteEdge, second: RoadRouteEdge): RoadRouteTurn {
  const incoming = edgeVector(first, true);
  const outgoing = edgeVector(second, false);
  const dot = incoming.x * outgoing.x + incoming.y * outgoing.y;
  const cross = incoming.x * outgoing.y - incoming.y * outgoing.x;
  if (dot < -0.75) return "U_TURN";
  if (dot > 0.9) return "STRAIGHT";
  return cross > 0 ? "RIGHT" : "LEFT";
}

function laneCount(edge: RoadRouteEdge, road: RoadSegmentData) {
  return edge.direction === "FORWARD" ? road.preset.lanesForward : road.preset.lanesBackward;
}

function laneOffset(road: RoadSegmentData, direction: RoadAxisDirection, laneFromRight: number) {
  const preset = road.preset;
  const laneWidth = { URBAN: 3, RURAL: 3.5 }[preset.category as "URBAN" | "RURAL"];
  const width = roadPresetWidthMeters(preset);
  const leftAccessories = Number(preset.sidewalkLeft) * 1.8
    + Number(preset.cycleTrackLeft) * 1.5
    + Number(preset.category === "RURAL" && preset.cycleTrackLeft)
    + Number(preset.motorway) * 0.75;
  const backwardEmergency = preset.motorway && preset.lanesBackward > 0 ? 2.5 : 0;
  const median = preset.divided && preset.lanesBackward > 0 && preset.lanesForward > 0 ? preset.medianWidth : 0;
  const backwardStart = -width / 2 + leftAccessories + backwardEmergency;
  const forwardStart = backwardStart + preset.lanesBackward * laneWidth + median;
  const rawOffset = direction === "FORWARD"
    ? forwardStart + (preset.lanesForward - laneFromRight + 0.5) * laneWidth
    : backwardStart + (laneFromRight - 0.5) * laneWidth;
  return direction === "FORWARD" ? rawOffset : -rawOffset;
}

function offsetPolyline(points: Point[], offset: number) {
  return points.map((point, index) => {
    const before = points[Math.max(0, index - 1)];
    const after = points[Math.min(points.length - 1, index + 1)];
    const length = Math.hypot(after.x - before.x, after.y - before.y);
    return { x: point.x - (after.y - before.y) / length * offset, y: point.y + (after.x - before.x) / length * offset };
  });
}

function cubicPoint(start: Point, firstControl: Point, secondControl: Point, end: Point, ratio: number): Point {
  const inverse = 1 - ratio;
  return {
    x: inverse ** 3 * start.x + 3 * inverse ** 2 * ratio * firstControl.x + 3 * inverse * ratio ** 2 * secondControl.x + ratio ** 3 * end.x,
    y: inverse ** 3 * start.y + 3 * inverse ** 2 * ratio * firstControl.y + 3 * inverse * ratio ** 2 * secondControl.y + ratio ** 3 * end.y,
  };
}

function smoothLanePolylines(polylines: Point[][]): Point[] {
  if (!polylines.length) return [];
  const lengths = polylines.map((points) => polylineMetrics(points).at(-1)!);
  const startTrims = polylines.map(() => 0);
  const endTrims = polylines.map(() => 0);
  polylines.slice(1).forEach((points, index) => {
    const gap = distanceBetween(polylines[index].at(-1)!, points[0]);
    if (gap < POINT_TOLERANCE) return;
    const desiredTrim = Math.max(4, gap * 1.25);
    endTrims[index] = Math.min(desiredTrim, lengths[index] * 0.4);
    startTrims[index + 1] = Math.min(desiredTrim, lengths[index + 1] * 0.4);
  });
  const clipped = polylines.map((points, index) => {
    const cumulative = polylineMetrics(points);
    const startDistance = startTrims[index];
    const endDistance = lengths[index] - endTrims[index];
    return [
      pointAtDistance(points, cumulative, startDistance),
      ...points.filter((_, pointIndex) => pointIndex > 0 && pointIndex < points.length - 1 && cumulative[pointIndex] > startDistance && cumulative[pointIndex] < endDistance),
      pointAtDistance(points, cumulative, endDistance),
    ];
  });
  const result = [...clipped[0]];
  clipped.slice(1).forEach((points, index) => {
    const previous = clipped[index];
    const start = previous.at(-1)!;
    const end = points[0];
    const gap = distanceBetween(start, end);
    if (gap < POINT_TOLERANCE) {
      result.push(...points.slice(1));
      return;
    }
    const incoming = {
      x: start.x - previous.at(-2)!.x,
      y: start.y - previous.at(-2)!.y,
    };
    const outgoing = {
      x: points[1].x - end.x,
      y: points[1].y - end.y,
    };
    const incomingLength = Math.hypot(incoming.x, incoming.y);
    const outgoingLength = Math.hypot(outgoing.x, outgoing.y);
    const handle = Math.min(12, gap * 0.4, incomingLength * 0.8, outgoingLength * 0.8);
    const firstControl = {
      x: start.x + incoming.x / incomingLength * handle,
      y: start.y + incoming.y / incomingLength * handle,
    };
    const secondControl = {
      x: end.x - outgoing.x / outgoingLength * handle,
      y: end.y - outgoing.y / outgoingLength * handle,
    };
    result.push(...Array.from({ length: 12 }, (_, sample) => cubicPoint(start, firstControl, secondControl, end, (sample + 1) / 12)));
    result.push(...points.slice(1));
  });
  return result;
}

function buildLanePlan(edges: RoadRouteEdge[], roads: Map<string, RoadSegmentData>) {
  const laneSteps = edges.map((edge, index): RoadRouteLaneStep => {
    const road = roads.get(edge.roadId)!;
    const turnAtEnd = edges[index + 1] ? routeTurn(edge, edges[index + 1]) : null;
    const count = laneCount(edge, road);
    const laneFromRight =
      (turnAtEnd === "LEFT" || turnAtEnd === "U_TURN") && count > 1
        ? count
        : 1;
    return { changeRequired: laneFromRight > 1, direction: edge.direction, edgeId: edge.id, laneCount: count, laneFromRight, roadId: edge.roadId, turnAtEnd };
  });
  const lanePolylines = laneSteps.map((step, index) => {
    const edge = edges[index];
    return offsetPolyline(edge.points, laneOffset(roads.get(edge.roadId)!, edge.direction, step.laneFromRight));
  });
  const lanePoints = smoothLanePolylines(lanePolylines);
  return { lanePoints, laneSteps };
}

function intersectionSpeedKph(turn: RoadRouteTurn, roundabout: boolean) {
  if (roundabout) return 25;
  if (turn === "STRAIGHT") return 40;
  if (turn === "RIGHT") return 25;
  if (turn === "LEFT") return 20;
  return 10;
}

function edgeTravelSeconds(distance: number, startSpeed: number, endSpeed: number, maximumSpeed: number, acceleration: number, deceleration: number) {
  const accelerationDistance = (maximumSpeed ** 2 - startSpeed ** 2) / (2 * acceleration);
  const decelerationDistance = (maximumSpeed ** 2 - endSpeed ** 2) / (2 * deceleration);
  if (accelerationDistance + decelerationDistance <= distance) {
    return (maximumSpeed - startSpeed) / acceleration
      + (distance - accelerationDistance - decelerationDistance) / maximumSpeed
      + (maximumSpeed - endSpeed) / deceleration;
  }
  const peak = Math.sqrt(Math.max(0, (2 * acceleration * deceleration * distance + deceleration * startSpeed ** 2 + acceleration * endSpeed ** 2) / (acceleration + deceleration)));
  return Math.max(0, peak - startSpeed) / acceleration + Math.max(0, peak - endSpeed) / deceleration;
}

function estimateTravel(edges: RoadRouteEdge[], roads: Map<string, RoadSegmentData>, intersectionKeys: Set<string>, profile: RoadVehicleProfile) {
  if (!edges.length) return { durationSeconds: 0, freeFlowDurationSeconds: 0, intersectionCount: 0 };
  const maximumSpeeds = edges.map((edge) => effectiveSpeedKph(edge, profile) / 3.6);
  const boundaryCaps = Array.from({ length: edges.length + 1 }, () => Number.POSITIVE_INFINITY);
  boundaryCaps[0] = 0;
  boundaryCaps[edges.length] = 0;
  let intersectionCount = 0;
  edges.slice(0, -1).forEach((edge, index) => {
    const next = edges[index + 1];
    const isIntersection = intersectionKeys.has(edge.to);
    if (isIntersection) intersectionCount += 1;
    const naturalCap = Math.min(maximumSpeeds[index], maximumSpeeds[index + 1]);
    const turn = routeTurn(edge, next);
    const roundabout = roads.get(edge.roadId)!.preset.id.endsWith("-roundabout") || roads.get(next.roadId)!.preset.id.endsWith("-roundabout");
    boundaryCaps[index + 1] = isIntersection ? Math.min(naturalCap, intersectionSpeedKph(turn, roundabout) / 3.6) : naturalCap;
  });
  const boundarySpeeds = [...boundaryCaps];
  for (let index = 0; index < edges.length; index += 1) {
    boundarySpeeds[index + 1] = Math.min(boundarySpeeds[index + 1], maximumSpeeds[index], Math.sqrt(boundarySpeeds[index] ** 2 + 2 * profile.accelerationMps2 * edges[index].distanceMeters));
  }
  for (let index = edges.length - 1; index >= 0; index -= 1) {
    boundarySpeeds[index] = Math.min(boundarySpeeds[index], maximumSpeeds[index], Math.sqrt(boundarySpeeds[index + 1] ** 2 + 2 * profile.decelerationMps2 * edges[index].distanceMeters));
  }
  return {
    durationSeconds: edges.reduce((total, edge, index) => total + edgeTravelSeconds(edge.distanceMeters, boundarySpeeds[index], boundarySpeeds[index + 1], maximumSpeeds[index], profile.accelerationMps2, profile.decelerationMps2), 0),
    freeFlowDurationSeconds: edges.reduce((total, edge, index) => total + edge.distanceMeters / maximumSpeeds[index], 0),
    intersectionCount,
  };
}

export function findFastestRoadRouteThrough(
  roads: RoadSegmentData[],
  locations: RoadRouteLocation[],
  vehicle: Partial<RoadVehicleProfile> = {},
): RoadRoute | null {
  if (locations.length < 2) return null;
  const requestedProfile = { ...DEFAULT_ROAD_VEHICLE_PROFILE, ...vehicle };
  const profile: RoadVehicleProfile = {
    accelerationMps2: requestedProfile.accelerationMps2 > 0 ? requestedProfile.accelerationMps2 : DEFAULT_ROAD_VEHICLE_PROFILE.accelerationMps2,
    decelerationMps2: requestedProfile.decelerationMps2 > 0 ? requestedProfile.decelerationMps2 : DEFAULT_ROAD_VEHICLE_PROFILE.decelerationMps2,
    maxSpeedKph: Math.max(0, requestedProfile.maxSpeedKph),
  };
  const graph = createRoadRoutingGraph(roads, locations);
  const roadById = new Map(roads.map((road) => [road.id, road]));
  const intersectionKeys = new Set(roadIntersections(roads.filter(isVehicleRoad)).map((intersection) => nodeKey(intersection.point)));
  const routeEdges: RoadRouteEdge[] = [];
  for (let index = 0; index < locations.length - 1; index += 1) {
    const leg = findFastestLeg(graph, locations[index], locations[index + 1], profile, intersectionKeys, roadById, index === 0, index === locations.length - 2);
    if (!leg) return null;
    routeEdges.push(...leg);
  }
  const points = routeEdges.length
    ? routeEdges.flatMap((edge, index) => index === 0 ? edge.points : edge.points.slice(1))
    : [locations[0].point];
  const lanePlan = buildLanePlan(routeEdges, roadById);
  const travel = estimateTravel(routeEdges, roadById, intersectionKeys, profile);
  return {
    distanceMeters: routeEdges.reduce((total, edge) => total + edge.distanceMeters, 0),
    durationSeconds: travel.durationSeconds,
    edges: routeEdges,
    freeFlowDurationSeconds: travel.freeFlowDurationSeconds,
    intersectionCount: travel.intersectionCount,
    laneChanges: lanePlan.laneSteps.filter((step) => step.changeRequired).length,
    lanePoints: lanePlan.lanePoints,
    laneSteps: lanePlan.laneSteps,
    legCount: locations.length - 1,
    locations,
    points,
    roadIds: [...new Set(routeEdges.map((edge) => edge.roadId))],
  };
}

export function findFastestRoadRoute(
  roads: RoadSegmentData[],
  start: RoadRouteLocation,
  end: RoadRouteLocation,
  vehicle: Partial<RoadVehicleProfile> = {},
): RoadRoute | null {
  return findFastestRoadRouteThrough(roads, [start, end], vehicle);
}
