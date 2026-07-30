import { getDatabase } from "@/lib/database";
import type { RoadPresetData } from "@/lib/road-presets";

const defaultRoadPresetSelect = {
  id: true,
  name: true,
  category: true,
  lanesForward: true,
  lanesBackward: true,
  divided: true,
  medianWidth: true,
  medianType: true,
  sidewalkLeft: true,
  sidewalkRight: true,
  cycleTrackLeft: true,
  cycleTrackRight: true,
  motorway: true,
  defaultSpeed: true,
} as const;

export function asDefaultRoadPreset(preset: Omit<RoadPresetData, "isCustom">): RoadPresetData {
  return {
    id: preset.id,
    name: preset.name,
    category: preset.category,
    lanesForward: preset.lanesForward,
    lanesBackward: preset.lanesBackward,
    divided: preset.divided,
    medianWidth: preset.medianWidth,
    medianType: preset.medianType,
    sidewalkLeft: preset.sidewalkLeft,
    sidewalkRight: preset.sidewalkRight,
    cycleTrackLeft: preset.cycleTrackLeft,
    cycleTrackRight: preset.cycleTrackRight,
    motorway: preset.motorway,
    defaultSpeed: preset.defaultSpeed,
    isCustom: false,
  };
}

export async function listDefaultRoadPresets(): Promise<RoadPresetData[]> {
  const selections = await getDatabase().defaultRoadPreset.findMany({
    orderBy: { createdAt: "asc" },
    select: { preset: { select: defaultRoadPresetSelect } },
  });
  return selections.map(({ preset }) => asDefaultRoadPreset(preset));
}
