import { getDatabase } from "@/lib/database";
import {
  BUILT_IN_MAP_THEMES,
  findBuiltInMapTheme,
  mapThemeFromRecord,
  type MapTheme,
} from "@mapper/map-renderer";

export type ManagedMapTheme = MapTheme & {
  builtIn: boolean;
  createdAt?: Date;
};

export async function listMapThemes(): Promise<ManagedMapTheme[]> {
  const customRecords = await getDatabase().mapThemeDefinition.findMany({
    where: { builtIn: false },
    orderBy: { createdAt: "asc" },
    select: { id: true, manifest: true, createdAt: true },
  });
  const customThemes = customRecords.flatMap((record) => {
    const theme = mapThemeFromRecord(record);
    return theme ? [{ ...theme, builtIn: false, createdAt: record.createdAt }] : [];
  });
  return [
    ...BUILT_IN_MAP_THEMES.map((theme) => ({ ...theme, builtIn: true })),
    ...customThemes,
  ];
}

export async function findMapTheme(id: string): Promise<MapTheme | null> {
  const builtIn = findBuiltInMapTheme(id);
  if (builtIn) {
    return builtIn;
  }
  const record = await getDatabase().mapThemeDefinition.findUnique({
    where: { id },
    select: { id: true, manifest: true },
  });
  return record ? mapThemeFromRecord(record) : null;
}
