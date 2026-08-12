import {
  createMapThemeManifest,
  isMapThemeManifest,
  MAP_THEME_SDK_VERSION,
  parseMapThemeManifest,
  type MapThemeManifest,
} from "@mapper/map-theme-sdk";

export type MapTheme = MapThemeManifest;

/**
 * Package-neutral contract used by the renderer to consume a map theme SDK.
 * Validation libraries such as Zod deliberately stay behind this boundary.
 */
export interface MapThemeSdk {
  readonly version: MapTheme["schemaVersion"];
  createManifest: (manifest: MapTheme) => MapTheme;
  isManifest: (input: unknown) => input is MapTheme;
  parseManifest: (input: unknown) => MapTheme;
}

/** Adapter for the official @mapper/map-theme-sdk implementation. */
export const mapThemeSdk: MapThemeSdk = {
  version: MAP_THEME_SDK_VERSION,
  createManifest: createMapThemeManifest,
  isManifest: isMapThemeManifest,
  parseManifest: parseMapThemeManifest,
};
