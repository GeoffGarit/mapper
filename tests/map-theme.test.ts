import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  BUILT_IN_MAP_THEMES,
  findBuiltInMapTheme,
  mapThemeFromRecord,
  mapThemeSdk,
  mapThemeStyle,
  type MapTheme,
  type MapThemeSdk,
} from "@mapper/map-renderer";
import {
  createMapThemeManifest,
  isMapThemeManifest,
  MAP_THEME_SDK_VERSION,
  parseMapThemeManifest,
} from "@mapper/map-theme-sdk";

const mapperLight = BUILT_IN_MAP_THEMES[0];

describe("map theme SDK", () => {
  it("keeps the package schema synchronized with the public web copy", () => {
    const packageSchema = readFileSync(fileURLToPath(new URL("../sdk/schema/map-theme.schema.json", import.meta.url)), "utf8");
    const publicSchema = readFileSync(fileURLToPath(new URL("../public/map-theme.schema.json", import.meta.url)), "utf8");
    expect(packageSchema).toBe(publicSchema);
  });

  it("ships ten named light and dark themes", () => {
    expect(BUILT_IN_MAP_THEMES).toHaveLength(10);
    expect(BUILT_IN_MAP_THEMES.map((theme) => theme.id)).toEqual([
      "mapper-light", "mapper-dark",
      "interstate-light", "interstate-dark",
      "continental-50-light", "continental-50-dark",
      "heritage-light", "heritage-dark",
      "navigator-light", "navigator-dark",
    ]);
    expect(findBuiltInMapTheme("mapper-dark")?.name).toBe("Mapper sombre");
    expect(findBuiltInMapTheme("unknown")).toBeUndefined();
  });

  it("validates and creates versioned manifests", () => {
    expect(MAP_THEME_SDK_VERSION).toBe(1);
    expect(isMapThemeManifest(mapperLight)).toBe(true);
    expect(isMapThemeManifest({ ...mapperLight, id: "Bad ID" })).toBe(false);
    expect(parseMapThemeManifest(mapperLight)).toEqual(mapperLight);
    expect(createMapThemeManifest(mapperLight)).toEqual(mapperLight);
    expect(() => parseMapThemeManifest({ ...mapperLight, schemaVersion: 2 })).toThrow();
  });

  it("exposes a package-neutral interface for the theme SDK", () => {
    expect(mapThemeSdk.version).toBe(MAP_THEME_SDK_VERSION);
    expect(mapThemeSdk.isManifest(mapperLight)).toBe(true);
    expect(mapThemeSdk.createManifest(mapperLight)).toEqual(mapperLight);
    expect(mapThemeSdk.parseManifest(mapperLight)).toEqual(mapperLight);

    const externallyValidated = { id: "external-theme" } as MapTheme;
    const externalSdk: MapThemeSdk = {
      ...mapThemeSdk,
      isManifest: (input: unknown): input is MapTheme => input === externallyValidated,
    };
    expect(mapThemeFromRecord({ id: "external-theme", manifest: externallyValidated }, externalSdk)).toBe(externallyValidated);
  });

  it("maps the canvas, topography and infrastructure to renderer-only tokens", () => {
    const lightStyle = mapThemeStyle(mapperLight) as Record<string, string>;
    const darkStyle = mapThemeStyle(BUILT_IN_MAP_THEMES[1]) as Record<string, string>;
    const interstateStyle = mapThemeStyle(BUILT_IN_MAP_THEMES[2]) as Record<string, string>;
    const legacyStyle = mapThemeStyle({ ...mapperLight, topography: undefined }) as Record<string, string>;
    const navigatorLight = findBuiltInMapTheme("navigator-light")!;
    const navigatorDark = findBuiltInMapTheme("navigator-dark")!;
    const navigatorStyle = mapThemeStyle(navigatorLight) as Record<string, string>;
    const continentalLight = findBuiltInMapTheme("continental-50-light")!;
    const heritageLight = findBuiltInMapTheme("heritage-light")!;
    const continentalStyle = mapThemeStyle(continentalLight) as Record<string, string>;
    const heritageStyle = mapThemeStyle(heritageLight) as Record<string, string>;
    expect(Object.keys(lightStyle).every((property) => property.startsWith("--map-"))).toBe(true);
    expect(interstateStyle["--map-canvas"]).toBe(BUILT_IN_MAP_THEMES[2].canvas.canvas);
    expect(interstateStyle["--map-canvas"]).not.toBe(mapperLight.canvas.canvas);
    expect(darkStyle["--map-canvas"]).toBe(BUILT_IN_MAP_THEMES[1].canvas.canvas);
    expect(lightStyle["--map-forest"]).toBe(mapperLight.topography?.forest);
    expect(legacyStyle["--map-forest"]).toBe(mapperLight.topography?.forest);
    expect(lightStyle["--map-road-surface"]).toBe(mapperLight.roads.surface);
    expect(lightStyle["--map-road-motorway-surface"]).toBe(mapperLight.roads.surface);
    expect(lightStyle["--map-road-motorway-lane-marking"]).toBe(mapperLight.roads.laneMarking);
    expect(lightStyle["--map-road-motorway-center-line"]).toBe(mapperLight.roads.centerLine);
    expect(lightStyle["--map-road-motorway-direction-arrow"]).toBe(mapperLight.roads.directionArrow);
    expect(lightStyle["--map-road-motorway-outline"]).toBe(mapperLight.roads.outline);
    expect(lightStyle["--map-road-outline-width"]).toBe("0px");
    expect(lightStyle["--map-road-urban-surface-filter"]).toBe("none");
    expect(lightStyle["--map-road-urban-surface-paint"]).toBe("var(--map-road-surface)");
    expect(lightStyle["--map-road-gravel-highlight"]).toBe(mapperLight.roads.outline);
    expect(lightStyle["--map-road-lane-marking-opacity"]).toBe("1");
    expect(lightStyle["--map-road-center-dash"]).toBe(mapperLight.roads.centerDash);
    expect(navigatorLight.roads.motorwaySurface).toBe("#f6c453");
    expect(navigatorDark.roads.motorwaySurface).toBe("#d8aa3f");
    expect(navigatorStyle["--map-road-motorway-lane-marking"]).toBe("#75570b");
    expect(navigatorStyle["--map-road-motorway-outline"]).toBe("#b88916");
    expect(navigatorStyle["--map-road-outline-width"]).toBe("0px");
    expect(navigatorStyle["--map-road-lane-marking-opacity"]).toBe("0");
    expect(navigatorStyle["--map-road-center-line-opacity"]).toBe("0");
    expect(navigatorStyle["--map-road-median-opacity"]).toBe("0");
    expect(navigatorStyle["--map-road-barrier-opacity"]).toBe("0");
    expect(navigatorStyle["--map-road-crosswalk-opacity"]).toBe("0");
    expect(navigatorStyle["--map-road-divided-arrow-opacity"]).toBe("1");
    expect(navigatorLight.roads.medianGrass).toBe("#00000000");
    expect(navigatorLight.roads.medianPlanted).toBe("#00000000");
    expect(navigatorLight.roads.medianGrass).toBe(navigatorLight.roads.medianPaved);
    expect(navigatorDark.roads.medianGrass).toBe(navigatorDark.roads.medianPaved);
    expect(continentalLight.canvas).toEqual(mapperLight.canvas);
    expect(continentalLight.topography).toEqual(mapperLight.topography);
    expect(continentalLight.roads.urbanSurfaceEffect).toBe("ASPHALT");
    expect(continentalLight.roads.ruralSurfaceEffect).toBe("ASPHALT");
    expect(continentalStyle["--map-road-urban-surface-filter"]).toBe("none");
    expect(continentalStyle["--map-road-urban-surface-paint"]).toBe("url(#mapper-road-asphalt-road)");
    expect(continentalStyle["--map-road-sidewalk-surface-paint"]).toBe("var(--map-road-sidewalk)");
    expect(continentalStyle["--map-road-cycle-surface-paint"]).toBe("url(#mapper-road-asphalt-cycle)");
    expect(continentalStyle["--map-road-cycle-surface-filter"]).toBe("none");
    expect(heritageLight.canvas).toEqual(mapperLight.canvas);
    expect(heritageLight.topography).toEqual(mapperLight.topography);
    expect(heritageLight.roads.urbanSurfaceEffect).toBe("PAVED");
    expect(heritageLight.roads.ruralSurfaceEffect).toBe("GRAVEL");
    expect(heritageStyle["--map-road-urban-surface-paint"]).toBe("var(--map-road-surface)");
    expect(heritageStyle["--map-road-urban-paving-opacity"]).toBe("1");
    expect(heritageStyle["--map-road-rural-surface-paint"]).toBe("url(#mapper-road-gravel-road)");
    expect(heritageStyle["--map-road-rural-paving-opacity"]).toBe("0");
    expect(heritageStyle["--map-road-sidewalk-surface-paint"]).toBe("var(--map-road-sidewalk)");
    expect(heritageStyle["--map-road-sidewalk-paving-opacity"]).toBe("0");
    expect(heritageStyle["--map-road-cycle-surface-paint"]).toBe("url(#mapper-road-gravel-cycle)");
    expect(heritageLight.roads.laneMarking).toMatch(/4d$/);
  });

  it("accepts only records whose id matches their valid manifest", () => {
    expect(mapThemeFromRecord({ id: mapperLight.id, manifest: mapperLight })).toEqual(mapperLight);
    expect(mapThemeFromRecord({ id: "other", manifest: mapperLight })).toBeNull();
    expect(mapThemeFromRecord({ id: "invalid", manifest: {} })).toBeNull();
  });
});
