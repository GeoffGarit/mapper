import { describe, expect, it } from "vitest";

import { isMapTheme } from "@/lib/map-theme";

describe("map themes", () => {
  it("accepts only the two supported map themes", () => {
    expect(isMapTheme("LIGHT")).toBe(true);
    expect(isMapTheme("DARK")).toBe(true);
    expect(isMapTheme("SYSTEM")).toBe(false);
  });
});
