import { distanceBetween, type Point } from "@/lib/map-viewport";
import { roadSnapOffsets } from "@/lib/road-presets";
import type { RoadSegmentData } from "@/map-renderer/contracts";

export type RoadIntersection = { point: Point; roadIds: string[]; crosswalk: boolean; degree: number };
export type RoadFragment = { source: RoadSegmentData; points: Point[] };
export type RoadSnapTarget = { point: Point; roadId: string; endpoint: "START" | "END" | null; lineOffset: number; tangent: Point };

export function centerInteriorRoadSnap(target: RoadSnapTarget | null): RoadSnapTarget | null {
  if (!target || target.endpoint || target.lineOffset === 0) return target;
  const tangentLength = Math.max(Number.EPSILON, Math.hypot(target.tangent.x, target.tangent.y));
  return {
    ...target,
    point: {
      x: target.point.x + target.tangent.y / tangentLength * target.lineOffset,
      y: target.point.y - target.tangent.x / tangentLength * target.lineOffset,
    },
    lineOffset: 0,
  };
}

export function roadPolylineLength(points: Point[]): number {
  return points.slice(1).reduce((total, point, index) => total + Math.hypot(point.x - points[index].x, point.y - points[index].y), 0);
}

export function roundaboutPoints(center: Point, innerRadius: number, roadWidth: number): Point[] {
  const radius = innerRadius + roadWidth / 2;
  const samples = 96;
  const points = Array.from({ length: samples + 1 }, (_, index) => {
    const angle = -Math.PI * 2 * index / samples;
    return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
  });
  points[points.length - 1] = points[0];
  return points;
}

const ROAD_INTERSECTION_TOLERANCE = 0.001;

function pointSegmentProjection(point: Point, start: Point, end: Point) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return { distance: Math.hypot(point.x - start.x, point.y - start.y), point: start };
  const ratio = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  const projected = { x: start.x + ratio * dx, y: start.y + ratio * dy };
  return { distance: Math.hypot(point.x - projected.x, point.y - projected.y), point: projected };
}

const pointSegmentDistance = (point: Point, start: Point, end: Point) => pointSegmentProjection(point, start, end).distance;

export function roadContainsPoint(road: RoadSegmentData, point: Point): boolean {
  const tolerance = Math.max(3, road.preset.category === "PEDESTRIAN" ? 3 : 5);
  return road.points.slice(1).some((end, index) => pointSegmentDistance(point, road.points[index], end) <= tolerance);
}

function roadPassesExactlyThrough(road: RoadSegmentData, point: Point): boolean {
  return road.points.slice(1).some((end, index) => pointSegmentDistance(point, road.points[index], end) < 0.001);
}

function segmentIntersection(a: Point, b: Point, c: Point, d: Point): Point | null {
  const endpointContact = [
    { endpoint: a, ...pointSegmentProjection(a, c, d) },
    { endpoint: b, ...pointSegmentProjection(b, c, d) },
    { endpoint: c, ...pointSegmentProjection(c, a, b) },
    { endpoint: d, ...pointSegmentProjection(d, a, b) },
  ].sort((first, second) => first.distance - second.distance)[0];
  const tolerantContact = endpointContact.distance < ROAD_INTERSECTION_TOLERANCE
    ? endpointContact.endpoint
    : null;
  const denominator = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
  if (Math.abs(denominator) < 1e-8) return null;
  const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / denominator;
  const u = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / denominator;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1
    ? { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }
    : tolerantContact;
}

const pedestrianAccess = (road: RoadSegmentData) => road.preset.category === "PEDESTRIAN" || road.preset.sidewalkLeft || road.preset.sidewalkRight;
const pointKey = (point: Point) => `${Math.round(point.x * 1000)},${Math.round(point.y * 1000)}`;

