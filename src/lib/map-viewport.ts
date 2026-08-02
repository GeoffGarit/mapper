export type { MapView, Point } from "@/map-renderer/contracts";

import type { MapView, Point } from "@/map-renderer/contracts";

export const INITIAL_MAP_VIEW: MapView = { x: 0, y: 0, z: 10 };
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 20;

export function clampZoom(zoom: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

export function scaleForZoom(zoom: number) {
  return 2 ** ((zoom - INITIAL_MAP_VIEW.z) / 2);
}

export function panView(view: MapView, delta: Point): MapView {
  const scale = scaleForZoom(view.z);
  return {
    ...view,
    x: view.x - delta.x / scale,
    y: view.y - delta.y / scale,
  };
}

export function zoomViewAtPoint(
  view: MapView,
  nextZoom: number,
  offsetFromCenter: Point,
): MapView {
  const z = clampZoom(nextZoom);
  const previousScale = scaleForZoom(view.z);
  const nextScale = scaleForZoom(z);
  return {
    x: view.x + offsetFromCenter.x / previousScale - offsetFromCenter.x / nextScale,
    y: view.y + offsetFromCenter.y / previousScale - offsetFromCenter.y / nextScale,
    z,
  };
}

export function distanceBetween(first: Point, second: Point) {
  return Math.hypot(second.x - first.x, second.y - first.y);
}

export function midpoint(first: Point, second: Point): Point {
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}

export function easeOutCubic(progress: number) {
  return 1 - (1 - progress) ** 3;
}

export function interpolateView(
  start: MapView,
  target: MapView,
  progress: number,
): MapView {
  const easedProgress = easeOutCubic(progress);
  return {
    x: start.x + (target.x - start.x) * easedProgress,
    y: start.y + (target.y - start.y) * easedProgress,
    z: start.z + (target.z - start.z) * easedProgress,
  };
}

export function parseCoordinate(value: unknown) {
  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }

  const coordinate = Number(value);
  return Number.isFinite(coordinate) ? coordinate : null;
}
