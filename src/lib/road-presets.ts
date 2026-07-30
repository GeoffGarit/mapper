export const ROAD_PRESET_CATEGORIES = ["PEDESTRIAN", "URBAN", "RURAL"] as const;
export type RoadPresetCategory = (typeof ROAD_PRESET_CATEGORIES)[number];
export const ROAD_MEDIAN_TYPES = ["NONE", "GRASS", "PLANTED", "PAVED"] as const;
export type RoadMedianType = (typeof ROAD_MEDIAN_TYPES)[number];

export type RoadPresetData = {
  id: string;
  name: string;
  category: RoadPresetCategory;
  lanesForward: number;
  lanesBackward: number;
  divided: boolean;
  medianWidth: number;
  medianType: RoadMedianType;
  sidewalkLeft: boolean;
  sidewalkRight: boolean;
  cycleTrackLeft: boolean;
  cycleTrackRight: boolean;
  motorway: boolean;
  defaultSpeed: number;
  isCustom: boolean;
};

export type RoadPresetInput = Omit<RoadPresetData, "id" | "isCustom">;

type BuiltInRoadPreset = Omit<RoadPresetData, "isCustom" | "medianType" | "medianWidth" | "motorway" | "sidewalkLeft" | "sidewalkRight" | "cycleTrackLeft" | "cycleTrackRight"> &
  Partial<Pick<RoadPresetData, "medianType" | "medianWidth" | "motorway">> & { sidewalks: boolean; cycleTracks: boolean };

const preset = (data: BuiltInRoadPreset): RoadPresetData => ({
  ...data,
  isCustom: false,
  medianType: data.medianType ?? "NONE",
  medianWidth: data.medianWidth ?? 0,
  motorway: data.motorway ?? false,
  sidewalkLeft: data.sidewalks,
  sidewalkRight: data.sidewalks,
  cycleTrackLeft: data.cycleTracks,
  cycleTrackRight: data.cycleTracks,
});

export const BUILT_IN_ROAD_PRESETS: RoadPresetData[] = [
  preset({ id: "pedestrian-path", name: "Voie piétonne fine", category: "PEDESTRIAN", lanesForward: 1, lanesBackward: 0, divided: false, sidewalks: false, cycleTracks: false, defaultSpeed: 6 }),
  preset({ id: "shared-walk-cycle", name: "Voie piétonne et cycliste", category: "PEDESTRIAN", lanesForward: 1, lanesBackward: 0, divided: false, sidewalks: false, cycleTracks: true, defaultSpeed: 20 }),
  preset({ id: "greenway", name: "Voie verte", category: "PEDESTRIAN", lanesForward: 1, lanesBackward: 1, divided: false, sidewalks: false, cycleTracks: true, defaultSpeed: 20 }),
  preset({ id: "urban-promenade", name: "Promenade piétonne", category: "PEDESTRIAN", lanesForward: 2, lanesBackward: 0, divided: false, sidewalks: true, cycleTracks: false, defaultSpeed: 6 }),
  preset({ id: "urban-one-way-1", name: "1 voie · sens unique", category: "URBAN", lanesForward: 1, lanesBackward: 0, divided: false, sidewalks: true, cycleTracks: false, defaultSpeed: 30 }),
  preset({ id: "urban-one-way-2", name: "2 voies · sens unique", category: "URBAN", lanesForward: 2, lanesBackward: 0, divided: false, sidewalks: true, cycleTracks: false, defaultSpeed: 50 }),
  preset({ id: "urban-two-way-2", name: "2 × 1 voie · double sens", category: "URBAN", lanesForward: 1, lanesBackward: 1, divided: false, sidewalks: true, cycleTracks: false, defaultSpeed: 50 }),
  preset({ id: "urban-two-way-4", name: "2 × 2 voies · chaussée unique", category: "URBAN", lanesForward: 2, lanesBackward: 2, divided: false, sidewalks: true, cycleTracks: false, defaultSpeed: 50 }),
  preset({ id: "urban-divided-4", name: "2 × 2 voies · chaussées séparées", category: "URBAN", lanesForward: 2, lanesBackward: 2, divided: true, medianWidth: 3, medianType: "PLANTED", sidewalks: true, cycleTracks: false, defaultSpeed: 50 }),
  preset({ id: "meeting-zone", name: "Zone de rencontre", category: "URBAN", lanesForward: 1, lanesBackward: 1, divided: false, sidewalks: true, cycleTracks: true, defaultSpeed: 20 }),
  preset({ id: "rural-one-way-1", name: "1 voie · sens unique", category: "RURAL", lanesForward: 1, lanesBackward: 0, divided: false, sidewalks: false, cycleTracks: false, defaultSpeed: 80 }),
  preset({ id: "rural-one-way-2", name: "2 voies · sens unique", category: "RURAL", lanesForward: 2, lanesBackward: 0, divided: false, sidewalks: false, cycleTracks: false, defaultSpeed: 80 }),
  preset({ id: "rural-two-way-2", name: "2 × 1 voie · double sens", category: "RURAL", lanesForward: 1, lanesBackward: 1, divided: false, sidewalks: false, cycleTracks: false, defaultSpeed: 80 }),
  preset({ id: "rural-two-way-4", name: "2 × 2 voies · chaussée unique", category: "RURAL", lanesForward: 2, lanesBackward: 2, divided: false, sidewalks: false, cycleTracks: false, defaultSpeed: 90 }),
  preset({ id: "rural-divided-4", name: "2 × 2 voies · chaussées séparées", category: "RURAL", lanesForward: 2, lanesBackward: 2, divided: true, medianWidth: 4, sidewalks: false, cycleTracks: false, defaultSpeed: 110 }),
  preset({ id: "rural-divided-6", name: "2 × 3 voies · chaussées séparées", category: "RURAL", lanesForward: 3, lanesBackward: 3, divided: true, medianWidth: 5, sidewalks: false, cycleTracks: false, defaultSpeed: 110 }),
  preset({ id: "motorway-4", name: "Autoroute · 2 × 2 voies", category: "RURAL", lanesForward: 2, lanesBackward: 2, divided: true, medianWidth: 5, sidewalks: false, cycleTracks: false, motorway: true, defaultSpeed: 130 }),
  preset({ id: "motorway-6", name: "Autoroute · 2 × 3 voies", category: "RURAL", lanesForward: 3, lanesBackward: 3, divided: true, medianWidth: 6, sidewalks: false, cycleTracks: false, motorway: true, defaultSpeed: 130 }),
];

