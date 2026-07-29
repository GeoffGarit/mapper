import type { Point } from "@/lib/map-viewport";

export const brushShapes = ["ROUND", "SQUARE"] as const;
export type BrushShape = (typeof brushShapes)[number];

export type WaterAreaData = {
  id: string;
  name: string;
  description: string;
  brushShape: BrushShape;
  brushWidth: number;
  points: Point[];
};

export type EraserScope = "ALL" | "WATER" | "FORESTS" | "RELIEF";
export type EraserStrokeData = Omit<WaterAreaData, "name" | "description"> & {
  scope: EraserScope;
  waterAreaIds?: string[];
  forestAreaIds?: string[];
  reliefAreaIds?: string[];
};

export function isBrushShape(value: unknown): value is BrushShape {
  return brushShapes.includes(value as BrushShape);
}

export function screenToWorld(
  screenPoint: Point,
  viewportSize: Point,
  view: { x: number; y: number },
  scale: number,
): Point {
  return {
    x: view.x + (screenPoint.x - viewportSize.x / 2) / scale,
    y: view.y + (screenPoint.y - viewportSize.y / 2) / scale,
  };
}

function distanceToSegment(point: Point, start: Point, end: Point) {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const lengthSquared = deltaX ** 2 + deltaY ** 2;
  if (lengthSquared === 0) {
    return Math.hypot(point.x - start.x, point.y - start.y);
  }
  const ratio = Math.max(
    0,
    Math.min(1, ((point.x - start.x) * deltaX + (point.y - start.y) * deltaY) / lengthSquared),
  );
  return Math.hypot(
    point.x - (start.x + ratio * deltaX),
    point.y - (start.y + ratio * deltaY),
  );
}

function areaSegments(area: WaterAreaData): [Point, Point][] {
  if (area.points.length === 1) return [[area.points[0], area.points[0]]];
  return area.points.slice(1).map((point, index) => [area.points[index], point]);
}

function crossProduct(first: Point, second: Point, third: Point) {
  return (second.x - first.x) * (third.y - first.y) -
    (second.y - first.y) * (third.x - first.x);
}

function segmentDistance([firstStart, firstEnd]: [Point, Point], [secondStart, secondEnd]: [Point, Point]) {
  const firstDegenerate = firstStart.x === firstEnd.x && firstStart.y === firstEnd.y;
  const secondDegenerate = secondStart.x === secondEnd.x && secondStart.y === secondEnd.y;
  const boundingBoxesOverlap =
    Math.max(firstStart.x, firstEnd.x) >= Math.min(secondStart.x, secondEnd.x) &&
    Math.max(secondStart.x, secondEnd.x) >= Math.min(firstStart.x, firstEnd.x) &&
    Math.max(firstStart.y, firstEnd.y) >= Math.min(secondStart.y, secondEnd.y) &&
    Math.max(secondStart.y, secondEnd.y) >= Math.min(firstStart.y, firstEnd.y);
  const intersects = !firstDegenerate && !secondDegenerate && boundingBoxesOverlap &&
    crossProduct(firstStart, firstEnd, secondStart) * crossProduct(firstStart, firstEnd, secondEnd) <= 0 &&
    crossProduct(secondStart, secondEnd, firstStart) * crossProduct(secondStart, secondEnd, firstEnd) <= 0;
  if (intersects) return 0;
  return Math.min(
    distanceToSegment(firstStart, secondStart, secondEnd),
    distanceToSegment(firstEnd, secondStart, secondEnd),
    distanceToSegment(secondStart, firstStart, firstEnd),
    distanceToSegment(secondEnd, firstStart, firstEnd),
  );
}

export function waterAreasTouch(first: WaterAreaData, second: WaterAreaData) {
  const maximumDistance = (first.brushWidth + second.brushWidth) / 2;
  return areaSegments(first).some((firstSegment) =>
    areaSegments(second).some((secondSegment) => segmentDistance(firstSegment, secondSegment) <= maximumDistance),
  );
}

export function connectedWaterAreaIds(areas: WaterAreaData[], selectedId: string) {
  const connected = new Set([selectedId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const area of areas) {
      if (connected.has(area.id)) continue;
      if (areas.some((candidate) => connected.has(candidate.id) && waterAreasTouch(area, candidate))) {
        connected.add(area.id);
        changed = true;
      }
    }
  }
  return [...connected];
}

export function splitAreaByEraser(area: WaterAreaData, eraser: WaterAreaData) {
  if (area.points.length === 1) return [area.points];
  const step = Math.max(1, Math.min(area.brushWidth, eraser.brushWidth) / 4);
  const sampled: Point[] = [];
  for (let index = 1; index < area.points.length; index += 1) {
    const start = area.points[index - 1];
    const end = area.points[index];
    const distance = Math.hypot(end.x - start.x, end.y - start.y);
    const steps = Math.max(1, Math.ceil(distance / step));
    for (let sample = index === 1 ? 0 : 1; sample <= steps; sample += 1) {
      const ratio = sample / steps;
      sampled.push({ x: start.x + (end.x - start.x) * ratio, y: start.y + (end.y - start.y) * ratio });
    }
  }
  const fragments: Point[][] = [];
  let current: Point[] = [];
  for (const point of sampled) {
    if (waterAreaContainsPoint(eraser, point)) {
      if (current.length) fragments.push(current);
      current = [];
    } else {
      current.push(point);
    }
  }
  if (current.length) fragments.push(current);
  return fragments.length === 1 && fragments[0].length === sampled.length ? [area.points] : fragments;
}

export function waterAreaContainsPoint(area: WaterAreaData, point: Point) {
  const radius = area.brushWidth / 2;
  if (area.points.length === 1) {
    const center = area.points[0];
    if (area.brushShape === "SQUARE") {
      return Math.abs(point.x - center.x) <= radius && Math.abs(point.y - center.y) <= radius;
    }
    return Math.hypot(point.x - center.x, point.y - center.y) <= radius;
  }

  return area.points.some((currentPoint, index) => {
    if (index === 0) {
      return false;
    }
    return distanceToSegment(point, area.points[index - 1], currentPoint) <= radius;
  });
}