export function roadIntersections(roads: RoadSegmentData[]): RoadIntersection[] {
  const intersections = new Map<string, RoadIntersection>();
  const register = (first: RoadSegmentData, firstPiece: number, second: RoadSegmentData, secondPiece: number) => {
      const firstEnd = first.points[firstPiece + 1];
      const secondEnd = second.points[secondPiece + 1];
      const point = segmentIntersection(first.points[firstPiece], firstEnd, second.points[secondPiece], secondEnd);
      if (!point) return;
      const key = pointKey(point);
      const current = intersections.get(key);
      intersections.set(key, {
        point,
        roadIds: [...new Set([...(current?.roadIds ?? []), first.id, second.id])],
        crosswalk: Boolean(current?.crosswalk) || pedestrianAccess(first) || pedestrianAccess(second),
        degree: 0,
      });
  };
  roads.forEach((first, firstIndex) => {
    roads.slice(firstIndex + 1).forEach((second) => first.points.slice(1).forEach((_, firstPiece) => second.points.slice(1).forEach((__, secondPiece) => register(first, firstPiece, second, secondPiece))));
    first.points.slice(1).forEach((_, firstPiece) => first.points.slice(firstPiece + 3).forEach((__, relativeSecondPiece) => register(first, firstPiece, first, firstPiece + relativeSecondPiece + 2)));
  });
  return [...intersections.values()].map((intersection) => ({
    ...intersection,
    degree: roads.reduce((degree, road) => {
      if (!roadPassesExactlyThrough(road, intersection.point)) return degree;
      return degree + road.points.slice(1).reduce((incidence, end, index) => {
        const start = road.points[index];
        if (pointSegmentDistance(intersection.point, start, end) >= 0.001) return incidence;
        const atStart = Math.hypot(start.x - intersection.point.x, start.y - intersection.point.y) < 0.001;
        const atEnd = Math.hypot(end.x - intersection.point.x, end.y - intersection.point.y) < 0.001;
        return incidence + (atStart || atEnd ? Number(atStart) + Number(atEnd) : 2);
      }, 0);
    }, 0),
  })).filter((intersection) => intersection.degree > 1);
}

export function connectedRoadAxisIds(roads: RoadSegmentData[], selectedId: string): string[] {
  const roadsById = new Map(roads.map((road) => [road.id, road]));
  const origin = roadsById.get(selectedId);
  if (!origin) return [selectedId];
  const endpoints = new Map<string, string[]>();
  roads.forEach((road) => [road.points[0], road.points.at(-1)].forEach((point) => {
    if (!point) return;
    const key = pointKey(point);
    endpoints.set(key, [...(endpoints.get(key) ?? []), road.id]);
  }));
  const selected = new Set([selectedId]);
  const queue = [selectedId];
  const belongsToAxis = (road: RoadSegmentData) => road.preset.id === origin.preset.id && road.speed === origin.speed;
  if (origin.preset.id.endsWith("-roundabout")) {
    while (queue.length) {
      const road = roadsById.get(queue.shift()!)!;
      [road.points[0], road.points.at(-1)].forEach((point) => {
        if (!point) return;
        endpoints.get(pointKey(point))!.filter((id) => belongsToAxis(roadsById.get(id)!)).forEach((id) => {
          if (!selected.has(id)) {
            selected.add(id);
            queue.push(id);
          }
        });
      });
    }
    return [...selected];
  }
  const intersections = roadIntersections(roads);
  const axisBoundaries = new Set([
    ...intersections.filter((intersection) => intersection.degree > 2).map((intersection) => pointKey(intersection.point)),
    ...intersections
      .filter((intersection) => intersection.roadIds.some((id) => roadsById.get(id)?.preset.id.endsWith("-roundabout")))
      .map((intersection) => pointKey(intersection.point)),
  ]);
  while (queue.length) {
    const road = roadsById.get(queue.shift()!)!;
    [road.points[0], road.points.at(-1)].forEach((point) => {
      if (!point) return;
      if (axisBoundaries.has(pointKey(point))) return;
      const neighbours = endpoints.get(pointKey(point))!.filter((id) => belongsToAxis(roadsById.get(id)!));
      if (neighbours.length !== 2) return;
      neighbours.forEach((id) => { if (!selected.has(id)) { selected.add(id); queue.push(id); } });
    });
  }
  return [...selected];
}