export const ROAD_CATEGORY_LABELS: Record<RoadPresetCategory | "CUSTOM", string> = {
  PEDESTRIAN: "Voies piétonnes",
  URBAN: "Voies urbaines",
  RURAL: "Voies hors agglomération",
  CUSTOM: "Presets customs",
};

export const ROAD_MEDIAN_LABELS: Record<RoadMedianType, string> = {
  NONE: "Espace vide",
  GRASS: "Bande engazonnée",
  PLANTED: "Terre-plein planté",
  PAVED: "Séparateur minéral",
};

export function roadPresetWidthMeters(preset: RoadPresetData): number {
  const laneWidth = { PEDESTRIAN: 1.5, URBAN: 3, RURAL: 3.5 }[preset.category];
  const laneCount = preset.lanesForward + preset.lanesBackward;
  const sidewalkWidth = (Number(preset.sidewalkLeft) + Number(preset.sidewalkRight)) * 1.8;
  const cycleTrackCount = Number(preset.cycleTrackLeft) + Number(preset.cycleTrackRight);
  const cycleTrackWidth = cycleTrackCount * 1.5;
  const ruralCycleSetback = preset.category === "RURAL" ? cycleTrackCount : 0;
  const activeDirections = Number(preset.lanesForward > 0) + Number(preset.lanesBackward > 0);
  const medianWidth = preset.divided && activeDirections === 2 ? preset.medianWidth : 0;
  const emergencyLaneWidth = preset.motorway ? activeDirections * 2.5 : 0;
  const safetyBarrierClearance = preset.motorway ? 1.5 : 0;
  const width = laneCount * laneWidth + sidewalkWidth + cycleTrackWidth + ruralCycleSetback + medianWidth + emergencyLaneWidth + safetyBarrierClearance;
  return Math.round(width * 10) / 10;
}

export function asRoundaboutPreset(preset: RoadPresetData): RoadPresetData {
  const outerSidewalk = preset.sidewalkLeft || preset.sidewalkRight;
  return {
    ...preset,
    id: `${preset.id}-roundabout`,
    name: `Rond-point · ${preset.name}`,
    lanesForward: Math.max(1, preset.lanesForward, preset.lanesBackward),
    lanesBackward: 0,
    divided: false,
    medianWidth: 0,
    medianType: "NONE",
    sidewalkLeft: outerSidewalk,
    sidewalkRight: false,
  };
}

export function defaultRoundaboutInnerRadius(preset: RoadPresetData): number {
  const roundabout = asRoundaboutPreset(preset);
  const categoryMinimum = preset.category === "PEDESTRIAN" ? 4 : preset.category === "RURAL" ? 15 : 8;
  const motorwayMinimum = preset.motorway ? 25 : categoryMinimum;
  return Math.round(Math.max(motorwayMinimum, roadPresetWidthMeters(roundabout) * 1.25) * 2) / 2;
}

export function roadSnapOffsets(preset: RoadPresetData): number[] {
  if (preset.category === "PEDESTRIAN") return [0];
  const width = roadPresetWidthMeters(preset);
  const laneWidth = { URBAN: 3, RURAL: 3.5 }[preset.category];
  const leftAccessories = Number(preset.sidewalkLeft) * 1.8
    + Number(preset.cycleTrackLeft) * 1.5
    + Number(preset.category === "RURAL" && preset.cycleTrackLeft)
    + Number(preset.motorway) * 0.75;
  const backwardEmergency = preset.motorway && preset.lanesBackward > 0 ? 2.5 : 0;
  const median = preset.divided && preset.lanesBackward > 0 && preset.lanesForward > 0 ? preset.medianWidth : 0;
  const backwardStart = -width / 2 + leftAccessories + backwardEmergency;
  const forwardStart = backwardStart + preset.lanesBackward * laneWidth + median;
  const crossSectionOffsets = [
    0,
    ...Array.from({ length: preset.lanesBackward }, (_, index) => backwardStart + (index + 0.5) * laneWidth),
    ...Array.from({ length: preset.lanesForward }, (_, index) => forwardStart + (index + 0.5) * laneWidth),
  ];
  return [...new Set(crossSectionOffsets.map((offset) => Math.round(-offset * 1000) / 1000))];
}
