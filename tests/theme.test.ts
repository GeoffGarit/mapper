import { describe, expect, it } from "vitest";

import { isThemePreference, resolveTheme } from "@/lib/theme";

describe("theme utilities", () => {
  it("validates persisted preferences", () => {
    expect(isThemePreference("SYSTEM")).toBe(true);
    expect(isThemePreference("LIGHT")).toBe(true);
    expect(isThemePreference("DARK")).toBe(true);
    expect(isThemePreference("sepia")).toBe(false);
  });

  it("resolves explicit and operating-system themes", () => {
    expect(resolveTheme("SYSTEM", true)).toBe("dark");
    expect(resolveTheme("SYSTEM", false)).toBe("light");
    expect(resolveTheme("LIGHT", true)).toBe("light");
    expect(resolveTheme("DARK", false)).toBe("dark");
  });
});
