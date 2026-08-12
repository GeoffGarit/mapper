import { roadIntersections, roadPresetWidthMeters } from "./geometry";
import type { Point, RoadAxisDirection, RoadSegmentData } from "./contracts";

const POINT_TOLERANCE = 0.001;

export type RoadPedestrianPathKind = "CROSSWALK" | "DEDICATED" | "SIDEWALK_LEFT" | "SIDEWALK_RIGHT";

export type RoadPedestrianPath = {
  crossingRoadId?: string;
  id: string;
  kind: RoadPedestrianPathKind;
  points: Point[];
  roadId: string;
};

export type RoadPedestrianRouteLocation = {
  distanceAlongPath: number;
  pathId: string;
  pathKind: RoadPedestrianPathKind;
  point: Point;
  roadId: string;
};

export type RoadPedestrianRouteEdge = {
  crossingRoadId?: string;
  direction: RoadAxisDirection;
  distanceMeters: number;
  durationSeconds: number;
  from: string;
  id: string;
  pathId: string;
  pathKind: RoadPedestrianPathKind;
  points: Point[];
  roadId: string;
  to: string;
};

export type RoadPedestrianRoutingGraph = {
  edges: RoadPedestrianRouteEdge[];
  nodes: Map<string, Point>;
  paths: RoadPedestrianPath[];
};

export type RoadPedestrianProfile = {
  walkingSpeedKph: number;
};

export type RoadPedestrianRoute = {
  crossingCount: number;
  distanceMeters: number;
  durationSeconds: number;
  edges: RoadPedestrianRouteEdge[];
  legCount: number;
  locations: RoadPedestrianRouteLocation[];
  points: Point[];
  roadIds: string[];
};

export const DEFAULT_ROAD_PEDESTRIAN_PROFILE: RoadPedestrianProfile = {
  walkingSpeedKph: 5,
};

type LocatedPoint = { distance: number; point: Point };
type BaseTrack = RoadPedestrianPath & { source: RoadSegmentData };
type Gap = { end: number; start: number };

const distanceBetween = (first: Point, second: Point) => Math.hypot(second.x - first.x, second.y - first.y);
const nodeKey = (point: Point) => `${Math.round(point.x * 1000)},${Math.round(point.y * 1000)}`;

function projectOnSegment(point: Point, start: Point, end: Point) {
  const delta = { x: end.x - start.x, y: end.y - start.y };
  const lengthSquared = delta.x * delta.x + delta.y * delta.y;
  const ratio = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((point.x - start.x) * delta.x + (point.y - start.y) * delta.y) / lengthSquared));
  const projected = { x: start.x + delta.x * ratio, y: start.y + delta.y * ratio };
  return { distance: distanceBetween(point, projected), point: projected, ratio };
}

function locateOnPolyline(points: Point[], point: Point, tolerance = POINT_TOLERANCE): LocatedPoint | null {
  let traveled = 0;
  let nearest: (LocatedPoint & { separation: number }) | null = null;
  points.slice(1).forEach((end, index) => {
    const start = points[index];
    const pieceLength = distanceBetween(start, end);
    const projection = projectOnSegment(point, start, end);
    if (projection.distance > tolerance) {
      traveled += pieceLength;
      return;
    }
    if (!nearest || projection.distance < nearest.separation) nearest = { distance: traveled + pieceLength * projection.ratio, point: projection.point, separation: projection.distance };
    traveled += pieceLength;
  });
  return nearest;
}

function polylineMetrics(points: Point[]) {
  const cumulative = [0];
  points.slice(1).forEach((point, index) => cumulative.push(cumulative[index] + distanceBetween(points[index], point)));
  return cumulative;
}