const samePoint = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y) < 0.001;

export function splitRoadsAtIntersections(roads: RoadSegmentData[]): RoadFragment[] {
  const cuts = roadIntersections(roads).filter((intersection) => intersection.degree > 2).map((intersection) => intersection.point);
  return roads.flatMap((road) => {
    if (road.preset.id?.endsWith("-roundabout")) return [{ source: road, points: road.points }];
    const first = road.points[0];
    const last = road.points.at(-1);
    if (!first || !last) return [{ source: road, points: road.points }];
    const fragments: Point[][] = [];
    let current = [first];
    road.points.slice(1).forEach((end, index) => {
      const start = road.points[index];
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const lengthSquared = dx * dx + dy * dy;
      const pieceCuts = cuts
        .filter((point) => !samePoint(point, first) && !samePoint(point, last) && pointSegmentDistance(point, start, end) < 0.001)
        .map((point) => ({ point, ratio: ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared }))
        .filter(({ ratio }) => ratio > 0.000001 && ratio <= 1)
        .sort((left, right) => left.ratio - right.ratio);
      pieceCuts.forEach(({ point }) => {
        current.push(point);
        fragments.push(current);
        current = [point];
      });
      if (!samePoint(current.at(-1)!, end)) current.push(end);
    });
    if (current.length > 1) fragments.push(current);
    return (fragments.length ? fragments : [road.points]).map((points) => ({ source: road, points }));
  });
}

export function curvePoints(start: Point, end: Point, startTangent?: Point): Point[] {
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  if (distance < 0.01) return [start, end];
  const chord = { x: (end.x - start.x) / distance, y: (end.y - start.y) / distance };
  const tangentLength = startTangent ? Math.hypot(startTangent.x, startTangent.y) : 0;
  const tangent = tangentLength
    ? { x: startTangent!.x / tangentLength, y: startTangent!.y / tangentLength }
    : { x: chord.x * Math.cos(Math.PI / 6) + chord.y * Math.sin(Math.PI / 6), y: chord.y * Math.cos(Math.PI / 6) - chord.x * Math.sin(Math.PI / 6) };
  const normal = { x: -tangent.y, y: tangent.x };
  const delta = { x: end.x - start.x, y: end.y - start.y };
  const normalProjection = delta.x * normal.x + delta.y * normal.y;
  if (Math.abs(normalProjection) < 0.000001) return [start, end];
  const signedRadius = distance ** 2 / (2 * normalProjection);
  const center = { x: start.x + normal.x * signedRadius, y: start.y + normal.y * signedRadius };
  const startAngle = Math.atan2(start.y - center.y, start.x - center.x);
  const endAngle = Math.atan2(end.y - center.y, end.x - center.x);
  let sweep = endAngle - startAngle;
  if (signedRadius > 0 && sweep <= 0) sweep += Math.PI * 2;
  if (signedRadius < 0 && sweep >= 0) sweep -= Math.PI * 2;
  const sampleCount = Math.max(32, Math.ceil(Math.abs(sweep) * 64));
  const radius = Math.abs(signedRadius);
  const points = Array.from({ length: sampleCount + 1 }, (_, index) => {
    const angle = startAngle + sweep * index / sampleCount;
    return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
  });
  points[0] = start;
  points[points.length - 1] = end;
  return points;
}

export function smoothFreehandPoints(points: Point[]): Point[] {
  if (points.length < 3) return points;
  const lastIndex = points.length - 1;
  const sample = (index: number) => points[Math.max(0, Math.min(lastIndex, index))];
  const filtered = points.map((point, index) => {
    if (index === 0 || index === lastIndex) return point;
    const beforeFar = sample(index - 2);
    const before = sample(index - 1);
    const after = sample(index + 1);
    const afterFar = sample(index + 2);
    return {
      x: (beforeFar.x + before.x * 3 + point.x * 5 + after.x * 3 + afterFar.x) / 13,
      y: (beforeFar.y + before.y * 3 + point.y * 5 + after.y * 3 + afterFar.y) / 13,
    };
  });
  return Array.from({ length: 2 }).reduce<Point[]>((smoothed) => {
    const result = [smoothed[0]];
    smoothed.slice(1).forEach((end, index) => {
      const start = smoothed[index];
      result.push(
        { x: start.x * 0.75 + end.x * 0.25, y: start.y * 0.75 + end.y * 0.25 },
        { x: start.x * 0.25 + end.x * 0.75, y: start.y * 0.25 + end.y * 0.75 },
      );
    });
    result.push(smoothed.at(-1)!);
    return result;
  }, filtered);
}

