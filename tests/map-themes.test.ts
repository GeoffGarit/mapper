import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  findUnique: vi.fn(),
}));

vi.mock("@/lib/database", () => ({
  getDatabase: () => ({
    mapThemeDefinition: {
      findMany: mocks.findMany,
      findUnique: mocks.findUnique,
    },
  }),
}));

import { BUILT_IN_MAP_THEMES } from "@mapper/map-renderer";
import { findMapTheme, listMapThemes } from "@/lib/map-themes";

const custom = {
  ...BUILT_IN_MAP_THEMES[0],
  id: "studio-light",
  name: "Studio clair",
};

describe("map theme catalogue", () => {
  beforeEach(() => {
    mocks.findMany.mockResolvedValue([]);
    mocks.findUnique.mockResolvedValue(null);
  });

  it("combines integrated and valid third-party themes", async () => {
    const createdAt = new Date("2026-07-30T10:00:00Z");
    mocks.findMany.mockResolvedValue([
      { id: custom.id, manifest: custom, createdAt },
      { id: "broken", manifest: {}, createdAt },
    ]);
    const themes = await listMapThemes();
    expect(themes).toHaveLength(11);
    expect(themes[0]).toMatchObject({ id: "mapper-light", builtIn: true });
    expect(themes.at(-1)).toMatchObject({ id: "studio-light", builtIn: false, createdAt });
    expect(mocks.findMany).toHaveBeenCalledWith({
      where: { builtIn: false },
      orderBy: { createdAt: "asc" },
      select: { id: true, manifest: true, createdAt: true },
    });
  });

  it("finds integrated, custom, missing and invalid themes", async () => {
    await expect(findMapTheme("mapper-dark")).resolves.toMatchObject({ id: "mapper-dark" });
    expect(mocks.findUnique).not.toHaveBeenCalled();
    mocks.findUnique.mockResolvedValueOnce({ id: custom.id, manifest: custom });
    await expect(findMapTheme(custom.id)).resolves.toEqual(custom);
    await expect(findMapTheme("missing")).resolves.toBeNull();
    mocks.findUnique.mockResolvedValueOnce({ id: "broken", manifest: {} });
    await expect(findMapTheme("broken")).resolves.toBeNull();
  });
});