function pointAtDistance(points: Point[], cumulative: number[], distance: number): Point {
  const total = cumulative.at(-1)!;
  if (distance < 0) {
    const start = points[0];
    const next = points[1];
    const length = distanceBetween(start, next);
    return { x: start.x + (next.x - start.x) / length * distance, y: start.y + (next.y - start.y) / length * distance };
  }
  if (distance > total) {
    const end = points.at(-1)!;
    const before = points.at(-2)!;
    const length = distanceBetween(before, end);
    return { x: end.x + (end.x - before.x) / length * (distance - total), y: end.y + (end.y - before.y) / length * (distance - total) };
  }
  const pieceIndex = cumulative.slice(1).findIndex((end) => end >= distance);
  /* v8 ignore next -- in-range distances always belong to a segment */
  if (pieceIndex < 0) return points.at(-1)!;
  const pieceLength = cumulative[pieceIndex + 1] - cumulative[pieceIndex];
  const ratio = pieceLength ? (distance - cumulative[pieceIndex]) / pieceLength : 0;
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

function offsetPolyline(points: Point[], offset: number): Point[] {
  return points.map((point, index) => {
    const before = points[Math.max(0, index - 1)];
    const after = points[Math.min(points.length - 1, index + 1)];
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
    return { x: point.x - (after.y - before.y) / length * offset, y: point.y + (after.x - before.x) / length * offset };
  });
}

function pedestrianOffsets(road: RoadSegmentData): { kind: Exclude<RoadPedestrianPathKind, "CROSSWALK">; offset: number }[] {
  const width = roadPresetWidthMeters(road.preset);
  return [
    ...(road.preset.sidewalkLeft ? [{ kind: "SIDEWALK_LEFT" as const, offset: -width / 2 + 0.9 }] : []),
    ...(road.preset.category === "PEDESTRIAN" ? [{ kind: "DEDICATED" as const, offset: 0 }] : []),
    ...(road.preset.sidewalkRight ? [{ kind: "SIDEWALK_RIGHT" as const, offset: width / 2 - 0.9 }] : []),
  ];
}

function baseTracks(roads: RoadSegmentData[]): BaseTrack[] {
  return roads.flatMap((road) => road.points.length < 2 ? [] : pedestrianOffsets(road).map(({ kind, offset }) => ({
    id: `${road.id}:${kind.toLowerCase()}`,
    kind,
    points: offsetPolyline(road.points, offset),
    roadId: road.id,
    source: road,
  })));
}

function trackAtIntersection(track: BaseTrack, intersection: Point) {
  let axisDistance = Number.POSITIVE_INFINITY;
  let traveled = 0;
  let result: { distance: number; point: Point; unit: Point } | null = null;
  for (const [index, axisEnd] of track.source.points.slice(1).entries()) {
    const axisStart = track.source.points[index];
    const projection = projectOnSegment(intersection, axisStart, axisEnd);
    const trackStart = track.points[index];
    const trackEnd = track.points[index + 1];
    const pieceLength = distanceBetween(trackStart, trackEnd);
    if (pieceLength < POINT_TOLERANCE) continue;
    if (projection.distance < axisDistance) {
      result = {
        distance: traveled + pieceLength * projection.ratio,
        point: {
          x: trackStart.x + (trackEnd.x - trackStart.x) * projection.ratio,
          y: trackStart.y + (trackEnd.y - trackStart.y) * projection.ratio,
        },
        unit: { x: (trackEnd.x - trackStart.x) / pieceLength, y: (trackEnd.y - trackStart.y) / pieceLength },
      };
      axisDistance = projection.distance;
    }
    traveled += pieceLength;
  }
  /* v8 ignore next -- intersections report only roads that contain their point */
  return axisDistance < POINT_TOLERANCE ? result : null;
}

function mergeGaps(gaps: Gap[], total: number): Gap[] {
  return gaps
    .map((gap) => ({ start: Math.max(0, gap.start), end: Math.min(total, gap.end) }))
    .filter((gap) => gap.end - gap.start >= POINT_TOLERANCE)
    .sort((first, second) => first.start - second.start)
    .reduce<Gap[]>((merged, gap) => {
      const previous = merged.at(-1);
      if (previous && gap.start <= previous.end + POINT_TOLERANCE) previous.end = Math.max(previous.end, gap.end);
      else merged.push({ ...gap });
      return merged;
    }, []);
}

export function createPedestrianRoutingPaths(roads: RoadSegmentData[]): RoadPedestrianPath[] {
  const tracks = baseTracks(roads);
  const trackByRoad = new Map<string, BaseTrack[]>();
  tracks.forEach((track) => trackByRoad.set(track.roadId, [...(trackByRoad.get(track.roadId) ?? []), track]));
  const roadById = new Map(roads.map((road) => [road.id, road]));
  const gaps = new Map<string, Gap[]>();
  const crossings = new Map<string, RoadPedestrianPath>();

  roadIntersections(roads).forEach((intersection) => {
    intersection.roadIds.forEach((sourceRoadId) => {
      const sourceTracks = trackByRoad.get(sourceRoadId) ?? [];
      sourceTracks.forEach((track) => {
        const source = trackAtIntersection(track, intersection.point);
        /* v8 ignore next -- the intersection road id guarantees this projection */
        if (!source) return;
        intersection.roadIds.forEach((targetRoadId) => {
          if (targetRoadId === sourceRoadId) return;
          const targetRoad = roadById.get(targetRoadId)!;
          if (targetRoad.preset.category === "PEDESTRIAN") return;
          const targetAxis: BaseTrack = { id: targetRoad.id, kind: "DEDICATED", points: targetRoad.points, roadId: targetRoad.id, source: targetRoad };
          const target = trackAtIntersection(targetAxis, intersection.point);
          /* v8 ignore next -- the intersection road id guarantees this projection */
          if (!target) return;
          const crossingFactor = Math.abs(source.unit.x * target.unit.y - source.unit.y * target.unit.x);
          if (crossingFactor <= 0.1) return;
          const halfLength = roadPresetWidthMeters(targetRoad.preset) / (2 * Math.max(0.5, crossingFactor));
          gaps.set(track.id, [...(gaps.get(track.id) ?? []), { start: source.distance - halfLength, end: source.distance + halfLength }]);
          if (intersection.degree <= 2) return;
          const metrics = polylineMetrics(track.points);
          const start = pointAtDistance(track.points, metrics, source.distance - halfLength);
          const end = pointAtDistance(track.points, metrics, source.distance + halfLength);
          const key = [nodeKey(start), nodeKey(end)].sort().join(":");
          if (!crossings.has(key)) crossings.set(key, {
            crossingRoadId: targetRoadId,
            id: `crosswalk:${key}`,
            kind: "CROSSWALK",
            points: [start, end],
            roadId: sourceRoadId,
          });
        });
      });
    });
  });

  const fragments = tracks.flatMap((track) => {
    const total = polylineMetrics(track.points).at(-1)!;
    const trackGaps = mergeGaps(gaps.get(track.id) ?? [], total);
    const ranges: Gap[] = [];
    let cursor = 0;
    trackGaps.forEach((gap) => {
      if (gap.start - cursor >= POINT_TOLERANCE) ranges.push({ start: cursor, end: gap.start });
      cursor = Math.max(cursor, gap.end);
    });
    if (total - cursor >= POINT_TOLERANCE) ranges.push({ start: cursor, end: total });
    return ranges.map((range, index) => ({
      id: `${track.id}:fragment:${index}`,
      kind: track.kind,
      points: polylineBetween(track.points, range.start, range.end),
      roadId: track.roadId,
    }));
  });
  return [...fragments, ...crossings.values()];
}

export function nearestPedestrianRouteLocation(
  roads: RoadSegmentData[],
  point: Point,
  maximumDistance: number,
): RoadPedestrianRouteLocation | null {
  return nearestPedestrianPathLocation(createPedestrianRoutingPaths(roads), point, maximumDistance);
}

export function nearestPedestrianPathLocation(
  paths: RoadPedestrianPath[],
  point: Point,
  maximumDistance: number,
): RoadPedestrianRouteLocation | null {
  let nearest: (LocatedPoint & { path: RoadPedestrianPath; separation: number }) | null = null;
  paths.forEach((path) => {
    const located = locateOnPolyline(path.points, point, maximumDistance);
    if (!located) return;
    const separation = distanceBetween(point, located.point);
    if (!nearest || separation < nearest.separation) nearest = { ...located, path, separation };
  });
  if (!nearest) return null;
  const result = nearest as LocatedPoint & { path: RoadPedestrianPath; separation: number };
  return {
    distanceAlongPath: result.distance,
    pathId: result.path.id,
    pathKind: result.path.kind,
    point: result.point,
    roadId: result.path.roadId,
  };
}

function uniqueAnchors(anchors: LocatedPoint[]): LocatedPoint[] {
  return anchors
    .sort((first, second) => first.distance - second.distance)
    .filter((anchor, index, sorted) => index === 0 || Math.abs(anchor.distance - sorted[index - 1].distance) >= POINT_TOLERANCE);
}

function segmentIntersection(firstStart: Point, firstEnd: Point, secondStart: Point, secondEnd: Point): Point | null {
  const denominator = (firstEnd.x - firstStart.x) * (secondEnd.y - secondStart.y)
    - (firstEnd.y - firstStart.y) * (secondEnd.x - secondStart.x);
  if (Math.abs(denominator) < 1e-8) return null;
  const firstRatio = ((secondStart.x - firstStart.x) * (secondEnd.y - secondStart.y)
    - (secondStart.y - firstStart.y) * (secondEnd.x - secondStart.x)) / denominator;
  const secondRatio = ((secondStart.x - firstStart.x) * (firstEnd.y - firstStart.y)
    - (secondStart.y - firstStart.y) * (firstEnd.x - firstStart.x)) / denominator;
  if (firstRatio < 0 || firstRatio > 1 || secondRatio < 0 || secondRatio > 1) return null;
  return {
    x: firstStart.x + firstRatio * (firstEnd.x - firstStart.x),
    y: firstStart.y + firstRatio * (firstEnd.y - firstStart.y),
  };
}

function pathConnectionPoints(paths: RoadPedestrianPath[]): Point[] {
  const points = paths.flatMap((path) => [path.points[0], path.points.at(-1)!]);
  paths.forEach((first, firstIndex) => paths.slice(firstIndex + 1).forEach((second) => {
    const mayConnect = first.kind === "CROSSWALK"
      || second.kind === "CROSSWALK"
      || (first.kind === "DEDICATED" && second.kind === "DEDICATED");
    if (!mayConnect) return;
    first.points.slice(1).forEach((firstEnd, firstPiece) => {
      second.points.slice(1).forEach((secondEnd, secondPiece) => {
        const point = segmentIntersection(first.points[firstPiece], firstEnd, second.points[secondPiece], secondEnd);
        if (point) points.push(point);
      });
    });
  }));
  return points;
}

export function createPedestrianRoutingGraph(
  roads: RoadSegmentData[],
  extraLocations: RoadPedestrianRouteLocation[] = [],
): RoadPedestrianRoutingGraph {
  const paths = createPedestrianRoutingPaths(roads);
  const connectionPoints = pathConnectionPoints(paths);
  const nodes = new Map<string, Point>();
  const edges: RoadPedestrianRouteEdge[] = [];
  paths.forEach((path) => {
    const cumulative = polylineMetrics(path.points);
    const total = cumulative.at(-1)!;
    const anchors = uniqueAnchors([
      { distance: 0, point: path.points[0] },
      { distance: total, point: path.points.at(-1)! },
      ...connectionPoints.flatMap((point) => {
        const located = locateOnPolyline(path.points, point);
        return located ? [located] : [];
      }),
      ...extraLocations.filter((location) => location.pathId === path.id).map((location) => ({ distance: location.distanceAlongPath, point: location.point })),
    ]);
    anchors.forEach((anchor) => nodes.set(nodeKey(anchor.point), anchor.point));
    anchors.slice(1).forEach((toAnchor, index) => {
      const fromAnchor = anchors[index];
      const distanceMeters = toAnchor.distance - fromAnchor.distance;
      /* v8 ignore next -- uniqueAnchors removes coincident anchors */
      if (distanceMeters < POINT_TOLERANCE) return;
      const forwardPoints = polylineBetween(path.points, fromAnchor.distance, toAnchor.distance);
      const from = nodeKey(fromAnchor.point);
      const to = nodeKey(toAnchor.point);
      const durationSeconds = distanceMeters / (DEFAULT_ROAD_PEDESTRIAN_PROFILE.walkingSpeedKph / 3.6);
      edges.push({ crossingRoadId: path.crossingRoadId, direction: "FORWARD", distanceMeters, durationSeconds, from, id: `${path.id}:${from}:${to}:forward`, pathId: path.id, pathKind: path.kind, points: forwardPoints, roadId: path.roadId, to });
      edges.push({ crossingRoadId: path.crossingRoadId, direction: "BACKWARD", distanceMeters, durationSeconds, from: to, id: `${path.id}:${to}:${from}:backward`, pathId: path.id, pathKind: path.kind, points: [...forwardPoints].reverse(), roadId: path.roadId, to: from });
    });
  });
  return { edges, nodes, paths };
}

function findFastestPedestrianLeg(
  graph: RoadPedestrianRoutingGraph,
  start: RoadPedestrianRouteLocation,
  end: RoadPedestrianRouteLocation,
): RoadPedestrianRouteEdge[] | null {
  const startKey = nodeKey(start.point);
  const endKey = nodeKey(end.point);
  if (!graph.nodes.has(startKey) || !graph.nodes.has(endKey)) return null;
  if (startKey === endKey) return [];
  const outgoing = new Map<string, RoadPedestrianRouteEdge[]>();
  graph.edges.forEach((edge) => outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge]));
  const distances = new Map<string, number>([[startKey, 0]]);
  const previous = new Map<string, RoadPedestrianRouteEdge>();
  const unvisited = new Set(graph.nodes.keys());
  while (unvisited.size) {
    const current = [...unvisited].sort((first, second) => (distances.get(first) ?? Number.POSITIVE_INFINITY) - (distances.get(second) ?? Number.POSITIVE_INFINITY))[0];
    const currentDistance = distances.get(current) ?? Number.POSITIVE_INFINITY;
    if (!Number.isFinite(currentDistance) || current === endKey) break;
    unvisited.delete(current);
    for (const edge of outgoing.get(current)!) {
      if (!unvisited.has(edge.to)) continue;
      const candidate = currentDistance + edge.distanceMeters;
      if (candidate < (distances.get(edge.to) ?? Number.POSITIVE_INFINITY)) {
        distances.set(edge.to, candidate);
        previous.set(edge.to, edge);
      }
    }
  }
  if (!previous.has(endKey)) return null;
  const edges: RoadPedestrianRouteEdge[] = [];
  let cursor = endKey;
  while (cursor !== startKey) {
    const edge = previous.get(cursor);
    /* v8 ignore next -- every visited node except the start has a predecessor */
    if (!edge) return null;
    edges.unshift(edge);
    cursor = edge.from;
  }
  return edges;
}

