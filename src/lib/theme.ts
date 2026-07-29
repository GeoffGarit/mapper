export const themePreferences = ["SYSTEM", "LIGHT", "DARK"] as const;

export type ThemePreference = (typeof themePreferences)[number];
export type ResolvedTheme = "light" | "dark";

export function isThemePreference(value: unknown): value is ThemePreference {
  return themePreferences.includes(value as ThemePreference);
}

export function resolveTheme(
  preference: ThemePreference,
  prefersDark: boolean,
): ResolvedTheme {
  if (preference === "SYSTEM") {
    return prefersDark ? "dark" : "light";
  }

  return preference.toLowerCase() as ResolvedTheme;
}
