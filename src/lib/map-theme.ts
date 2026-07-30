export const mapThemes = ["LIGHT", "DARK"] as const;

export type MapTheme = (typeof mapThemes)[number];

export function isMapTheme(value: unknown): value is MapTheme {
  return mapThemes.includes(value as MapTheme);
}