export function findFastestPedestrianRouteThrough(
  roads: RoadSegmentData[],
  locations: RoadPedestrianRouteLocation[],
  pedestrian: Partial<RoadPedestrianProfile> = {},
): RoadPedestrianRoute | null {
  if (locations.length < 2) return null;
  const walkingSpeedKph = pedestrian.walkingSpeedKph && pedestrian.walkingSpeedKph > 0
    ? pedestrian.walkingSpeedKph
    : DEFAULT_ROAD_PEDESTRIAN_PROFILE.walkingSpeedKph;
  const graph = createPedestrianRoutingGraph(roads, locations);
  const routeEdges: RoadPedestrianRouteEdge[] = [];
  for (let index = 0; index < locations.length - 1; index += 1) {
    const leg = findFastestPedestrianLeg(graph, locations[index], locations[index + 1]);
    if (!leg) return null;
    routeEdges.push(...leg);
  }
  const points = routeEdges.length
    ? routeEdges.flatMap((edge, index) => index === 0 ? edge.points : edge.points.slice(1))
    : [locations[0].point];
  const distanceMeters = routeEdges.reduce((total, edge) => total + edge.distanceMeters, 0);
  return {
    crossingCount: new Set(routeEdges.filter((edge) => edge.pathKind === "CROSSWALK").map((edge) => edge.pathId)).size,
    distanceMeters,
    durationSeconds: distanceMeters / (walkingSpeedKph / 3.6),
    edges: routeEdges,
    legCount: locations.length - 1,
    locations,
    points,
    roadIds: [...new Set(routeEdges.map((edge) => edge.roadId))],
  };
}

export function findFastestPedestrianRoute(
  roads: RoadSegmentData[],
  start: RoadPedestrianRouteLocation,
  end: RoadPedestrianRouteLocation,
  pedestrian: Partial<RoadPedestrianProfile> = {},
): RoadPedestrianRoute | null {
  return findFastestPedestrianRouteThrough(roads, [start, end], pedestrian);
}
