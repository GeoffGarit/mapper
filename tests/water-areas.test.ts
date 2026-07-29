import { describe, expect, it } from "vitest";
import { connectedWaterAreaIds, isBrushShape, screenToWorld, splitAreaByEraser, waterAreaContainsPoint, waterAreasTouch, type WaterAreaData } from "@/lib/water-areas";

const area = (overrides: Partial<WaterAreaData> = {}): WaterAreaData => ({ id: "a", name: "Lac", description: "", brushShape: "ROUND", brushWidth: 10, points: [{ x: 0, y: 0 }], ...overrides });

describe("water areas", () => {
  it("validates brush shapes and converts screen coordinates", () => {
    expect(isBrushShape("ROUND")).toBe(true);
    expect(isBrushShape("TRIANGLE")).toBe(false);
    expect(screenToWorld({ x: 150, y: 25 }, { x: 200, y: 100 }, { x: 10, y: 20 }, 5)).toEqual({ x: 20, y: 15 });
  });
  it("hits round and square dots", () => {
    expect(waterAreaContainsPoint(area(), { x: 3, y: 4 })).toBe(true);
    expect(waterAreaContainsPoint(area(), { x: 6, y: 0 })).toBe(false);
    expect(waterAreaContainsPoint(area({ brushShape: "SQUARE" }), { x: 5, y: 5 })).toBe(true);
    expect(waterAreaContainsPoint(area({ brushShape: "SQUARE" }), { x: 6, y: 0 })).toBe(false);
  });
  it("hits strokes including a zero-length segment", () => {
    expect(waterAreaContainsPoint(area({ points: [{ x: 0, y: 0 }, { x: 10, y: 0 }] }), { x: 5, y: 4 })).toBe(true);
    expect(waterAreaContainsPoint(area({ points: [{ x: 0, y: 0 }, { x: 10, y: 0 }] }), { x: 20, y: 0 })).toBe(false);
    expect(waterAreaContainsPoint(area({ points: [{ x: 0, y: 0 }, { x: 0, y: 0 }] }), { x: 3, y: 4 })).toBe(true);
  });
  it("detects touching dots, strokes and crossing strokes", () => {
    expect(waterAreasTouch(area(), area({ id: "b", points: [{ x: 9, y: 0 }] }))).toBe(true);
    expect(waterAreasTouch(area(), area({ id: "b", points: [{ x: 20, y: 0 }] }))).toBe(false);
    expect(waterAreasTouch(
      area({ points: [{ x: -10, y: 0 }, { x: 10, y: 0 }] }),
      area({ id: "b", points: [{ x: 0, y: -10 }, { x: 0, y: 10 }] }),
    )).toBe(true);
    expect(waterAreasTouch(
      area({ brushWidth: 2, points: [{ x: -10, y: 0 }, { x: 10, y: 0 }] }),
      area({ id: "b", brushWidth: 2, points: [{ x: -10, y: 10 }, { x: 10, y: 10 }] }),
    )).toBe(false);
  });
  it("finds an entire transitive connected component", () => {
    const areas = [
      area({ id: "a", points: [{ x: 0, y: 0 }] }),
      area({ id: "b", points: [{ x: 9, y: 0 }] }),
      area({ id: "c", points: [{ x: 18, y: 0 }] }),
      area({ id: "far", points: [{ x: 100, y: 0 }] }),
    ];
    expect(connectedWaterAreaIds(areas, "a")).toEqual(["a", "b", "c"]);
  });

  it("keeps an untouched stroke and a single-point object unchanged", () => {
    const stroke = area({ points: [{ x: -20, y: 0 }, { x: 20, y: 0 }] });
    const distantEraser = area({ id: "eraser", points: [{ x: 100, y: 0 }] });
    expect(splitAreaByEraser(stroke, distantEraser)).toEqual([stroke.points]);
    expect(splitAreaByEraser(area(), distantEraser)).toEqual([[{ x: 0, y: 0 }]]);
  });

  it("splits a stroke into distinct fragments where the eraser cuts it", () => {
    const stroke = area({ brushWidth: 10, points: [{ x: -30, y: 0 }, { x: -20, y: 0 }, { x: 30, y: 0 }] });
    const eraser = area({ id: "eraser", brushWidth: 12, points: [{ x: 0, y: 0 }] });
    const fragments = splitAreaByEraser(stroke, eraser);
    expect(fragments).toHaveLength(2);
    expect(fragments[0].at(-1)!.x).toBeLessThan(0);
    expect(fragments[1][0].x).toBeGreaterThan(0);
  });

  it("removes a stroke that is entirely covered", () => {
    const stroke = area({ points: [{ x: -2, y: 0 }, { x: 2, y: 0 }] });
    const eraser = area({ id: "eraser", brushWidth: 30, points: [{ x: 0, y: 0 }] });
    expect(splitAreaByEraser(stroke, eraser)).toEqual([]);
  });
});