export function roadEndTangent(road: RoadSegmentData): Point | undefined {
  const end = road.points.at(-1);
  const before = road.points.at(-2);
  if (!end || !before) return undefined;
  const earlier = road.points.at(-3);
  if (earlier) {
    const denominator = 2 * (earlier.x * (before.y - end.y) + before.x * (end.y - earlier.y) + end.x * (earlier.y - before.y));
    if (Math.abs(denominator) > 0.000001) {
      const earlierSquared = earlier.x ** 2 + earlier.y ** 2;
      const beforeSquared = before.x ** 2 + before.y ** 2;
      const endSquared = end.x ** 2 + end.y ** 2;
      const center = {
        x: (earlierSquared * (before.y - end.y) + beforeSquared * (end.y - earlier.y) + endSquared * (earlier.y - before.y)) / denominator,
        y: (earlierSquared * (end.x - before.x) + beforeSquared * (earlier.x - end.x) + endSquared * (before.x - earlier.x)) / denominator,
      };
      const tangent = { x: -(end.y - center.y), y: end.x - center.x };
      const chord = { x: end.x - before.x, y: end.y - before.y };
      return tangent.x * chord.x + tangent.y * chord.y >= 0 ? tangent : { x: -tangent.x, y: -tangent.y };
    }
  }
  return { x: end.x - before.x, y: end.y - before.y };
}

export function roadEndpointTangent(road: RoadSegmentData, point: Point): Point | undefined {
  if (road.points.length < 2) return undefined;
  const first = road.points[0];
  const second = road.points[1];
  const last = road.points.at(-1)!;
  const beforeLast = road.points.at(-2)!;
  if (samePoint(point, last)) return { x: last.x - beforeLast.x, y: last.y - beforeLast.y };
  if (samePoint(point, first)) return { x: first.x - second.x, y: first.y - second.y };
  return undefined;
}

function projectedPointOnSegment(point: Point, start: Point, end: Point) {
  const delta = { x: end.x - start.x, y: end.y - start.y };
  const lengthSquared = delta.x * delta.x + delta.y * delta.y;
  const ratio = lengthSquared ? Math.max(0, Math.min(1, ((point.x - start.x) * delta.x + (point.y - start.y) * delta.y) / lengthSquared)) : 0;
  const projected = { x: start.x + delta.x * ratio, y: start.y + delta.y * ratio };
  return { point: projected, distance: Math.hypot(point.x - projected.x, point.y - projected.y), tangent: delta };
}

function offsetSnapPolyline(points: Point[], offset: number): Point[] {
  return points.map((point, index) => {
    const before = points[Math.max(0, index - 1)];
    const after = points[Math.min(points.length - 1, index + 1)];
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
    return { x: point.x - (after.y - before.y) / length * offset, y: point.y + (after.x - before.x) / length * offset };
  });
}

type RoadSnapPolyline = { lineOffset: number; points: Point[]; road: RoadSegmentData };

const roadSnapPolylineCache = new WeakMap<RoadSegmentData, { all: RoadSnapPolyline[]; centerline: RoadSnapPolyline[] }>();

function roadSnapPolylines(road: RoadSegmentData, centerlineOnly: boolean): RoadSnapPolyline[] {
  const cached = roadSnapPolylineCache.get(road);
  if (cached) return centerlineOnly ? cached.centerline : cached.all;
  const centerline = [{ lineOffset: 0, points: road.points, road }];
  const all = roadSnapOffsets(road.preset).map((lineOffset) => ({
    lineOffset,
    points: lineOffset === 0 ? road.points : offsetSnapPolyline(road.points, lineOffset),
    road,
  }));
  roadSnapPolylineCache.set(road, { all, centerline });
  return centerlineOnly ? centerline : all;
}

