import { describe, expect, it } from "vitest";

import {
  clampZoom,
  distanceBetween,
  easeOutCubic,
  INITIAL_MAP_VIEW,
  interpolateView,
  midpoint,
  panView,
  parseCoordinate,
  scaleForZoom,
  zoomViewAtPoint,
} from "@/lib/map-viewport";

describe("map viewport mathematics", () => {
  it("clamps and converts zoom levels to scale", () => {
    expect(clampZoom(-10)).toBe(1);
    expect(clampZoom(25)).toBe(20);
    expect(clampZoom(12)).toBe(12);
    expect(scaleForZoom(10)).toBe(1);
    expect(scaleForZoom(12)).toBe(2);
  });

  it("pans in world coordinates according to zoom", () => {
    expect(panView(INITIAL_MAP_VIEW, { x: 20, y: -10 })).toEqual({ x: -20, y: 10, z: 10 });
    expect(panView({ x: 5, y: 5, z: 12 }, { x: 20, y: 10 })).toEqual({ x: -5, y: 0, z: 12 });
  });

  it("zooms around the pointer while preserving its world position", () => {
    expect(zoomViewAtPoint(INITIAL_MAP_VIEW, 12, { x: 100, y: 50 })).toEqual({ x: 50, y: 25, z: 12 });
    expect(zoomViewAtPoint(INITIAL_MAP_VIEW, 50, { x: 0, y: 0 }).z).toBe(20);
  });

  it("calculates touch distances and midpoints", () => {
    expect(distanceBetween({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
    expect(midpoint({ x: 0, y: 2 }, { x: 4, y: 6 })).toEqual({ x: 2, y: 4 });
  });

  it("parses valid coordinates and rejects invalid values", () => {
    expect(parseCoordinate(" 12.5 ")).toBe(12.5);
    expect(parseCoordinate(12)).toBeNull();
    expect(parseCoordinate(" ")).toBeNull();
    expect(parseCoordinate("unknown")).toBeNull();
  });

  it("interpolates navigation with a cubic ease-out", () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(interpolateView(
      { x: 0, y: 10, z: 10 },
      { x: 100, y: -10, z: 12 },
      0.5,
    )).toEqual({ x: 87.5, y: -7.5, z: 11.75 });
  });
});
