import { RoadSegmentGraphic, RoadThemeDefs } from "@/components/road-segment-layer";
import { mapThemeStyle, type MapTheme } from "@/lib/map-theme";
import type { RoadPresetData } from "@/lib/road-presets";

const previewPreset: RoadPresetData = {
  id: "theme-preview-road",
  name: "Axe de démonstration",
  category: "URBAN",
  lanesForward: 2,
  lanesBackward: 2,
  divided: false,
  medianWidth: 0,
  medianType: "NONE",
  sidewalkLeft: true,
  sidewalkRight: true,
  cycleTrackLeft: true,
  cycleTrackRight: false,
  motorway: false,
  defaultSpeed: 50,
  isCustom: false,
};

const previewMotorwayPreset: RoadPresetData = {
  ...previewPreset,
  id: "theme-preview-motorway",
  name: "Autoroute de démonstration",
  category: "RURAL",
  divided: true,
  medianWidth: 4,
  sidewalkLeft: false,
  sidewalkRight: false,
  cycleTrackLeft: false,
  motorway: true,
  defaultSpeed: 130,
};

export function MapThemePreview({
  className = "",
  theme,
}: {
  className?: string;
  theme: MapTheme;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border ${className}`}
      data-map-theme={theme.id}
      data-map-theme-mode={theme.mode}
      style={{
        ...mapThemeStyle(theme),
        backgroundColor: "var(--canvas)",
        backgroundImage: "linear-gradient(var(--grid-color) 1px, transparent 1px), linear-gradient(90deg, var(--grid-color) 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      }}
    >
      <svg aria-label={`Aperçu du thème ${theme.name}`} className="size-full" viewBox="0 0 200 100">
        <defs><RoadThemeDefs /></defs>
        <path d="M0 10C35 2 47 29 72 23S109 1 132 9L125 45C93 39 76 52 48 43S12 48 0 39Z" fill="var(--map-forest, #166534)" stroke="var(--map-forest-outline, #052e16)" strokeWidth="1.5" />
        <path d="M145 0C134 22 141 34 126 51S118 83 129 100H200V0Z" fill="var(--map-water, #7dd3fc)" stroke="var(--map-water-outline, #0284c7)" strokeWidth="1.5" />
        <path d="M0 79C28 62 48 66 69 100H0Z" fill="var(--map-relief, #a16207)" stroke="var(--map-relief-outline, #78350f)" strokeWidth="1.5" />
        <RoadSegmentGraphic
          road={{
            id: `preview-${theme.id}`,
            name: "Aperçu",
            description: "",
            preset: previewPreset,
            speed: 50,
            method: "CURVE",
            points: [{ x: 15, y: 72 }, { x: 75, y: 35 }, { x: 130, y: 42 }, { x: 190, y: 20 }],
          }}
        />
        <RoadSegmentGraphic
          road={{
            id: `preview-motorway-${theme.id}`,
            name: "Autoroute",
            description: "",
            preset: previewMotorwayPreset,
            speed: 130,
            method: "CURVE",
            points: [{ x: 8, y: 18 }, { x: 64, y: 60 }, { x: 122, y: 70 }, { x: 194, y: 88 }],
          }}
        />
      </svg>
    </div>
  );
}