export function nearestRoadSnap(roads: RoadSegmentData[], point: Point, maximumDistance: number, excludedRoadIds: string[] = [], centerlineOnly = false): RoadSnapTarget | null {
  const excluded = new Set(excludedRoadIds);
  const eligible = roads.flatMap((road) => !excluded.has(road.id) && road.points.length >= 2 ? roadSnapPolylines(road, centerlineOnly) : []);
  let nearestEndpoint: (RoadSnapTarget & { distance: number }) | null = null;
  eligible.forEach(({ lineOffset, points, road }) => {
    const first = points[0];
    const second = points[1];
    const last = points.at(-1)!;
    const beforeLast = points.at(-2)!;
    const candidates = [
      { point: first, roadId: road.id, endpoint: "START" as const, lineOffset, tangent: { x: second.x - first.x, y: second.y - first.y }, distance: distanceBetween(first, point) },
      { point: last, roadId: road.id, endpoint: "END" as const, lineOffset, tangent: { x: beforeLast.x - last.x, y: beforeLast.y - last.y }, distance: distanceBetween(last, point) },
    ];
    candidates.forEach((candidate) => {
      if (candidate.distance <= maximumDistance && (!nearestEndpoint || candidate.distance < nearestEndpoint.distance)) nearestEndpoint = candidate;
    });
  });
  if (nearestEndpoint) {
    const target = nearestEndpoint as RoadSnapTarget & { distance: number };
    return { point: target.point, roadId: target.roadId, endpoint: target.endpoint, lineOffset: target.lineOffset, tangent: target.tangent };
  }
  let nearestProjection: (RoadSnapTarget & { distance: number }) | null = null;
  eligible.forEach(({ lineOffset, points, road }) => points.slice(1).forEach((end, index) => {
    const candidate = { ...projectedPointOnSegment(point, points[index], end), roadId: road.id, endpoint: null, lineOffset };
    if (candidate.distance <= maximumDistance && (!nearestProjection || candidate.distance < nearestProjection.distance)) nearestProjection = candidate;
  }));
  if (!nearestProjection) return null;
  const target = nearestProjection as RoadSnapTarget & { distance: number };
  return { point: target.point, roadId: target.roadId, endpoint: target.endpoint, lineOffset: target.lineOffset, tangent: target.tangent };
}

export function doubleTangentCurvePoints(start: Point, end: Point, startTangent: Point, endTangent: Point): Point[] {
  const distance = distanceBetween(start, end);
  if (distance < 0.01) return [start, end];
  const chord = { x: (end.x - start.x) / distance, y: (end.y - start.y) / distance };
  const normalize = (tangent: Point, fallback: Point) => {
    const length = Math.hypot(tangent.x, tangent.y);
    return length > 0.000001 ? { x: tangent.x / length, y: tangent.y / length } : fallback;
  };
  const startUnit = normalize(startTangent, chord);
  const endUnit = normalize(endTangent, chord);
  const handleLength = distance * 0.38;
  const firstControl = { x: start.x + startUnit.x * handleLength, y: start.y + startUnit.y * handleLength };
  const secondControl = { x: end.x - endUnit.x * handleLength, y: end.y - endUnit.y * handleLength };
  return Array.from({ length: 33 }, (_, index) => {
    const ratio = index / 32;
    const inverse = 1 - ratio;
    return {
      x: inverse ** 3 * start.x + 3 * inverse ** 2 * ratio * firstControl.x + 3 * inverse * ratio ** 2 * secondControl.x + ratio ** 3 * end.x,
      y: inverse ** 3 * start.y + 3 * inverse ** 2 * ratio * firstControl.y + 3 * inverse * ratio ** 2 * secondControl.y + ratio ** 3 * end.y,
    };
  });
}
