import type { Point, RoadPresetData, RoadSegmentData } from "./contracts";

const ROAD_INTERSECTION_TOLERANCE = 0.001;

export type RoadIntersection = {
  crosswalk: boolean;
  degree: number;
  point: Point;
  roadIds: string[];
};

const pedestrianAccess = (road: RoadSegmentData) => road.preset.category === "PEDESTRIAN"
  || road.preset.sidewalkLeft
  || road.preset.sidewalkRight;

function pointSegmentProjection(point: Point, start: Point, end: Point) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) {
    return { distance: Math.hypot(point.x - start.x, point.y - start.y), point: start };
  }
  const ratio = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  const projected = { x: start.x + ratio * dx, y: start.y + ratio * dy };
  return { distance: Math.hypot(point.x - projected.x, point.y - projected.y), point: projected };
}

const pointSegmentDistance = (point: Point, start: Point, end: Point) => pointSegmentProjection(point, start, end).distance;

function roadPassesExactlyThrough(road: RoadSegmentData, point: Point): boolean {
  return road.points.slice(1).some((end, index) => pointSegmentDistance(point, road.points[index], end) < ROAD_INTERSECTION_TOLERANCE);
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
    roads.slice(firstIndex + 1).forEach((second) => {
      first.points.slice(1).forEach((_, firstPiece) => {
        second.points.slice(1).forEach((__, secondPiece) => register(first, firstPiece, second, secondPiece));
      });
    });
    first.points.slice(1).forEach((_, firstPiece) => {
      first.points.slice(firstPiece + 3).forEach((__, relativeSecondPiece) => {
        register(first, firstPiece, first, firstPiece + relativeSecondPiece + 2);
      });
    });
  });
  return [...intersections.values()].map((intersection) => ({
    ...intersection,
    degree: roads.reduce((degree, road) => {
      if (!roadPassesExactlyThrough(road, intersection.point)) return degree;
      return degree + road.points.slice(1).reduce((incidence, end, index) => {
        const start = road.points[index];
        if (pointSegmentDistance(intersection.point, start, end) >= ROAD_INTERSECTION_TOLERANCE) return incidence;
        const atStart = Math.hypot(start.x - intersection.point.x, start.y - intersection.point.y) < ROAD_INTERSECTION_TOLERANCE;
        const atEnd = Math.hypot(end.x - intersection.point.x, end.y - intersection.point.y) < ROAD_INTERSECTION_TOLERANCE;
        return incidence + (atStart || atEnd ? Number(atStart) + Number(atEnd) : 2);
      }, 0);
    }, 0),
  })).filter((intersection) => intersection.degree > 1);
}

export function roadPresetWidthMeters(preset: RoadPresetData): number {
  const laneWidth = { PEDESTRIAN: 1.5, URBAN: 3, RURAL: 3.5 }[preset.category];
  const laneCount = preset.lanesForward + preset.lanesBackward;
  const sidewalkWidth = (Number(preset.sidewalkLeft) + Number(preset.sidewalkRight)) * 1.8;
  const cycleTrackCount = Number(preset.cycleTrackLeft) + Number(preset.cycleTrackRight);
  const cycleTrackWidth = cycleTrackCount * 1.5;
  const ruralCycleSetback = preset.category === "RURAL" ? cycleTrackCount : 0;
  const activeDirections = Number(preset.lanesForward > 0) + Number(preset.lanesBackward > 0);
  const medianWidth = preset.divided && activeDirections === 2 ? preset.medianWidth : 0;
  const emergencyLaneWidth = preset.motorway ? activeDirections * 2.5 : 0;
  const safetyBarrierClearance = preset.motorway ? 1.5 : 0;
  const width = laneCount * laneWidth + sidewalkWidth + cycleTrackWidth + ruralCycleSetback + medianWidth + emergencyLaneWidth + safetyBarrierClearance;
  return Math.round(width * 10) / 10;
}
