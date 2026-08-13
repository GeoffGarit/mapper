import { memo } from "react";

import { createPedestrianRoutingPaths } from "@mapper/road-routing";

import { distanceBetween, type Point } from "@/lib/map-viewport";
import { nearestRoadSnap, roadPolylineLength } from "@/lib/road-network";
import type { RoadIntersection } from "@/lib/road-network";
import { roadPresetWidthMeters, type RoadPresetData } from "@/lib/road-presets";
import type { RoadAxisDirection, RoadSegmentData } from "@/map-renderer/contracts";

export type { RoadAxisDirection, RoadDrawingMethod, RoadSegmentData } from "@/map-renderer/contracts";

const MOTORWAY_SURFACE = "var(--map-road-motorway-surface, var(--map-road-surface, #374151))";
const URBAN_ROAD_SURFACE = "var(--map-road-urban-surface-paint, var(--map-road-surface, #374151))";
const RURAL_ROAD_SURFACE = "var(--map-road-rural-surface-paint, var(--map-road-surface, #374151))";
const PEDESTRIAN_SURFACE = "var(--map-road-pedestrian-surface-paint, var(--map-road-pedestrian, #EDE8D0))";
const SIDEWALK_SURFACE = "var(--map-road-sidewalk-surface-paint, var(--map-road-sidewalk, #EDE8D0))";
const CYCLE_SURFACE = "var(--map-road-cycle-surface-paint, var(--map-road-cycle, #10ac84))";
const LANE_MARKING = "var(--map-road-lane-marking, #f8fafc)";
const MOTORWAY_LANE_MARKING = "var(--map-road-motorway-lane-marking, var(--map-road-lane-marking, #f8fafc))";
const CENTER_LINE = "var(--map-road-center-line, #f8fafc)";
const MOTORWAY_CENTER_LINE = "var(--map-road-motorway-center-line, var(--map-road-center-line, #f8fafc))";
const DIRECTION_ARROW = "var(--map-road-direction-arrow, #f8fafc)";
const MOTORWAY_DIRECTION_ARROW = "var(--map-road-motorway-direction-arrow, var(--map-road-direction-arrow, #f8fafc))";
const ROAD_OUTLINE = "var(--map-road-outline, #94a3b8)";
const MOTORWAY_OUTLINE = "var(--map-road-motorway-outline, var(--map-road-outline, #94a3b8))";
const ROAD_OUTLINE_WIDTH = "var(--map-road-outline-width, 0px)";
const URBAN_ROAD_SURFACE_FILTER = "var(--map-road-urban-surface-filter, none)";
const RURAL_ROAD_SURFACE_FILTER = "var(--map-road-rural-surface-filter, none)";
const PEDESTRIAN_SURFACE_FILTER = "var(--map-road-pedestrian-surface-filter, none)";
const SIDEWALK_SURFACE_FILTER = "var(--map-road-sidewalk-surface-filter, none)";
const CYCLE_SURFACE_FILTER = "var(--map-road-cycle-surface-filter, none)";
const LANE_MARKING_OPACITY = "var(--map-road-lane-marking-opacity, 1)";
const CENTER_LINE_OPACITY = "var(--map-road-center-line-opacity, 1)";
const MEDIAN_OPACITY = "var(--map-road-median-opacity, 1)";
const BARRIER_OPACITY = "var(--map-road-barrier-opacity, 1)";
const CROSSWALK_OPACITY = "var(--map-road-crosswalk-opacity, 1)";
const DIVIDED_ARROW_OPACITY = "var(--map-road-divided-arrow-opacity, 1)";
const URBAN_PAVING_OPACITY = "var(--map-road-urban-paving-opacity, 0)";
const RURAL_PAVING_OPACITY = "var(--map-road-rural-paving-opacity, 0)";
const PEDESTRIAN_PAVING_OPACITY = "var(--map-road-pedestrian-paving-opacity, 0)";
const SIDEWALK_PAVING_OPACITY = "var(--map-road-sidewalk-paving-opacity, 0)";
const CYCLE_PAVING_OPACITY = "var(--map-road-cycle-paving-opacity, 0)";
const PAVING_ROW_STEP = 0.8;
const PAVING_STONE_WIDTH = 1.2;
const LANE_WIDTHS = { PEDESTRIAN: 1.5, URBAN: 3, RURAL: 3.5 } as const;
const SVG_COORDINATE_PRECISION = 1_000_000;

const svgNumber = (value: number) => {
  const rounded = Math.round(value * SVG_COORDINATE_PRECISION) / SVG_COORDINATE_PRECISION;
  return String(Object.is(rounded, -0) ? 0 : rounded);
};

function GravelPattern({ base, id }: { base: string; id: string }) {
  return <pattern data-road-surface-pattern="gravel" height="3.132" id={id} patternUnits="userSpaceOnUse" width="3.712">
    <rect fill={base} height="3.132" width="3.712" />
    <g transform="scale(.58)">
      <g fill="var(--map-road-paving-joint, #1f2937)" opacity=".62">
        <ellipse cx=".55" cy=".62" rx=".26" ry=".15" transform="rotate(18 .55 .62)" />
        <path d="m1.72.24.31.06.12.23-.24.2-.3-.12Z" />
        <ellipse cx="3.18" cy=".88" rx=".2" ry=".31" transform="rotate(58 3.18 .88)" />
        <path d="m5.28.38.38-.09.19.27-.14.29-.42.03-.17-.25Z" />
        <path d="m1.03 1.88.38-.12.27.24-.11.35-.45.09-.24-.25Z" />
        <ellipse cx="2.68" cy="2.03" rx=".32" ry=".17" transform="rotate(-24 2.68 2.03)" />
        <path d="m4.24 2.08.28-.18.34.16.03.31-.33.2-.35-.13Z" />
        <ellipse cx="5.88" cy="2.48" rx=".23" ry=".34" transform="rotate(34 5.88 2.48)" />
        <path d="m.22 3.56.33-.13.31.19-.04.32-.4.15-.29-.21Z" />
        <ellipse cx="1.94" cy="4.28" rx=".35" ry=".19" transform="rotate(12 1.94 4.28)" />
        <path d="m3.46 3.43.4-.08.18.31-.22.29-.39-.06-.13-.27Z" />
        <ellipse cx="5.42" cy="4.55" rx=".3" ry=".18" transform="rotate(-31 5.42 4.55)" />
      </g>
      <g fill="var(--map-road-gravel-highlight, #cbd5e1)" opacity=".52">
        <path d="m1.22 1.02.21-.05.12.17-.12.19-.24-.03-.08-.16Z" />
        <ellipse cx="2.13" cy="3.03" rx=".16" ry=".1" transform="rotate(-20 2.13 3.03)" />
        <path d="m4.92 1.32.2-.09.18.12-.03.21-.24.1-.18-.14Z" />
        <ellipse cx=".76" cy="4.88" rx=".12" ry=".19" transform="rotate(42 .76 4.88)" />
        <path d="m3.13 4.66.24-.04.12.2-.16.18-.23-.07-.07-.16Z" />
        <ellipse cx="5.13" cy="3.28" rx=".18" ry=".11" transform="rotate(27 5.13 3.28)" />
      </g>
    </g>
  </pattern>;
}

export function RoadThemeDefs() {
  return <>
    <pattern height="2.4" id="mapper-road-asphalt-road" patternUnits="userSpaceOnUse" width="2.8">
      <rect fill="var(--map-road-surface, #374151)" height="2.4" width="2.8" />
      <path d="M.35 .45h.14M1.7 .25h.1M2.3 1.2h.16M.8 1.75h.12M1.65 2.05h.15" opacity=".28" stroke="var(--map-road-paving-joint, #1f2937)" strokeLinecap="round" strokeWidth=".15" />
    </pattern>
    <pattern height="2.4" id="mapper-road-asphalt-pedestrian" patternUnits="userSpaceOnUse" width="2.8">
      <rect fill="var(--map-road-pedestrian, #EDE8D0)" height="2.4" width="2.8" />
      <path d="M.35 .45h.14M1.7 .25h.1M2.3 1.2h.16M.8 1.75h.12M1.65 2.05h.15" opacity=".22" stroke="var(--map-road-paving-joint, #64748b)" strokeLinecap="round" strokeWidth=".15" />
    </pattern>
    <pattern height="2.4" id="mapper-road-asphalt-sidewalk" patternUnits="userSpaceOnUse" width="2.8">
      <rect fill="var(--map-road-sidewalk, #EDE8D0)" height="2.4" width="2.8" />
      <path d="M.35 .45h.14M1.7 .25h.1M2.3 1.2h.16M.8 1.75h.12M1.65 2.05h.15" opacity=".2" stroke="var(--map-road-paving-joint, #64748b)" strokeLinecap="round" strokeWidth=".15" />
    </pattern>
    <pattern height="2.4" id="mapper-road-asphalt-cycle" patternUnits="userSpaceOnUse" width="2.8">
      <rect fill="var(--map-road-cycle, #10ac84)" height="2.4" width="2.8" />
      <path d="M.35 .45h.14M1.7 .25h.1M2.3 1.2h.16M.8 1.75h.12M1.65 2.05h.15" opacity=".24" stroke="var(--map-road-paving-joint, #14532d)" strokeLinecap="round" strokeWidth=".15" />
    </pattern>
    <GravelPattern base="var(--map-road-surface, #374151)" id="mapper-road-gravel-road" />
    <GravelPattern base="var(--map-road-pedestrian, #EDE8D0)" id="mapper-road-gravel-pedestrian" />
    <GravelPattern base="var(--map-road-sidewalk, #EDE8D0)" id="mapper-road-gravel-sidewalk" />
    <GravelPattern base="var(--map-road-cycle, #10ac84)" id="mapper-road-gravel-cycle" />
    <pattern height="1.6" id="mapper-road-paved-road" patternUnits="userSpaceOnUse" width="2.4">
      <rect fill="var(--map-road-surface, #374151)" height="1.6" width="2.4" />
      <path d="M0 .05H2.4M0 .8H2.4M0 1.55H2.4M1.2 0V.8M.6 .8V1.6M1.8 .8V1.6" fill="none" opacity=".66" stroke="var(--map-road-paving-joint, #1f2937)" strokeWidth=".1" />
    </pattern>
    <pattern height="1.6" id="mapper-road-paved-pedestrian" patternUnits="userSpaceOnUse" width="2.4">
      <rect fill="var(--map-road-pedestrian, #EDE8D0)" height="1.6" width="2.4" />
      <path d="M0 .05H2.4M0 .8H2.4M0 1.55H2.4M1.2 0V.8M.6 .8V1.6M1.8 .8V1.6" fill="none" opacity=".5" stroke="var(--map-road-paving-joint, #64748b)" strokeWidth=".1" />
    </pattern>
    <pattern height="1.6" id="mapper-road-paved-sidewalk" patternUnits="userSpaceOnUse" width="2.4">
      <rect fill="var(--map-road-sidewalk, #EDE8D0)" height="1.6" width="2.4" />
      <path d="M0 .05H2.4M0 .8H2.4M0 1.55H2.4M1.2 0V.8M.6 .8V1.6M1.8 .8V1.6" fill="none" opacity=".46" stroke="var(--map-road-paving-joint, #64748b)" strokeWidth=".1" />
    </pattern>
    <pattern height="1.6" id="mapper-road-paved-cycle" patternUnits="userSpaceOnUse" width="2.4">
      <rect fill="var(--map-road-cycle, #10ac84)" height="1.6" width="2.4" />
      <path d="M0 .05H2.4M0 .8H2.4M0 1.55H2.4M1.2 0V.8M.6 .8V1.6M1.8 .8V1.6" fill="none" opacity=".46" stroke="var(--map-road-paving-joint, #14532d)" strokeWidth=".1" />
    </pattern>
  </>;
}

const roadSurfaceForPreset = (preset: RoadPresetData) => preset.category === "PEDESTRIAN"
  ? PEDESTRIAN_SURFACE
  : preset.motorway
    ? MOTORWAY_SURFACE
    : preset.category === "RURAL"
      ? RURAL_ROAD_SURFACE
      : URBAN_ROAD_SURFACE;

const roadSurfaceFilterForPreset = (preset: RoadPresetData) => preset.category === "PEDESTRIAN"
  ? PEDESTRIAN_SURFACE_FILTER
  : preset.category === "RURAL"
    ? RURAL_ROAD_SURFACE_FILTER
    : URBAN_ROAD_SURFACE_FILTER;

const nonMotorwayPresets = (presets: RoadPresetData[]) => {
  const regular = presets.filter((preset) => !preset.motorway);
  return regular.length ? regular : presets;
};

const roadSurfaceForPresets = (...presets: RoadPresetData[]) => {
  const surfacePresets = nonMotorwayPresets(presets);
  if (surfacePresets.every((preset) => preset.motorway)) return MOTORWAY_SURFACE;
  if (surfacePresets.some((preset) => preset.category === "RURAL")) return RURAL_ROAD_SURFACE;
  return URBAN_ROAD_SURFACE;
};

const roadPavingOpacityForPreset = (preset: RoadPresetData) => preset.motorway
  ? "0"
  : preset.category === "PEDESTRIAN"
    ? PEDESTRIAN_PAVING_OPACITY
    : preset.category === "RURAL"
      ? RURAL_PAVING_OPACITY
      : URBAN_PAVING_OPACITY;

const roadPavingOpacityForPresets = (...presets: RoadPresetData[]) => {
  const surfacePresets = nonMotorwayPresets(presets);
  if (surfacePresets.every((preset) => preset.motorway)) return "0";
  if (surfacePresets.some((preset) => preset.category === "RURAL")) return RURAL_PAVING_OPACITY;
  if (surfacePresets.some((preset) => preset.category === "PEDESTRIAN")) return PEDESTRIAN_PAVING_OPACITY;
  return URBAN_PAVING_OPACITY;
};

const laneMarkingForPreset = (preset: RoadPresetData) => preset.motorway ? MOTORWAY_LANE_MARKING : LANE_MARKING;
const centerLineForPreset = (preset: RoadPresetData) => preset.motorway ? MOTORWAY_CENTER_LINE : CENTER_LINE;
const directionArrowForPreset = (preset: RoadPresetData) => preset.motorway ? MOTORWAY_DIRECTION_ARROW : DIRECTION_ARROW;
const roadOutlineForPreset = (preset: RoadPresetData) => preset.motorway ? MOTORWAY_OUTLINE : ROAD_OUTLINE;

function StraightBand({ axis, color, filter, length, opacity, start, width }: { axis?: "backward" | "forward"; color: string; filter?: string; length: number; opacity?: number | string; start: number; width: number }) {
  return <rect data-road-axis={axis} fill={color} filter={filter} height={svgNumber(length)} opacity={opacity} width={svgNumber(width)} x={svgNumber(start)} y="0" />;
}

type RoadEndCapVisibility = { start: boolean; end: boolean };

function RoadEndCaps({ color, outline, points, sidewalk, surfaceFilter, visibility, width }: { color: string; outline: string; points: Point[]; sidewalk: boolean; surfaceFilter?: string; visibility: RoadEndCapVisibility; width: number }) {
  const first = points[0];
  const last = points.at(-1)!;
  if (distanceBetween(first, last) < 0.001 || (!visibility.start && !visibility.end)) return null;
  const cap = (point: Point, key: "start" | "end") => <g data-road-end-cap={key} key={key}>
    <circle cx={svgNumber(point.x)} cy={svgNumber(point.y)} fill={color} filter={surfaceFilter} r={svgNumber(width / 2)} stroke={outline} strokeWidth={ROAD_OUTLINE_WIDTH} />
    {sidewalk ? <circle cx={svgNumber(point.x)} cy={svgNumber(point.y)} data-road-end-sidewalk="true" fill="none" r={svgNumber(Math.max(0, width / 2 - 0.9))} stroke={SIDEWALK_SURFACE} strokeWidth="1.8" /> : null}
  </g>;
  return <g data-road-end-treatment="global-semicircle">
    {visibility.start ? cap(first, "start") : null}
    {visibility.end ? cap(last, "end") : null}
  </g>;
}

function DirectionArrows({ color, direction, laneCount, laneStart, laneWidth, length, opacity }: { color: string; direction: "FORWARD" | "BACKWARD"; laneCount: number; laneStart: number; laneWidth: number; length: number; opacity: number | string }) {
  const repeatCount = Math.max(1, Math.floor(length / 45));
  return Array.from({ length: laneCount }, (_, lane) => Array.from({ length: repeatCount }, (__, index) => {
    const x = laneStart + (lane + 0.5) * laneWidth;
    const y = (index + 0.5) * length / repeatCount;
    const sign = direction === "FORWARD" ? 1 : -1;
    return <path d={`M${svgNumber(x)} ${svgNumber(y - 1.6 * sign)}v${svgNumber(3.2 * sign)}m-0.7 ${svgNumber(-sign)} 0.7 ${svgNumber(sign)} 0.7 ${svgNumber(-sign)}`} data-road-feature="direction-arrow" fill="none" key={`${direction}-${lane}-${index}`} opacity={opacity} stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth="0.35" />;
  }));
}

type RoadPavingBand = {
  center: number;
  key: string;
  opacity: string;
  width: number;
};

const pavingBand = (key: string, start: number, width: number, opacity: string): RoadPavingBand | null => width > 0
  ? { center: start + width / 2, key, opacity, width }
  : null;

function roadwayPavingBands({
  backwardStart,
  backwardWidth,
  forwardStart,
  forwardWidth,
  medianWidth,
  opacity,
}: {
  backwardStart: number;
  backwardWidth: number;
  forwardStart: number;
  forwardWidth: number;
  medianWidth: number;
  opacity: string;
}): RoadPavingBand[] {
  const backward = pavingBand("backward-road-paving", backwardStart, backwardWidth, opacity);
  const forward = pavingBand("forward-road-paving", forwardStart, forwardWidth, opacity);
  const bands = [backward, forward].filter((band): band is RoadPavingBand => band !== null);
  if (medianWidth > 0 || bands.length < 2) return bands;
  const start = Math.min(...bands.map((band) => band.center - band.width / 2));
  const end = Math.max(...bands.map((band) => band.center + band.width / 2));
  return [{ center: (start + end) / 2, key: "roadway-paving", opacity, width: end - start }];
}

const positiveModulo = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

type RoadPavingAlignment = {
  phase: number;
  rowParity: number;
};

function roadPavingAlignment(points: Point[]): RoadPavingAlignment {
  const first = points[0];
  const next = points.find((point) => distanceBetween(first, point) > 0.001);
  /* c8 ignore next -- road graphics reject zero-length polylines before paving */
  if (!next) return { phase: 0, rowParity: 0 };
  const length = distanceBetween(first, next);
  const travel = { x: (next.x - first.x) / length, y: (next.y - first.y) / length };
  const canonical = travel.x < -0.000001 || (Math.abs(travel.x) <= 0.000001 && travel.y < 0)
    ? { x: -travel.x, y: -travel.y }
    : travel;
  const direction = travel.x * canonical.x + travel.y * canonical.y >= 0 ? 1 : -1;
  const anchor = first.x * canonical.x + first.y * canonical.y;
  const phase = positiveModulo(-anchor * direction, PAVING_ROW_STEP);
  const firstRowCoordinate = anchor + direction * phase;
  return {
    phase,
    rowParity: positiveModulo(Math.round(firstRowCoordinate / PAVING_ROW_STEP), 2),
  };
}

function RoadAlignedPaving({ alignment, bands, points }: { alignment?: RoadPavingAlignment; bands: RoadPavingBand[]; points: Point[] }) {
  if (points.length < 2 || !bands.length) return null;
  const first = points[0];
  const last = points.at(-1)!;
  const reverse = last.x < first.x - 0.000001 || (Math.abs(last.x - first.x) <= 0.000001 && last.y < first.y);
  const pavingPoints = reverse ? [...points].reverse() : points;
  const pavingBands = reverse ? bands.map((band) => ({ ...band, center: -band.center })) : bands;
  const pavingAlignment = alignment ?? roadPavingAlignment(pavingPoints);
  const pathLength = roadPolylineLength(pavingPoints);
  const sampleAt = (distance: number, lateral: number) => {
    const sample = pointAlongPolyline(pavingPoints, Math.min(distance, pathLength));
    const angle = sample.angle * Math.PI / 180;
    const right = { x: Math.sin(angle), y: -Math.cos(angle) };
    return {
      angle,
      point: {
        x: sample.point.x + right.x * lateral,
        y: sample.point.y + right.y * lateral,
      },
      right,
    };
  };
  const rowDistances: number[] = [];
  for (let distance = pavingAlignment.phase; distance < pathLength - 0.001; distance += PAVING_ROW_STEP) {
    rowDistances.push(distance);
  }
  const internalRows = rowDistances.filter((distance) => distance > 0.001);
  const boundaries = [0, ...internalRows, pathLength].filter((distance, index, values) => index === 0 || distance - values[index - 1] > 0.001);
  const initialCellParity = pavingAlignment.rowParity - Number(pavingAlignment.phase > 0.001);
  return <g
    data-road-feature="aligned-paving"
    data-road-paving-phase={Math.round(pavingAlignment.phase * 1000) / 1000}
    data-road-paving-row-parity={pavingAlignment.rowParity}
  >
    {pavingBands.map((band) => {
      const transverse: string[] = [];
      rowDistances.forEach((distance) => {
        const sample = sampleAt(distance, band.center);
        const halfWidth = band.width / 2;
        transverse.push(`M${svgNumber(sample.point.x - sample.right.x * halfWidth)} ${svgNumber(sample.point.y - sample.right.y * halfWidth)}L${svgNumber(sample.point.x + sample.right.x * halfWidth)} ${svgNumber(sample.point.y + sample.right.y * halfWidth)}`);
      });
      const longitudinal: string[] = [];
      boundaries.slice(1).forEach((endDistance, intervalIndex) => {
        const startDistance = boundaries[intervalIndex];
        const midpoint = (startDistance + endDistance) / 2;
        const stagger = positiveModulo(initialCellParity + intervalIndex, 2) * PAVING_STONE_WIDTH / 2;
        for (let lateral = -band.width / 2 + PAVING_STONE_WIDTH + stagger; lateral < band.width / 2 - 0.05; lateral += PAVING_STONE_WIDTH) {
          const start = sampleAt(startDistance, band.center + lateral);
          const middle = sampleAt(midpoint, band.center + lateral);
          const end = sampleAt(endDistance, band.center + lateral);
          longitudinal.push(`M${svgNumber(start.point.x)} ${svgNumber(start.point.y)}Q${svgNumber(middle.point.x)} ${svgNumber(middle.point.y)} ${svgNumber(end.point.x)} ${svgNumber(end.point.y)}`);
        }
      });
      return <g data-road-paving-band={band.key} key={band.key} opacity={band.opacity}>
        <path d={transverse.join("")} data-road-paving-seam="transverse" fill="none" stroke="var(--map-road-paving-joint, #1f2937)" strokeWidth=".1" />
        <path d={longitudinal.join("")} data-road-paving-seam="longitudinal" fill="none" stroke="var(--map-road-paving-joint, #1f2937)" strokeWidth=".1" />
      </g>;
    })}
  </g>;
}

function StraightRoadPiece({ endCaps, road, showArrows }: { endCaps: RoadEndCapVisibility; road: RoadSegmentData; showArrows: boolean }) {
  const start = road.points[0]!;
  const end = road.points.at(-1)!;
  const length = Math.hypot(end.x - start.x, end.y - start.y);

  const preset = road.preset;
  const angle = Math.atan2(end.y - start.y, end.x - start.x) * 180 / Math.PI;
  const width = roadPresetWidthMeters(preset);
  const laneWidth = LANE_WIDTHS[preset.category];
  const backwardWidth = preset.lanesBackward * laneWidth;
  const forwardWidth = preset.lanesForward * laneWidth;
  const activeDirections = Number(preset.lanesBackward > 0) + Number(preset.lanesForward > 0);
  const medianWidth = preset.divided && activeDirections === 2 ? preset.medianWidth : 0;
  const leftSidewalkWidth = preset.sidewalkLeft ? 1.8 : 0;
  const rightSidewalkWidth = preset.sidewalkRight ? 1.8 : 0;
  const leftCycleWidth = preset.cycleTrackLeft ? 1.5 : 0;
  const rightCycleWidth = preset.cycleTrackRight ? 1.5 : 0;
  const leftCycleSetback = preset.category === "RURAL" && preset.cycleTrackLeft ? 1 : 0;
  const rightCycleSetback = preset.category === "RURAL" && preset.cycleTrackRight ? 1 : 0;
  const leftSafetyClearance = preset.motorway ? 0.75 : 0;
  const rightSafetyClearance = preset.motorway ? 0.75 : 0;
  const backwardEmergencyWidth = preset.motorway && backwardWidth > 0 ? 2.5 : 0;
  const forwardEmergencyWidth = preset.motorway && forwardWidth > 0 ? 2.5 : 0;

  const leftSidewalkStart = -width / 2;
  const leftCycleStart = leftSidewalkStart + leftSidewalkWidth;
  const backwardEmergencyStart = leftCycleStart + leftCycleWidth + leftCycleSetback + leftSafetyClearance;
  const backwardStart = backwardEmergencyStart + backwardEmergencyWidth;
  const medianStart = backwardStart + backwardWidth;
  const forwardStart = medianStart + medianWidth;
  const forwardEmergencyStart = forwardStart + forwardWidth;
  const rightCycleStart = forwardEmergencyStart + forwardEmergencyWidth + rightSafetyClearance + rightCycleSetback;
  const rightSidewalkStart = rightCycleStart + rightCycleWidth;
  const roadSurface = roadSurfaceForPreset(preset);
  const roadOutline = roadOutlineForPreset(preset);
  const laneMarking = laneMarkingForPreset(preset);
  const centerLine = centerLineForPreset(preset);
  const directionArrow = directionArrowForPreset(preset);
  const medianColor = preset.medianType === "GRASS" ? "var(--map-road-median-grass, #4d7c0f)" : preset.medianType === "PLANTED" ? "var(--map-road-median-planted, #166534)" : "var(--map-road-median-paved, #78716c)";
  const showDirections = showArrows && preset.category !== "PEDESTRIAN" && (preset.divided || activeDirections === 1);
  const pavingBands = [
    pavingBand("left-sidewalk-paving", leftSidewalkStart, leftSidewalkWidth, SIDEWALK_PAVING_OPACITY),
    pavingBand("left-cycle-paving", leftCycleStart, leftCycleWidth, CYCLE_PAVING_OPACITY),
    ...roadwayPavingBands({
      backwardStart: backwardEmergencyStart,
      backwardWidth: backwardEmergencyWidth + backwardWidth,
      forwardStart,
      forwardWidth: forwardWidth + forwardEmergencyWidth,
      medianWidth,
      opacity: roadPavingOpacityForPreset(preset),
    }),
    pavingBand("right-cycle-paving", rightCycleStart, rightCycleWidth, CYCLE_PAVING_OPACITY),
    pavingBand("right-sidewalk-paving", rightSidewalkStart, rightSidewalkWidth, SIDEWALK_PAVING_OPACITY),
  ].filter((band): band is RoadPavingBand => band !== null);

  const renderedLength = svgNumber(length);
  const barrierPath = (first: number, second: number) => `M${svgNumber(first)} 0v${renderedLength}M${svgNumber(second)} 0v${renderedLength}`;
  return <g data-road-axis-count={preset.divided && activeDirections === 2 ? 2 : 1} data-road-piece="true" transform={`translate(${svgNumber(start.x)} ${svgNumber(start.y)}) rotate(${svgNumber(angle - 90)})`}>
    <rect data-road-feature="schematic-outline" fill="none" height={renderedLength} stroke={roadOutline} strokeWidth={ROAD_OUTLINE_WIDTH} width={svgNumber(width)} x={svgNumber(-width / 2)} y="0" />
    <RoadEndCaps color={roadSurface} outline={roadOutline} points={[{ x: 0, y: 0 }, { x: 0, y: length }]} sidewalk={preset.sidewalkLeft || preset.sidewalkRight} surfaceFilter={roadSurfaceFilterForPreset(preset)} visibility={endCaps} width={width} />
    {preset.sidewalkLeft ? <StraightBand color={SIDEWALK_SURFACE} filter={SIDEWALK_SURFACE_FILTER} length={length} start={leftSidewalkStart} width={leftSidewalkWidth} /> : null}
    {preset.cycleTrackLeft ? <StraightBand color={CYCLE_SURFACE} filter={CYCLE_SURFACE_FILTER} length={length} start={leftCycleStart} width={leftCycleWidth} /> : null}
    {backwardWidth > 0 ? <StraightBand axis="backward" color={roadSurface} filter={roadSurfaceFilterForPreset(preset)} length={length} start={backwardEmergencyStart} width={backwardEmergencyWidth + backwardWidth} /> : null}
    {preset.divided && medianWidth > 0 && preset.medianType !== "NONE" ? <StraightBand color={medianColor} length={length} opacity={MEDIAN_OPACITY} start={medianStart} width={medianWidth} /> : null}
    {forwardWidth > 0 ? <StraightBand axis="forward" color={roadSurface} filter={roadSurfaceFilterForPreset(preset)} length={length} start={forwardStart} width={forwardWidth + forwardEmergencyWidth} /> : null}
    {preset.cycleTrackRight ? <StraightBand color={CYCLE_SURFACE} filter={CYCLE_SURFACE_FILTER} length={length} start={rightCycleStart} width={rightCycleWidth} /> : null}
    {preset.sidewalkRight ? <StraightBand color={SIDEWALK_SURFACE} filter={SIDEWALK_SURFACE_FILTER} length={length} start={rightSidewalkStart} width={rightSidewalkWidth} /> : null}
    <RoadAlignedPaving alignment={roadPavingAlignment(road.points)} bands={pavingBands} points={[{ x: 0, y: 0 }, { x: 0, y: length }]} />

    <>
      {Array.from({ length: Math.max(0, preset.lanesBackward - 1) }, (_, index) => <path d={`M${svgNumber(backwardStart + (index + 1) * laneWidth)} 0v${renderedLength}`} key={`backward-lane-${index}`} opacity={LANE_MARKING_OPACITY} stroke={laneMarking} strokeDasharray="var(--map-road-lane-dash, 5 4)" strokeWidth="0.45" />)}
      {Array.from({ length: Math.max(0, preset.lanesForward - 1) }, (_, index) => <path d={`M${svgNumber(forwardStart + (index + 1) * laneWidth)} 0v${renderedLength}`} key={`forward-lane-${index}`} opacity={LANE_MARKING_OPACITY} stroke={laneMarking} strokeDasharray="var(--map-road-lane-dash, 5 4)" strokeWidth="0.45" />)}
      {!preset.divided && backwardWidth > 0 && forwardWidth > 0 && preset.category !== "PEDESTRIAN" ? <path d={`M${svgNumber(medianStart)} 0v${renderedLength}`} data-road-feature="center-line" opacity={CENTER_LINE_OPACITY} stroke={centerLine} strokeDasharray="var(--map-road-center-dash, 5 4)" strokeWidth="0.6" /> : null}
      {backwardEmergencyWidth > 0 ? <path d={`M${svgNumber(backwardStart)} 0v${renderedLength}`} data-road-feature="emergency-lane" opacity={LANE_MARKING_OPACITY} stroke={laneMarking} strokeWidth="0.55" /> : null}
      {forwardEmergencyWidth > 0 ? <path d={`M${svgNumber(forwardEmergencyStart)} 0v${renderedLength}`} data-road-feature="emergency-lane" opacity={LANE_MARKING_OPACITY} stroke={laneMarking} strokeWidth="0.55" /> : null}
      {showDirections && preset.lanesBackward > 0 ? <DirectionArrows color={directionArrow} direction="BACKWARD" laneCount={preset.lanesBackward} laneStart={backwardStart} laneWidth={laneWidth} length={length} opacity={activeDirections === 1 ? 1 : DIVIDED_ARROW_OPACITY} /> : null}
      {showDirections && preset.lanesForward > 0 ? <DirectionArrows color={directionArrow} direction="FORWARD" laneCount={preset.lanesForward} laneStart={forwardStart} laneWidth={laneWidth} length={length} opacity={activeDirections === 1 ? 1 : DIVIDED_ARROW_OPACITY} /> : null}
      {preset.motorway && backwardWidth > 0 ? <g data-road-feature="safety-barriers" opacity={BARRIER_OPACITY}><path d={barrierPath(backwardEmergencyStart - 0.35, medianStart + 0.35)} stroke="var(--map-road-barrier-outer, #1e293b)" strokeWidth="1.35" /><path d={barrierPath(backwardEmergencyStart - 0.35, medianStart + 0.35)} stroke="var(--map-road-barrier-inner, #cbd5e1)" strokeWidth="0.75" /><path d={barrierPath(backwardEmergencyStart - 0.35, medianStart + 0.35)} stroke="var(--map-road-barrier-stripe, #475569)" strokeDasharray="0.35 2.3" strokeLinecap="round" strokeWidth="1.05" /></g> : null}
      {preset.motorway && forwardWidth > 0 ? <g data-road-feature="safety-barriers" opacity={BARRIER_OPACITY}><path d={barrierPath(forwardStart - 0.35, forwardEmergencyStart + forwardEmergencyWidth + 0.35)} stroke="var(--map-road-barrier-outer, #1e293b)" strokeWidth="1.35" /><path d={barrierPath(forwardStart - 0.35, forwardEmergencyStart + forwardEmergencyWidth + 0.35)} stroke="var(--map-road-barrier-inner, #cbd5e1)" strokeWidth="0.75" /><path d={barrierPath(forwardStart - 0.35, forwardEmergencyStart + forwardEmergencyWidth + 0.35)} stroke="var(--map-road-barrier-stripe, #475569)" strokeDasharray="0.35 2.3" strokeLinecap="round" strokeWidth="1.05" /></g> : null}
    </>
  </g>;
}

export function pointAlongPolyline(points: Point[], target: number) {
  let travelled = 0;
  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1];
    const end = points[index];
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    if (travelled + length >= target) {
      const ratio = (target - travelled) / length;
      return { point: { x: start.x + (end.x - start.x) * ratio, y: start.y + (end.y - start.y) * ratio }, angle: Math.atan2(end.y - start.y, end.x - start.x) * 180 / Math.PI };
    }
    travelled += length;
  }
  const end = points.at(-1)!;
  const before = points.at(-2)!;
  return { point: end, angle: Math.atan2(end.y - before.y, end.x - before.x) * 180 / Math.PI };
}

function PolylineDirectionArrows({ color, direction, laneCount, laneStart, laneWidth, minimumRepeatCount = 1, opacity, points }: { color: string; direction: "FORWARD" | "BACKWARD"; laneCount: number; laneStart: number; laneWidth: number; minimumRepeatCount?: number; opacity: number | string; points: Point[] }) {
  return Array.from({ length: laneCount }, (_, lane) => {
    const lanePoints = offsetPolyline(points, -(laneStart + (lane + 0.5) * laneWidth));
    const length = roadPolylineLength(lanePoints);
    const repeatCount = Math.max(minimumRepeatCount, Math.floor(length / 45));
    return Array.from({ length: repeatCount }, (__, index) => {
      const sample = pointAlongPolyline(lanePoints, (index + 0.5) * length / repeatCount);
      const sign = direction === "FORWARD" ? 1 : -1;
      return <path d={`M0 ${svgNumber(-1.6 * sign)}v${svgNumber(3.2 * sign)}m-0.7 ${svgNumber(-sign)} 0.7 ${svgNumber(sign)} 0.7 ${svgNumber(-sign)}`} data-road-feature="direction-arrow" fill="none" key={`${direction}-${lane}-${index}`} opacity={opacity} stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth="0.35" transform={`translate(${svgNumber(sample.point.x)} ${svgNumber(sample.point.y)}) rotate(${svgNumber(sample.angle - 90)})`} />;
    });
  });
}

function roundedRoadPoints(points: Point[], roadWidth: number): Point[] {
  const first = points[0]!;
  const last = points.at(-1)!;
  const rounded = [first];
  points.slice(1, -1).forEach((point, index) => {
    const before = points[index];
    const after = points[index + 2];
    const incomingLength = Math.hypot(point.x - before.x, point.y - before.y);
    const outgoingLength = Math.hypot(after.x - point.x, after.y - point.y);
    if (incomingLength < 0.001 || outgoingLength < 0.001) {
      rounded.push(point);
      return;
    }
    const incoming = { x: (point.x - before.x) / incomingLength, y: (point.y - before.y) / incomingLength };
    const outgoing = { x: (after.x - point.x) / outgoingLength, y: (after.y - point.y) / outgoingLength };
    const turn = Math.acos(Math.max(-1, Math.min(1, incoming.x * outgoing.x + incoming.y * outgoing.y)));
    if (turn < 0.04) {
      rounded.push(point);
      return;
    }
    const turnDirection = Math.sign(incoming.x * outgoing.y - incoming.y * outgoing.x) || 1;
    const tangent = Math.tan(Math.min(turn, Math.PI * 0.9) / 2);
    const desiredRadius = roadWidth * 0.65;
    const trim = Math.min(desiredRadius * tangent, incomingLength * 0.45, outgoingLength * 0.45);
    const radius = trim / tangent;
    const entry = { x: point.x - incoming.x * trim, y: point.y - incoming.y * trim };
    const exit = { x: point.x + outgoing.x * trim, y: point.y + outgoing.y * trim };
    const center = { x: entry.x - incoming.y * turnDirection * radius, y: entry.y + incoming.x * turnDirection * radius };
    const startAngle = Math.atan2(entry.y - center.y, entry.x - center.x);
    rounded.push(entry);
    const samples = Math.max(4, Math.ceil(turn * 6));
    for (let sample = 1; sample <= samples; sample += 1) {
      const angle = startAngle + turnDirection * turn * sample / samples;
      rounded.push({
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius,
      });
    }
    rounded[rounded.length - 1] = exit;
  });
  rounded.push(last);
  return rounded;
}

function ContinuousRoadGraphic({ endCaps, road }: { endCaps: RoadEndCapVisibility; road: RoadSegmentData }) {
  const preset = road.preset;
  const width = roadPresetWidthMeters(preset);
  const renderedPoints = preset.id.endsWith("-roundabout") ? road.points : roundedRoadPoints(road.points, width);
  const laneWidth = LANE_WIDTHS[preset.category];
  const backwardWidth = preset.lanesBackward * laneWidth;
  const forwardWidth = preset.lanesForward * laneWidth;
  const activeDirections = Number(backwardWidth > 0) + Number(forwardWidth > 0);
  const medianWidth = preset.divided && activeDirections === 2 ? preset.medianWidth : 0;
  const leftSidewalkWidth = preset.sidewalkLeft ? 1.8 : 0;
  const rightSidewalkWidth = preset.sidewalkRight ? 1.8 : 0;
  const leftCycleWidth = preset.cycleTrackLeft ? 1.5 : 0;
  const rightCycleWidth = preset.cycleTrackRight ? 1.5 : 0;
  const leftCycleSetback = preset.category === "RURAL" && preset.cycleTrackLeft ? 1 : 0;
  const rightCycleSetback = preset.category === "RURAL" && preset.cycleTrackRight ? 1 : 0;
  const safety = preset.motorway ? 0.75 : 0;
  const backwardEmergency = preset.motorway && backwardWidth > 0 ? 2.5 : 0;
  const forwardEmergency = preset.motorway && forwardWidth > 0 ? 2.5 : 0;
  const leftSidewalkStart = -width / 2;
  const leftCycleStart = leftSidewalkStart + leftSidewalkWidth;
  const backwardEmergencyStart = leftCycleStart + leftCycleWidth + leftCycleSetback + safety;
  const backwardStart = backwardEmergencyStart + backwardEmergency;
  const medianStart = backwardStart + backwardWidth;
  const forwardStart = medianStart + medianWidth;
  const forwardEmergencyStart = forwardStart + forwardWidth;
  const rightCycleStart = forwardEmergencyStart + forwardEmergency + safety + rightCycleSetback;
  const rightSidewalkStart = rightCycleStart + rightCycleWidth;
  const closed = preset.id.endsWith("-roundabout");
  const line = (offset: number) => polylineValue(offsetPolyline(renderedPoints, -offset));
  const linePath = (offset: number) => `M${line(offset).replaceAll(" ", "L")}${closed ? "Z" : ""}`;
  const band = (start: number, bandWidth: number, color: string, key: string, axis?: "backward" | "forward", filter?: string, opacity?: number | string) => bandWidth > 0 ? <path d={linePath(start + bandWidth / 2)} data-road-axis={axis} data-road-band={key} fill="none" filter={filter} key={key} opacity={opacity} stroke={color} strokeLinecap={closed ? undefined : "butt"} strokeLinejoin="round" strokeWidth={bandWidth} /> : null;
  const barrier = (offset: number, key: string) => <g data-road-feature="safety-barriers" key={key} opacity={BARRIER_OPACITY}>
    <path d={linePath(offset)} fill="none" stroke="var(--map-road-barrier-outer, #1e293b)" strokeLinejoin="round" strokeWidth="1.35" />
    <path d={linePath(offset)} fill="none" stroke="var(--map-road-barrier-inner, #cbd5e1)" strokeLinejoin="round" strokeWidth="0.75" />
    <path d={linePath(offset)} fill="none" stroke="var(--map-road-barrier-stripe, #475569)" strokeDasharray="0.35 2.3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.05" />
  </g>;
  const medianColor = preset.medianType === "GRASS" ? "var(--map-road-median-grass, #4d7c0f)" : preset.medianType === "PLANTED" ? "var(--map-road-median-planted, #166534)" : "var(--map-road-median-paved, #78716c)";
  const roadSurface = roadSurfaceForPreset(preset);
  const roadOutline = roadOutlineForPreset(preset);
  const laneMarking = laneMarkingForPreset(preset);
  const centerLine = centerLineForPreset(preset);
  const directionArrow = directionArrowForPreset(preset);
  const showDirections = preset.category !== "PEDESTRIAN" && (preset.divided || activeDirections === 1);
  const pavingBands = [
    pavingBand("left-sidewalk-paving", leftSidewalkStart, leftSidewalkWidth, SIDEWALK_PAVING_OPACITY),
    pavingBand("left-cycle-paving", leftCycleStart, leftCycleWidth, CYCLE_PAVING_OPACITY),
    ...roadwayPavingBands({
      backwardStart: backwardEmergencyStart,
      backwardWidth: backwardEmergency + backwardWidth,
      forwardStart,
      forwardWidth: forwardWidth + forwardEmergency,
      medianWidth,
      opacity: roadPavingOpacityForPreset(preset),
    }),
    pavingBand("right-cycle-paving", rightCycleStart, rightCycleWidth, CYCLE_PAVING_OPACITY),
    pavingBand("right-sidewalk-paving", rightSidewalkStart, rightSidewalkWidth, SIDEWALK_PAVING_OPACITY),
  ].filter((paving): paving is RoadPavingBand => paving !== null);
  return <g data-road-axis-count={preset.divided && activeDirections === 2 ? 2 : 1} data-road-continuous="true" data-road-render-point-count={renderedPoints.length}>
    <g data-road-feature="schematic-outline">
      <path d={linePath(-width / 2)} data-road-edge="left" fill="none" stroke={roadOutline} strokeLinejoin="round" strokeWidth={ROAD_OUTLINE_WIDTH} />
      <path d={linePath(width / 2)} data-road-edge="right" fill="none" stroke={roadOutline} strokeLinejoin="round" strokeWidth={ROAD_OUTLINE_WIDTH} />
    </g>
    <RoadEndCaps color={roadSurface} outline={roadOutline} points={renderedPoints} sidewalk={preset.sidewalkLeft || preset.sidewalkRight} surfaceFilter={roadSurfaceFilterForPreset(preset)} visibility={endCaps} width={width} />
    {band(leftSidewalkStart, leftSidewalkWidth, SIDEWALK_SURFACE, "left-sidewalk", undefined, SIDEWALK_SURFACE_FILTER)}
    {band(leftCycleStart, leftCycleWidth, CYCLE_SURFACE, "left-cycle", undefined, CYCLE_SURFACE_FILTER)}
    {band(backwardEmergencyStart, backwardEmergency + backwardWidth, roadSurface, "backward-road", "backward", roadSurfaceFilterForPreset(preset))}
    {preset.divided && preset.medianType !== "NONE" ? band(medianStart, medianWidth, medianColor, "median", undefined, undefined, MEDIAN_OPACITY) : null}
    {band(forwardStart, forwardWidth + forwardEmergency, roadSurface, "forward-road", "forward", roadSurfaceFilterForPreset(preset))}
    {band(rightCycleStart, rightCycleWidth, CYCLE_SURFACE, "right-cycle", undefined, CYCLE_SURFACE_FILTER)}
    {band(rightSidewalkStart, rightSidewalkWidth, SIDEWALK_SURFACE, "right-sidewalk", undefined, SIDEWALK_SURFACE_FILTER)}
    <RoadAlignedPaving bands={pavingBands} points={renderedPoints} />
    {Array.from({ length: Math.max(0, preset.lanesBackward - 1) }, (_, index) => <path d={linePath(backwardStart + (index + 1) * laneWidth)} fill="none" key={`backward-line-${index}`} opacity={LANE_MARKING_OPACITY} stroke={laneMarking} strokeDasharray="var(--map-road-lane-dash, 5 4)" strokeWidth="0.45" />)}
    {Array.from({ length: Math.max(0, preset.lanesForward - 1) }, (_, index) => <path d={linePath(forwardStart + (index + 1) * laneWidth)} fill="none" key={`forward-line-${index}`} opacity={LANE_MARKING_OPACITY} stroke={laneMarking} strokeDasharray="var(--map-road-lane-dash, 5 4)" strokeWidth="0.45" />)}
    {!preset.divided && backwardWidth > 0 && forwardWidth > 0 && preset.category !== "PEDESTRIAN" ? <path d={linePath(medianStart)} data-road-feature="center-line" fill="none" opacity={CENTER_LINE_OPACITY} stroke={centerLine} strokeDasharray="var(--map-road-center-dash, 5 4)" strokeWidth="0.6" /> : null}
    {backwardEmergency > 0 ? <path d={linePath(backwardStart)} data-road-feature="emergency-lane" fill="none" opacity={LANE_MARKING_OPACITY} stroke={laneMarking} strokeWidth="0.55" /> : null}
    {forwardEmergency > 0 ? <path d={linePath(forwardEmergencyStart)} data-road-feature="emergency-lane" fill="none" opacity={LANE_MARKING_OPACITY} stroke={laneMarking} strokeWidth="0.55" /> : null}
    {showDirections && preset.lanesBackward > 0 ? <PolylineDirectionArrows color={directionArrow} direction="BACKWARD" laneCount={preset.lanesBackward} laneStart={backwardStart} laneWidth={laneWidth} opacity={activeDirections === 1 ? 1 : DIVIDED_ARROW_OPACITY} points={renderedPoints} /> : null}
    {showDirections && preset.lanesForward > 0 ? <PolylineDirectionArrows color={directionArrow} direction="FORWARD" laneCount={preset.lanesForward} laneStart={forwardStart} laneWidth={laneWidth} minimumRepeatCount={preset.id.endsWith("-roundabout") ? 4 : 1} opacity={activeDirections === 1 ? 1 : DIVIDED_ARROW_OPACITY} points={renderedPoints} /> : null}
    {preset.motorway && backwardWidth > 0 ? <>{barrier(backwardEmergencyStart - 0.35, "backward-outer-barrier")}{barrier(medianStart + 0.35, "backward-inner-barrier")}</> : null}
    {preset.motorway && forwardWidth > 0 ? <>{barrier(forwardStart - 0.35, "forward-inner-barrier")}{barrier(forwardEmergencyStart + forwardEmergency + 0.35, "forward-outer-barrier")}</> : null}
  </g>;
}

export function RoadSegmentGraphic({ endCaps = { start: true, end: true }, road, preview = false }: { endCaps?: RoadEndCapVisibility; road: RoadSegmentData; preview?: boolean }) {
  const length = roadPolylineLength(road.points);
  if (length < 0.01) return null;
  return <g data-road-id={road.id} data-road-length={svgNumber(length)} data-road-preview={preview || undefined} data-road-segment-count={road.sourceIds?.length ?? 1} data-road-width={svgNumber(roadPresetWidthMeters(road.preset))} opacity={preview ? 0.72 : 1}>
    {road.points.length > 2 ? <ContinuousRoadGraphic endCaps={endCaps} road={road} /> : road.points.slice(1).map((end, index) => <StraightRoadPiece endCaps={endCaps} key={index} road={{ ...road, points: [road.points[index], end] }} showArrows />)}
  </g>;
}

const endpointKey = (point: Point) => `${Math.round(point.x * 1000)},${Math.round(point.y * 1000)}`;

export function mergeRoundaboutFragments(roads: RoadSegmentData[]): RoadSegmentData[] {
  const regularRoads = roads.filter((road) => !road.preset.id.endsWith("-roundabout"));
  const pending = roads.filter((road) => road.preset.id.endsWith("-roundabout")).map((road) => ({ ...road, points: [...road.points], sourceIds: road.sourceIds ?? [road.id] }));
  const merged: RoadSegmentData[] = [];
  while (pending.length) {
    const current = pending.shift()!;
    while (current.points.length > 1 && endpointKey(current.points[0]) !== endpointKey(current.points.at(-1)!)) {
      const startKey = endpointKey(current.points[0]);
      const endKey = endpointKey(current.points.at(-1)!);
      const candidateIndex = pending.findIndex((candidate) => candidate.preset.id === current.preset.id && candidate.speed === current.speed && [endpointKey(candidate.points[0]), endpointKey(candidate.points.at(-1)!)].some((key) => key === startKey || key === endKey));
      if (candidateIndex < 0) break;
      const candidate = pending.splice(candidateIndex, 1)[0];
      const candidateStartKey = endpointKey(candidate.points[0]);
      const candidateEndKey = endpointKey(candidate.points.at(-1)!);
      if (candidateStartKey === endKey) current.points = [...current.points, ...candidate.points.slice(1)];
      else if (candidateEndKey === endKey) current.points = [...current.points, ...candidate.points.slice(0, -1).reverse()];
      else if (candidateEndKey === startKey) current.points = [...candidate.points.slice(0, -1), ...current.points];
      else current.points = [...candidate.points.slice(1).reverse(), ...current.points];
      current.sourceIds = [...current.sourceIds!, ...candidate.sourceIds!];
    }
    merged.push(current);
  }
  return [...regularRoads, ...merged];
}

export function mergeRoadContinuations(roads: RoadSegmentData[]): RoadSegmentData[] {
  const preparedRoads = mergeRoundaboutFragments(roads);
  const endpointCounts = new Map<string, number>();
  preparedRoads.forEach((road) => [road.points[0], road.points.at(-1)].forEach((point) => {
    if (point) endpointCounts.set(endpointKey(point), (endpointCounts.get(endpointKey(point)) ?? 0) + 1);
  }));
  const merged: RoadSegmentData[] = [];
  preparedRoads.forEach((road) => {
    const start = road.points[0];
    const continuation = start && endpointCounts.get(endpointKey(start)) === 2
      ? merged.find((candidate) => candidate.preset.id === road.preset.id && candidate.speed === road.speed && endpointKey(candidate.points.at(-1)!) === endpointKey(start))
      : undefined;
    if (continuation) {
      continuation.points = [...continuation.points, ...road.points.slice(1)];
      continuation.sourceIds = [...continuation.sourceIds!, road.id];
    } else {
      merged.push({ ...road, points: [...road.points], sourceIds: road.sourceIds ?? [road.id] });
    }
  });
  return merged;
}

function roundaboutClearances(roads: RoadSegmentData[]) {
  return mergeRoundaboutFragments(roads).filter((road) => road.preset.id.endsWith("-roundabout") && road.points.length > 2 && endpointKey(road.points[0]) === endpointKey(road.points.at(-1)!)).map((road) => {
    const xs = road.points.map((point) => point.x);
    const ys = road.points.map((point) => point.y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    return {
      id: road.id,
      roadIds: road.sourceIds!,
      center: { x: (left + right) / 2, y: (top + bottom) / 2 },
      radius: Math.round(Math.max(0, Math.min(right - left, bottom - top) / 2 - roadPresetWidthMeters(road.preset) / 2) * 1000) / 1000,
      roadWidth: roadPresetWidthMeters(road.preset),
    };
  });
}

export function RoadRoundaboutMask({ id, roads }: { id: string; roads: RoadSegmentData[] }) {
  const clearances = roundaboutClearances(roads);
  if (!clearances.length) return null;
  const points = roads.flatMap((road) => road.points);
  const padding = Math.max(32, ...roads.map((road) => roadPresetWidthMeters(road.preset) * 8));
  const left = Math.min(...points.map((point) => point.x)) - padding;
  const top = Math.min(...points.map((point) => point.y)) - padding;
  const width = Math.max(...points.map((point) => point.x)) - left + padding;
  const height = Math.max(...points.map((point) => point.y)) - top + padding;
  return <mask height={svgNumber(height)} id={id} maskUnits="userSpaceOnUse" width={svgNumber(width)} x={svgNumber(left)} y={svgNumber(top)}>
    <rect data-road-roundabout-mask-bounds="true" fill="white" height={svgNumber(height)} width={svgNumber(width)} x={svgNumber(left)} y={svgNumber(top)} />
    {clearances.map((clearance) => <circle cx={svgNumber(clearance.center.x)} cy={svgNumber(clearance.center.y)} data-roundabout-clearance={clearance.id} fill="black" key={clearance.id} r={svgNumber(clearance.radius)} />)}
  </mask>;
}

export const RoadSegmentLayer = memo(function RoadSegmentLayer({ roads, roundaboutContext = roads }: { roads: RoadSegmentData[]; roundaboutContext?: RoadSegmentData[] }) {
  const renderedRoads = mergeRoadContinuations(roads).sort((first, second) => Number(first.preset.id.endsWith("-roundabout")) - Number(second.preset.id.endsWith("-roundabout")));
  const roundabouts = mergeRoundaboutFragments(roundaboutContext).filter((road) => road.preset.id.endsWith("-roundabout") && road.points.length > 2);
  const touchesAnotherRoad = (road: RoadSegmentData, point: Point) => {
    const ownIds = new Set([road.id, ...road.sourceIds!]);
    return roundaboutContext.some((candidate) => !ownIds.has(candidate.id) && pointPolylineDistance(point, candidate.points) < 0.001);
  };
  const isConnectedEndpoint = (road: RoadSegmentData, point: Point) => touchesAnotherRoad(road, point)
    || roundabouts.some((roundabout) => pointPolylineDistance(point, roundabout.points) < 0.001);
  const endCaps = (road: RoadSegmentData): RoadEndCapVisibility => ({
    start: !isConnectedEndpoint(road, road.points[0]),
    end: !isConnectedEndpoint(road, road.points.at(-1)!),
  });
  if (!roundaboutClearances(roads).length) return renderedRoads.map((road) => <RoadSegmentGraphic endCaps={endCaps(road)} key={road.id} road={road} />);
  const maskId = `road-roundabout-mask-${roads.map((road) => road.id.replace(/[^a-zA-Z0-9_-]/g, "-")).join("-")}`;
  return <>
    <RoadRoundaboutMask id={maskId} roads={roads} />
    <g mask={`url(#${maskId})`}>{renderedRoads.map((road) => <RoadSegmentGraphic endCaps={endCaps(road)} key={road.id} road={road} />)}</g>
  </>;
});

function offsetPolyline(points: Point[], offset: number): Point[] {
  const closed = points.length > 2 && distanceBetween(points[0], points.at(-1)!) < 0.001;
  const distinctLength = closed ? points.length - 1 : points.length;
  return points.map((point, index) => {
    const logicalIndex = closed && index === points.length - 1 ? 0 : index;
    const before = closed
      ? points[(logicalIndex - 1 + distinctLength) % distinctLength]
      : points[Math.max(0, index - 1)];
    const after = closed
      ? points[(logicalIndex + 1) % distinctLength]
      : points[Math.min(points.length - 1, index + 1)];
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
    return { x: point.x - (after.y - before.y) / length * offset, y: point.y + (after.x - before.x) / length * offset };
  });
}

function roadAxisBands(preset: RoadPresetData) {
  const width = roadPresetWidthMeters(preset);
  const laneWidth = LANE_WIDTHS[preset.category];
  const backwardWidth = preset.lanesBackward * laneWidth;
  const forwardWidth = preset.lanesForward * laneWidth;
  const leftAccessories = Number(preset.sidewalkLeft) * 1.8
    + Number(preset.cycleTrackLeft) * 1.5
    + Number(preset.category === "RURAL" && preset.cycleTrackLeft)
    + Number(preset.motorway) * 0.75;
  const backwardEmergency = preset.motorway && backwardWidth > 0 ? 2.5 : 0;
  const forwardEmergency = preset.motorway && forwardWidth > 0 ? 2.5 : 0;
  const median = preset.divided && backwardWidth > 0 && forwardWidth > 0 ? preset.medianWidth : 0;
  const backwardStart = -width / 2 + leftAccessories;
  const forwardStart = backwardStart + backwardEmergency + backwardWidth + median;
  return {
    BACKWARD: { center: backwardStart + (backwardEmergency + backwardWidth) / 2, width: backwardEmergency + backwardWidth },
    FORWARD: { center: forwardStart + (forwardWidth + forwardEmergency) / 2, width: forwardWidth + forwardEmergency },
  };
}

function pointPolylineDistance(point: Point, points: Point[]) {
  return points.slice(1).reduce((nearest, end, index) => {
    const start = points[index];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    const ratio = lengthSquared ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared)) : 0;
    return Math.min(nearest, Math.hypot(point.x - start.x - ratio * dx, point.y - start.y - ratio * dy));
  }, Number.POSITIVE_INFINITY);
}

export function roadAxisAtPoint(road: RoadSegmentData, point: Point): RoadAxisDirection | null {
  if (!road.preset.divided || road.preset.lanesBackward === 0 || road.preset.lanesForward === 0) return null;
  const bands = roadAxisBands(road.preset);
  return (["BACKWARD", "FORWARD"] as const)
    .map((axis) => ({ axis, distance: pointPolylineDistance(point, offsetPolyline(road.points, -bands[axis].center)), width: bands[axis].width }))
    .filter(({ distance, width }) => distance <= width / 2 + 2)
    .sort((left, right) => left.distance - right.distance)[0]?.axis ?? null;
}

export function RoadAxisHighlight({ axis, roads }: { axis: RoadAxisDirection; roads: RoadSegmentData[] }) {
  return roads.map((road) => {
    const band = roadAxisBands(road.preset)[axis];
    const points = road.points.length > 2 ? roundedRoadPoints(road.points, roadPresetWidthMeters(road.preset)) : road.points;
    return band.width > 0 ? <polyline data-road-axis-highlight={axis.toLowerCase()} fill="none" key={`${road.id}-${axis}`} points={polylineValue(offsetPolyline(points, -band.center))} stroke={roadSurfaceForPreset(road.preset)} strokeLinecap="butt" strokeLinejoin="round" strokeWidth={band.width} /> : null;
  });
}

const polylineValue = (points: Point[]) => points.map((point) => `${svgNumber(point.x)},${svgNumber(point.y)}`).join(" ");

function roadDebugOffsets(preset: RoadPresetData) {
  const laneWidth = LANE_WIDTHS[preset.category];
  const width = roadPresetWidthMeters(preset);
  const leftSidewalkWidth = preset.sidewalkLeft ? 1.8 : 0;
  const leftCycleWidth = preset.cycleTrackLeft ? 1.5 : 0;
  const leftCycleSetback = preset.category === "RURAL" && preset.cycleTrackLeft ? 1 : 0;
  const safety = preset.motorway ? 0.75 : 0;
  const backwardEmergency = preset.motorway && preset.lanesBackward > 0 ? 2.5 : 0;
  const median = preset.divided && preset.lanesBackward > 0 && preset.lanesForward > 0 ? preset.medianWidth : 0;
  const backwardStart = -width / 2 + leftSidewalkWidth + leftCycleWidth + leftCycleSetback + safety + backwardEmergency;
  const forwardStart = backwardStart + preset.lanesBackward * laneWidth + median;
  return {
    vehicles: [
      ...Array.from({ length: preset.lanesBackward }, (_, index) => ({ direction: "BACKWARD" as const, lane: index, offset: backwardStart + (index + 0.5) * laneWidth })),
      ...Array.from({ length: preset.lanesForward }, (_, index) => ({ direction: "FORWARD" as const, lane: index, offset: forwardStart + (index + 0.5) * laneWidth })),
    ],
    pedestrians: [
      ...(preset.sidewalkLeft ? [-width / 2 + 0.9] : []),
      ...(preset.category === "PEDESTRIAN" ? [0] : []),
      ...(preset.sidewalkRight ? [width / 2 - 0.9] : []),
    ],
  };
}

type VehicleIntersectionArm = {
  away: Point;
  direction: RoadAxisDirection;
  endpoint: Point;
  lane: number;
  offset: number;
  road: RoadSegmentData;
  role: "INCOMING" | "OUTGOING";
};

function vehicleIntersectionArms(intersection: RoadIntersection, roads: RoadSegmentData[]): VehicleIntersectionArm[] {
  const arms = intersection.roadIds.flatMap((id) => {
    const road = roads.find((candidate) => candidate.id === id);
    if (!road || road.preset.category === "PEDESTRIAN") return [];
    const debugLanes = roadDebugOffsets(road.preset).vehicles;
    const armLength = Math.max(8, roadPresetWidthMeters(road.preset) * 1.25);
    return road.points.slice(1).flatMap((end, index) => {
      const start = road.points[index];
      const delta = { x: end.x - start.x, y: end.y - start.y };
      const lengthSquared = delta.x * delta.x + delta.y * delta.y;
      if (!lengthSquared) return [];
      const ratio = ((intersection.point.x - start.x) * delta.x + (intersection.point.y - start.y) * delta.y) / lengthSquared;
      const projected = { x: start.x + delta.x * ratio, y: start.y + delta.y * ratio };
      if (ratio < -0.000001 || ratio > 1.000001 || distanceBetween(projected, intersection.point) > 0.001) return [];
      const length = Math.sqrt(lengthSquared);
      const unit = { x: delta.x / length, y: delta.y / length };
      const normal = { x: -unit.y, y: unit.x };
      const sides = [
        ...(ratio > 0.000001 ? [{ away: { x: -unit.x, y: -unit.y }, forwardRole: "INCOMING" as const }] : []),
        ...(ratio < 0.999999 ? [{ away: unit, forwardRole: "OUTGOING" as const }] : []),
      ];
      return sides.flatMap(({ away, forwardRole }) => debugLanes.map(({ direction, lane, offset }) => {
        const role = direction === "FORWARD" ? forwardRole : forwardRole === "INCOMING" ? "OUTGOING" : "INCOMING";
        const lanePoint = { x: intersection.point.x + normal.x * offset, y: intersection.point.y + normal.y * offset };
        return { away, direction, endpoint: { x: lanePoint.x + away.x * armLength, y: lanePoint.y + away.y * armLength }, lane, offset, road, role };
      }));
    });
  });
  const unique = new Map<string, VehicleIntersectionArm>();
  arms.forEach((arm) => {
    const angle = Math.round(Math.atan2(arm.away.y, arm.away.x) * 100_000);
    unique.set(`${arm.road.id}:${arm.direction}:${arm.lane}:${arm.role}:${angle}`, arm);
  });
  return [...unique.values()];
}

function compatibleVehicleTurns(intersection: RoadIntersection, roads: RoadSegmentData[]) {
  const arms = vehicleIntersectionArms(intersection, roads);
  const incoming = arms.filter((arm) => arm.role === "INCOMING");
  const outgoing = arms.filter((arm) => arm.role === "OUTGOING");
  return incoming.flatMap((source) => outgoing.flatMap((target) => {
    const sameApproach = source.away.x * target.away.x + source.away.y * target.away.y > 0.999;
    return sameApproach ? [] : [{ source, target }];
  }));
}

type IntersectionDirection = { angle: number; arms: Point[]; road: RoadSegmentData; unit: Point };

function intersectionDirections(intersection: RoadIntersection, roads: RoadSegmentData[]): IntersectionDirection[] {
  const directions = intersection.roadIds.flatMap((id) => {
    const road = roads.find((candidate) => candidate.id === id)!;
    return road.points.slice(1).flatMap((end, index) => {
      const start = road.points[index];
      const delta = { x: end.x - start.x, y: end.y - start.y };
      const lengthSquared = delta.x * delta.x + delta.y * delta.y;
      if (!lengthSquared) return [];
      const ratio = ((intersection.point.x - start.x) * delta.x + (intersection.point.y - start.y) * delta.y) / lengthSquared;
      const projected = { x: start.x + delta.x * ratio, y: start.y + delta.y * ratio };
      if (ratio < -0.000001 || ratio > 1.000001 || Math.hypot(projected.x - intersection.point.x, projected.y - intersection.point.y) > 0.001) return [];
      const length = Math.sqrt(lengthSquared);
      const unit = { x: delta.x / length, y: delta.y / length };
      const arms = [
        ...(ratio > 0.000001 ? [{ x: -unit.x, y: -unit.y }] : []),
        ...(ratio < 0.999999 ? [unit] : []),
      ];
      return [{ angle: Math.atan2(unit.y, unit.x) * 180 / Math.PI, arms, road, unit }];
    });
  });
  const unique = new Map<number, IntersectionDirection>();
  directions.forEach((direction) => {
    const key = Math.round(((direction.angle % 180) + 180) % 180 * 100);
    const current = unique.get(key);
    unique.set(key, current ? { ...current, arms: [...current.arms, ...direction.arms] } : direction);
  });
  const merged: IntersectionDirection[] = [];
  [...unique.values()].forEach((direction) => {
    const directionAxis = positiveModulo(Math.atan2(direction.unit.y, direction.unit.x), Math.PI);
    const continuation = merged.find((candidate) => {
      const candidateAxis = positiveModulo(Math.atan2(candidate.unit.y, candidate.unit.x), Math.PI);
      const difference = Math.abs(directionAxis - candidateAxis);
      const axisDifference = Math.min(difference, Math.PI - difference);
      return candidate.road.preset.id === direction.road.preset.id && axisDifference <= Math.PI / 12;
    });
    if (!continuation) {
      merged.push(direction);
      return;
    }
    const alignment = Math.sign(continuation.unit.x * direction.unit.x + continuation.unit.y * direction.unit.y);
    const combined = {
      x: continuation.unit.x + direction.unit.x * alignment,
      y: continuation.unit.y + direction.unit.y * alignment,
    };
    const length = Math.hypot(combined.x, combined.y);
    continuation.unit = { x: combined.x / length, y: combined.y / length };
    continuation.angle = Math.atan2(continuation.unit.y, continuation.unit.x) * 180 / Math.PI;
    continuation.arms = [...continuation.arms, ...direction.arms];
  });
  return merged;
}

type CrosswalkDescriptor = { active: boolean; center: Point; pedestrianWidth: number; source: IntersectionDirection; target: IntersectionDirection };
type CrosswalkGeometry = CrosswalkDescriptor & { halfCrossing: number; stripeCount: number; stripeStep: number };

function crosswalkDescriptors(intersection: RoadIntersection, directions: IntersectionDirection[]): CrosswalkDescriptor[] {
  return directions.flatMap((source) => {
    const pedestrianOffsets = roadDebugOffsets(source.road.preset).pedestrians;
    return pedestrianOffsets.flatMap((offset) => {
      const normal = { x: -source.unit.y, y: source.unit.x };
      const sidewalkPoint = { x: intersection.point.x - normal.x * offset, y: intersection.point.y - normal.y * offset };
      const pedestrianWidth = source.road.preset.category === "PEDESTRIAN" ? roadPresetWidthMeters(source.road.preset) : 1.8;
      return directions
        .filter((target) => target.road.preset.category !== "PEDESTRIAN" && Math.abs(source.unit.x * target.unit.y - source.unit.y * target.unit.x) > 0.1)
        .map((target) => {
          const crossing = source.unit.x * target.unit.y - source.unit.y * target.unit.x;
          const toIntersection = { x: intersection.point.x - sidewalkPoint.x, y: intersection.point.y - sidewalkPoint.y };
          const distanceAlongSidewalk = (toIntersection.x * target.unit.y - toIntersection.y * target.unit.x) / crossing;
          const center = {
            x: sidewalkPoint.x + source.unit.x * distanceAlongSidewalk,
            y: sidewalkPoint.y + source.unit.y * distanceAlongSidewalk,
          };
          const towardCenter = { x: center.x - intersection.point.x, y: center.y - intersection.point.y };
          const active = source.road.preset.category === "PEDESTRIAN"
            ? target.arms.length > 0
            : target.arms.some((arm) => arm.x * towardCenter.x + arm.y * towardCenter.y > 0.000001);
          return { active, center, pedestrianWidth, source, target };
        });
    });
  });
}

function crosswalkGeometry(descriptor: CrosswalkDescriptor): CrosswalkGeometry {
  const { source, target } = descriptor;
  const targetRoadwayWidth = curbToCurbWidth(target.road.preset);
  const crossingFactor = Math.max(0.5, Math.abs(source.unit.x * target.unit.y - source.unit.y * target.unit.x));
  const crossingLength = targetRoadwayWidth / crossingFactor;
  const stripeCount = Math.max(2, Math.floor(crossingLength / 0.8));
  return {
    ...descriptor,
    halfCrossing: crossingLength / 2,
    stripeCount,
    stripeStep: crossingLength / stripeCount,
  };
}

function corridorPolygon(center: Point, direction: IntersectionDirection, length: number, width: number): Point[] {
  const halfLength = length / 2;
  const halfWidth = width / 2;
  const normal = { x: -direction.unit.y, y: direction.unit.x };
  return [
    { x: center.x - direction.unit.x * halfLength - normal.x * halfWidth, y: center.y - direction.unit.y * halfLength - normal.y * halfWidth },
    { x: center.x + direction.unit.x * halfLength - normal.x * halfWidth, y: center.y + direction.unit.y * halfLength - normal.y * halfWidth },
    { x: center.x + direction.unit.x * halfLength + normal.x * halfWidth, y: center.y + direction.unit.y * halfLength + normal.y * halfWidth },
    { x: center.x - direction.unit.x * halfLength + normal.x * halfWidth, y: center.y - direction.unit.y * halfLength + normal.y * halfWidth },
  ];
}

type IntersectionArm = { direction: IntersectionDirection; unit: Point };

const crossProduct = (first: Point, second: Point) => first.x * second.y - first.y * second.x;

function offsetLineIntersection(center: Point, first: IntersectionArm, firstOffset: Point, second: IntersectionArm, secondOffset: Point) {
  const firstBase = { x: center.x + firstOffset.x, y: center.y + firstOffset.y };
  const secondBase = { x: center.x + secondOffset.x, y: center.y + secondOffset.y };
  const denominator = crossProduct(first.unit, second.unit);
  const delta = { x: secondBase.x - firstBase.x, y: secondBase.y - firstBase.y };
  const firstDistance = crossProduct(delta, second.unit) / denominator;
  const secondDistance = crossProduct(delta, first.unit) / denominator;
  return {
    firstDistance,
    point: {
      x: firstBase.x + first.unit.x * firstDistance,
      y: firstBase.y + first.unit.y * firstDistance,
    },
    secondDistance,
  };
}

function sidewalkOnArmSide(arm: IntersectionArm, side: "left" | "right") {
  const aligned = arm.unit.x * arm.direction.unit.x + arm.unit.y * arm.direction.unit.y > 0;
  if (side === "left") return aligned ? arm.direction.road.preset.sidewalkLeft : arm.direction.road.preset.sidewalkRight;
  return aligned ? arm.direction.road.preset.sidewalkRight : arm.direction.road.preset.sidewalkLeft;
}

type IntersectionSidewalkCorner = {
  d: string;
  profile: "circular-bezier" | "obtuse-bezier";
  radius: number;
  surfaceD: string;
};

function intersectionSidewalkCorners(point: Point, directions: IntersectionDirection[]): IntersectionSidewalkCorner[] {
  const uniqueArms = new Map<number, IntersectionArm>();
  directions.forEach((direction) => direction.arms.forEach((unit) => {
    const angle = Math.atan2(unit.y, unit.x);
    uniqueArms.set(Math.round(angle * 100_000), { direction, unit });
  }));
  const arms = [...uniqueArms.values()].sort((first, second) => Math.atan2(first.unit.y, first.unit.x) - Math.atan2(second.unit.y, second.unit.x));
  return arms.flatMap<IntersectionSidewalkCorner>((first, index) => {
    const second = arms[(index + 1) % arms.length];
    const firstAngle = Math.atan2(first.unit.y, first.unit.x);
    const secondAngle = Math.atan2(second.unit.y, second.unit.x);
    const angle = positiveModulo(secondAngle - firstAngle, Math.PI * 2);
    if (angle < 0.1 || angle >= Math.PI - 0.01 || !sidewalkOnArmSide(first, "left") || !sidewalkOnArmSide(second, "right")) return [];

    const firstLeft = { x: -first.unit.y, y: first.unit.x };
    const secondRight = { x: second.unit.y, y: -second.unit.x };
    const firstOuter = roadPresetWidthMeters(first.direction.road.preset) / 2;
    const secondOuter = roadPresetWidthMeters(second.direction.road.preset) / 2;
    const sidewalkWidth = 1.8;
    const firstInner = firstOuter - sidewalkWidth;
    const secondInner = secondOuter - sidewalkWidth;
    const innerCorner = offsetLineIntersection(
      point,
      first,
      { x: firstLeft.x * firstInner, y: firstLeft.y * firstInner },
      second,
      { x: secondRight.x * secondInner, y: secondRight.y * secondInner },
    );
    const firstTangentIntersection = offsetLineIntersection(
      point,
      first,
      { x: firstLeft.x * firstInner, y: firstLeft.y * firstInner },
      second,
      { x: secondRight.x * secondOuter, y: secondRight.y * secondOuter },
    );
    const secondTangentIntersection = offsetLineIntersection(
      point,
      first,
      { x: firstLeft.x * firstOuter, y: firstLeft.y * firstOuter },
      second,
      { x: secondRight.x * secondInner, y: secondRight.y * secondInner },
    );
    const obtuseCorner = angle > Math.PI / 2 + 0.001;
    /* c8 ignore next -- acute adjacent arms point away from the junction, so their corner is normally ahead */
    if (!obtuseCorner && (innerCorner.firstDistance < -0.001 || innerCorner.secondDistance < -0.001)) return [];

    const firstTangentDistance = firstTangentIntersection.firstDistance - innerCorner.firstDistance;
    const secondTangentDistance = secondTangentIntersection.secondDistance - innerCorner.secondDistance;
    const tangentDistance = (firstTangentDistance + secondTangentDistance) / 2;
    const radius = tangentDistance * Math.tan(angle / 2);
    const curveAngle = Math.PI - angle;
    const controlDistance = obtuseCorner
      ? tangentDistance * 2 / 3
      : 4 / 3 * radius * Math.tan(curveAngle / 4);
    const firstTangent = firstTangentIntersection.point;
    const secondTangent = secondTangentIntersection.point;
    const firstControl = {
      x: firstTangent.x - first.unit.x * controlDistance,
      y: firstTangent.y - first.unit.y * controlDistance,
    };
    const secondControl = {
      x: secondTangent.x - second.unit.x * controlDistance,
      y: secondTangent.y - second.unit.y * controlDistance,
    };
    const innerCurve = `M${svgNumber(firstTangent.x)} ${svgNumber(firstTangent.y)}C${svgNumber(firstControl.x)} ${svgNumber(firstControl.y)} ${svgNumber(secondControl.x)} ${svgNumber(secondControl.y)} ${svgNumber(secondTangent.x)} ${svgNumber(secondTangent.y)}`;
    const surfaceD = `${innerCurve}L${svgNumber(point.x)} ${svgNumber(point.y)}Z`;
    if (obtuseCorner) {
      const sidewalkCenterOffset = sidewalkWidth / 2;
      const centerCorner = offsetLineIntersection(
        point,
        first,
        { x: firstLeft.x * (firstInner + sidewalkCenterOffset), y: firstLeft.y * (firstInner + sidewalkCenterOffset) },
        second,
        { x: secondRight.x * (secondInner + sidewalkCenterOffset), y: secondRight.y * (secondInner + sidewalkCenterOffset) },
      );
      const firstCenterTangent = {
        x: point.x + firstLeft.x * (firstInner + sidewalkCenterOffset) + first.unit.x * firstTangentIntersection.firstDistance,
        y: point.y + firstLeft.y * (firstInner + sidewalkCenterOffset) + first.unit.y * firstTangentIntersection.firstDistance,
      };
      const secondCenterTangent = {
        x: point.x + secondRight.x * (secondInner + sidewalkCenterOffset) + second.unit.x * secondTangentIntersection.secondDistance,
        y: point.y + secondRight.y * (secondInner + sidewalkCenterOffset) + second.unit.y * secondTangentIntersection.secondDistance,
      };
      const firstCenterControlDistance = (firstTangentIntersection.firstDistance - centerCorner.firstDistance) * 2 / 3;
      const secondCenterControlDistance = (secondTangentIntersection.secondDistance - centerCorner.secondDistance) * 2 / 3;
      const firstCenterControl = {
        x: firstCenterTangent.x - first.unit.x * firstCenterControlDistance,
        y: firstCenterTangent.y - first.unit.y * firstCenterControlDistance,
      };
      const secondCenterControl = {
        x: secondCenterTangent.x - second.unit.x * secondCenterControlDistance,
        y: secondCenterTangent.y - second.unit.y * secondCenterControlDistance,
      };
      return [{
        d: `M${svgNumber(firstCenterTangent.x)} ${svgNumber(firstCenterTangent.y)}C${svgNumber(firstCenterControl.x)} ${svgNumber(firstCenterControl.y)} ${svgNumber(secondCenterControl.x)} ${svgNumber(secondCenterControl.y)} ${svgNumber(secondCenterTangent.x)} ${svgNumber(secondCenterTangent.y)}`,
        profile: "obtuse-bezier",
        radius,
        surfaceD,
      }];
    }
    return [{
      d: surfaceD,
      profile: "circular-bezier",
      radius,
      surfaceD,
    }];
  });
}

function SidewalkCornerSurfaceLayer({ directions, point }: { directions: IntersectionDirection[]; point: Point }) {
  const intersectionSurface = roadSurfaceForPresets(...directions.map(({ road }) => road.preset));
  return intersectionSidewalkCorners(point, directions).map((corner, cornerIndex) => <path
      d={corner.surfaceD}
      data-road-sidewalk-corner="tangent-curve"
      data-road-sidewalk-corner-profile={corner.profile}
      data-road-sidewalk-corner-radius={svgNumber(corner.radius)}
      data-road-sidewalk-corner-surface="true"
      fill={intersectionSurface}
      key={`sidewalk-corner-surface-${cornerIndex}`}
    />);
}

function SidewalkCornerLayer({ directions, point }: { directions: IntersectionDirection[]; point: Point }) {
  return intersectionSidewalkCorners(point, directions).map((corner, cornerIndex) => corner.profile === "obtuse-bezier" ? <path
      d={corner.d}
      data-road-sidewalk-corner-stroke="tangent-curve"
      fill="none"
      filter={SIDEWALK_SURFACE_FILTER}
      key={`sidewalk-corner-${cornerIndex}`}
      stroke={SIDEWALK_SURFACE}
      strokeLinecap="butt"
      strokeWidth="1.8"
    /> : null);
}

function clippedPolygon(subject: Point[], clip: Point[]): Point[] {
  return clip.reduce((polygon, edgeStart, edgeIndex) => {
    const edgeEnd = clip[(edgeIndex + 1) % clip.length];
    const edge = { x: edgeEnd.x - edgeStart.x, y: edgeEnd.y - edgeStart.y };
    const inside = (point: Point) => edge.x * (point.y - edgeStart.y) - edge.y * (point.x - edgeStart.x) >= -0.000001;
    const intersection = (start: Point, end: Point) => {
      const movement = { x: end.x - start.x, y: end.y - start.y };
      const denominator = movement.x * edge.y - movement.y * edge.x;
      const ratio = ((edgeStart.x - start.x) * edge.y - (edgeStart.y - start.y) * edge.x) / denominator;
      return { x: start.x + movement.x * ratio, y: start.y + movement.y * ratio };
    };
    return polygon.flatMap((current, index) => {
      const previous = polygon[(index + polygon.length - 1) % polygon.length];
      const currentInside = inside(current);
      const previousInside = inside(previous);
      if (currentInside && previousInside) return [current];
      if (currentInside) return [intersection(previous, current), current];
      if (previousInside) return [intersection(previous, current)];
      return [];
    });
  }, subject);
}

function polygonPavingAxis(polygons: Point[][]) {
  const candidates = polygons.flatMap((polygon) => polygon.map((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    const delta = { x: next.x - point.x, y: next.y - point.y };
    const length = Math.hypot(delta.x, delta.y);
    /* c8 ignore next -- clipped intersection polygons do not contain zero-length edges */
    if (length < 0.001) return null;
    const unit = delta.x < -0.000001 || (Math.abs(delta.x) <= 0.000001 && delta.y < 0)
      ? { x: -delta.x / length, y: -delta.y / length }
      : { x: delta.x / length, y: delta.y / length };
    return { angle: Math.atan2(unit.y, unit.x), length, unit };
  }).filter((candidate): candidate is { angle: number; length: number; unit: Point } => candidate !== null));
  /* c8 ignore next -- a non-empty clipped polygon always supplies a valid edge */
  return candidates.sort((first, second) => second.length - first.length || first.angle - second.angle)[0]?.unit ?? { x: 1, y: 0 };
}

function IntersectionPaving({ id, opacity, polygons }: { id: string; opacity: string; polygons: Point[][] }) {
  const points = polygons.flat();
  if (!points.length) return null;
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const center = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  const extent = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + PAVING_STONE_WIDTH * 2;
  const axis = polygonPavingAxis(polygons);
  const pavingAxis = [
    { x: center.x - axis.x * extent, y: center.y - axis.y * extent },
    { x: center.x + axis.x * extent, y: center.y + axis.y * extent },
  ];
  const clipId = `road-intersection-paving-${id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  return <>
    <defs>
      <clipPath clipPathUnits="userSpaceOnUse" id={clipId}>
        {polygons.map((polygon, index) => <polygon key={index} points={polylineValue(polygon)} />)}
      </clipPath>
    </defs>
    <g clipPath={`url(#${clipId})`} data-road-feature="intersection-paving">
      <RoadAlignedPaving
        bands={[{ center: 0, key: "intersection-paving", opacity, width: extent * 2 }]}
        points={pavingAxis}
      />
    </g>
  </>;
}

function endpointTransitionArm(road: RoadSegmentData, point: Point) {
  const atStart = Math.hypot(road.points[0].x - point.x, road.points[0].y - point.y) < 0.001;
  const neighbour = atStart ? road.points[1] : road.points.at(-2)!;
  const endpoint = atStart ? road.points[0] : road.points.at(-1)!;
  const length = Math.hypot(neighbour.x - endpoint.x, neighbour.y - endpoint.y);
  return length > 0.001 ? { length, unit: { x: (neighbour.x - endpoint.x) / length, y: (neighbour.y - endpoint.y) / length } } : null;
}

function transitionBetweenSections(firstPoint: Point, firstUnit: Point, firstDistance: number, firstWidth: number, secondPoint: Point, secondUnit: Point, secondDistance: number, secondWidth: number): Point[] {
  const firstCenter = { x: firstPoint.x + firstUnit.x * firstDistance, y: firstPoint.y + firstUnit.y * firstDistance };
  const secondCenter = { x: secondPoint.x + secondUnit.x * secondDistance, y: secondPoint.y + secondUnit.y * secondDistance };
  const firstNormal = { x: -firstUnit.y, y: firstUnit.x };
  const secondNormal = { x: -secondUnit.y, y: secondUnit.x };
  return [
    { x: firstCenter.x + firstNormal.x * firstWidth / 2, y: firstCenter.y + firstNormal.y * firstWidth / 2 },
    { x: firstCenter.x - firstNormal.x * firstWidth / 2, y: firstCenter.y - firstNormal.y * firstWidth / 2 },
    { x: secondCenter.x + secondNormal.x * secondWidth / 2, y: secondCenter.y + secondNormal.y * secondWidth / 2 },
    { x: secondCenter.x - secondNormal.x * secondWidth / 2, y: secondCenter.y - secondNormal.y * secondWidth / 2 },
  ];
}

function transitionPolygon(point: Point, firstUnit: Point, firstDistance: number, firstWidth: number, secondUnit: Point, secondDistance: number, secondWidth: number): Point[] {
  return transitionBetweenSections(point, firstUnit, firstDistance, firstWidth, point, secondUnit, secondDistance, secondWidth);
}

function alignedTaperPolygon(endpoint: Point, awayUnit: Point, distance: number, backWidth: number, mouthWidth: number): Point[] {
  const backCenter = { x: endpoint.x + awayUnit.x * distance, y: endpoint.y + awayUnit.y * distance };
  const normal = { x: -awayUnit.y, y: awayUnit.x };
  return [
    { x: backCenter.x + normal.x * backWidth / 2, y: backCenter.y + normal.y * backWidth / 2 },
    { x: backCenter.x - normal.x * backWidth / 2, y: backCenter.y - normal.y * backWidth / 2 },
    { x: endpoint.x - normal.x * mouthWidth / 2, y: endpoint.y - normal.y * mouthWidth / 2 },
    { x: endpoint.x + normal.x * mouthWidth / 2, y: endpoint.y + normal.y * mouthWidth / 2 },
  ];
}

function roadwayWidth(preset: RoadPresetData) {
  const cycleCount = Number(preset.cycleTrackLeft) + Number(preset.cycleTrackRight);
  return roadPresetWidthMeters(preset)
    - (Number(preset.sidewalkLeft) + Number(preset.sidewalkRight)) * 1.8
    - cycleCount * 1.5
    - Number(preset.category === "RURAL") * cycleCount;
}

// Keeps cycle tracks inside the junction while preserving the outer sidewalk bands.
function curbToCurbWidth(preset: RoadPresetData) {
  return roadPresetWidthMeters(preset)
    - (Number(preset.sidewalkLeft) + Number(preset.sidewalkRight)) * 1.8;
}

export function RoadNetworkOverlay({ intersections, pedestrianDebug, roadDebug, roads }: { intersections: RoadIntersection[]; pedestrianDebug: boolean; roadDebug: boolean; roads: RoadSegmentData[] }) {
  const roundaboutBounds = roundaboutClearances(roads);
  const roundaboutIntersections = intersections.filter((intersection) => intersection.roadIds.some((id) => roads.find((road) => road.id === id)?.preset.id.endsWith("-roundabout")));
  const regularIntersections = intersections.filter((intersection) => !roundaboutIntersections.includes(intersection) && !roundaboutBounds.some((bounds) => distanceBetween(bounds.center, intersection.point) < bounds.radius + bounds.roadWidth));
  const pedestrianRoutingPaths = pedestrianDebug ? createPedestrianRoutingPaths(roads) : [];
  const explicitConnections = new Set(intersections.flatMap((intersection) => intersection.roadIds.flatMap((first, firstIndex) => intersection.roadIds.slice(firstIndex + 1).map((second) => [first, second].sort().join(":")))));
  const lateralContacts = roads.flatMap((source) => [source.points[0], source.points.at(-1)!].flatMap((endpoint, endpointIndex) => roads.flatMap((target) => {
    if (source.id === target.id || source.preset.id === target.preset.id || explicitConnections.has([source.id, target.id].sort().join(":"))) return [];
    const snap = nearestRoadSnap([target], endpoint, 0.01);
    if (!snap || distanceBetween(snap.point, endpoint) >= 0.001) return [];
    const sourceWidth = roadPresetWidthMeters(source.preset);
    const targetWidth = roadPresetWidthMeters(target.preset);
    if (snap.endpoint && (sourceWidth > targetWidth || (sourceWidth === targetWidth && source.id > target.id))) return [];
    const sourceArm = endpointTransitionArm(source, endpoint);
    if (!sourceArm) return [];
    const targetLength = Math.hypot(snap.tangent.x, snap.tangent.y);
    if (targetLength < 0.001) return [];
    return [{ endpoint, endpointIndex, snap, source, sourceArm, target }];
  })));
  return <>
    {lateralContacts.map(({ endpoint, endpointIndex, snap, source, sourceArm, target }) => {
      const sourceWidth = roadPresetWidthMeters(source.preset);
      const sourceRoadwayWidth = roadwayWidth(source.preset);
      const targetWidth = roadPresetWidthMeters(target.preset);
      const distance = Math.min(Math.max(sourceWidth, targetWidth) * 1.2, sourceArm.length * 0.45);
      const hasSidewalk = source.preset.sidewalkLeft || source.preset.sidewalkRight;
      const transitionSurface = roadSurfaceForPresets(source.preset, target.preset);
      if (snap.endpoint) {
        const targetTangentLength = Math.hypot(snap.tangent.x, snap.tangent.y);
        const targetNormal = { x: -snap.tangent.y / targetTangentLength, y: snap.tangent.x / targetTangentLength };
        const targetEndpoint = { x: snap.point.x - targetNormal.x * snap.lineOffset, y: snap.point.y - targetNormal.y * snap.lineOffset };
        const targetArm = endpointTransitionArm(target, targetEndpoint)!;
        const targetDistance = Math.min(Math.max(sourceWidth, targetWidth) * 1.2, targetArm.length * 0.45);
        const outer = transitionBetweenSections(endpoint, sourceArm.unit, distance, sourceWidth, targetEndpoint, targetArm.unit, targetDistance, targetWidth);
        const inner = transitionBetweenSections(endpoint, sourceArm.unit, distance, sourceRoadwayWidth, targetEndpoint, targetArm.unit, targetDistance, roadwayWidth(target.preset));
        const eitherSidewalk = hasSidewalk || target.preset.sidewalkLeft || target.preset.sidewalkRight;
        return <g data-road-lateral-transition="center" data-road-transition-offset={svgNumber(snap.lineOffset)} key={`lateral-transition-${source.id}-${endpointIndex}-${target.id}`}>
          <polygon fill={eitherSidewalk ? SIDEWALK_SURFACE : transitionSurface} points={polylineValue(outer)} />
          <polygon fill={transitionSurface} points={polylineValue(inner)} />
          <IntersectionPaving id={`lateral-center-${source.id}-${endpointIndex}-${target.id}`} opacity={roadPavingOpacityForPresets(source.preset, target.preset)} polygons={[inner]} />
        </g>;
      }
      const outer = alignedTaperPolygon(endpoint, sourceArm.unit, distance, sourceWidth, sourceRoadwayWidth);
      const inner = alignedTaperPolygon(endpoint, sourceArm.unit, distance, sourceRoadwayWidth, sourceRoadwayWidth);
      const targetTangentLength = Math.hypot(snap.tangent.x, snap.tangent.y);
      const targetNormal = { x: -snap.tangent.y / targetTangentLength, y: snap.tangent.x / targetTangentLength };
      const anchor = { x: snap.point.x - targetNormal.x * snap.lineOffset, y: snap.point.y - targetNormal.y * snap.lineOffset };
      return <g data-road-lateral-transition="true" key={`lateral-transition-${source.id}-${endpointIndex}-${target.id}`}>
        <polygon fill={hasSidewalk ? SIDEWALK_SURFACE : transitionSurface} points={polylineValue(outer)} />
        <polygon fill={transitionSurface} points={polylineValue(inner)} />
        <line data-road-lateral-connector="true" stroke={transitionSurface} strokeLinecap="round" strokeWidth={svgNumber(sourceRoadwayWidth)} x1={svgNumber(endpoint.x)} x2={svgNumber(anchor.x)} y1={svgNumber(endpoint.y)} y2={svgNumber(anchor.y)} />
        <IntersectionPaving id={`lateral-${source.id}-${endpointIndex}-${target.id}`} opacity={roadPavingOpacityForPresets(source.preset, target.preset)} polygons={[inner]} />
      </g>;
    })}
    {regularIntersections.filter((intersection) => intersection.degree === 2 && intersection.roadIds.length === 2).map((intersection, intersectionIndex) => {
      const connected = intersection.roadIds.map((id) => roads.find((road) => road.id === id)!);
      const [first, second] = connected;
      if (first.preset.category === "PEDESTRIAN" || second.preset.category === "PEDESTRIAN" || first.preset.id === second.preset.id) return null;
      const firstArm = endpointTransitionArm(first, intersection.point);
      const secondArm = endpointTransitionArm(second, intersection.point);
      if (!firstArm || !secondArm) return null;
      const firstWidth = roadPresetWidthMeters(first.preset);
      const secondWidth = roadPresetWidthMeters(second.preset);
      const desiredLength = Math.max(firstWidth, secondWidth) * 1.2;
      const firstDistance = Math.min(desiredLength, firstArm.length * 0.45);
      const secondDistance = Math.min(desiredLength, secondArm.length * 0.45);
      const outer = transitionPolygon(intersection.point, firstArm.unit, firstDistance, firstWidth, secondArm.unit, secondDistance, secondWidth);
      const inner = transitionPolygon(intersection.point, firstArm.unit, firstDistance, roadwayWidth(first.preset), secondArm.unit, secondDistance, roadwayWidth(second.preset));
      const hasSidewalk = first.preset.sidewalkLeft || first.preset.sidewalkRight || second.preset.sidewalkLeft || second.preset.sidewalkRight;
      const transitionSurface = roadSurfaceForPresets(first.preset, second.preset);
      return <g data-road-transition="true" key={`road-transition-${intersectionIndex}`}>
        <polygon data-road-transition-outer="true" fill={hasSidewalk ? SIDEWALK_SURFACE : transitionSurface} points={polylineValue(outer)} />
        <polygon data-road-transition-surface="true" fill={transitionSurface} points={polylineValue(inner)} />
        <IntersectionPaving id={`transition-${intersectionIndex}`} opacity={roadPavingOpacityForPresets(first.preset, second.preset)} polygons={[inner]} />
      </g>;
    })}
    {regularIntersections.filter((intersection) => intersection.degree > 2).map((intersection, intersectionIndex) => {
      const directions = intersectionDirections(intersection, roads);
      const surfaceLength = Math.max(...directions.map(({ road }) => roadPresetWidthMeters(road.preset))) * 6;
      const contacts = directions.flatMap((first, firstIndex) => directions.slice(firstIndex + 1).flatMap((second, relativeSecondIndex) => {
        const cross = Math.abs(first.unit.x * second.unit.y - first.unit.y * second.unit.x);
        if (cross <= 0.1) return [];
        const secondIndex = firstIndex + relativeSecondIndex + 1;
        return [{
          first,
          key: `road-contact-${intersectionIndex}-${firstIndex}-${secondIndex}`,
          points: clippedPolygon(
            corridorPolygon(intersection.point, first, surfaceLength, curbToCurbWidth(first.road.preset)),
            corridorPolygon(intersection.point, second, surfaceLength, curbToCurbWidth(second.road.preset)),
          ),
          second,
        }];
      }));
      const intersectionPresets = intersection.roadIds.map((id) => roads.find((road) => road.id === id)!.preset);
      const intersectionSurface = roadSurfaceForPresets(...intersectionPresets);
      return <g data-road-intersection="patterned-surface" key={`road-intersection-surface-${intersectionIndex}`}>
        {contacts.map((contact) => <polygon
          data-road-intersection-surface="true"
          data-road-intersection-curb-boundary="true"
          data-road-intersection-outline-clearance="true"
          fill={intersectionSurface}
          key={contact.key}
          points={polylineValue(contact.points)}
          stroke={intersectionSurface}
          strokeLinejoin="round"
          strokeWidth={ROAD_OUTLINE_WIDTH}
        />)}
        <IntersectionPaving
          id={`junction-${intersectionIndex}-${svgNumber(intersection.point.x)}-${svgNumber(intersection.point.y)}`}
          opacity={roadPavingOpacityForPresets(...intersectionPresets)}
          polygons={contacts.map((contact) => contact.points)}
        />
        <SidewalkCornerSurfaceLayer directions={directions} point={intersection.point} />
        {!intersection.crosswalk ? <SidewalkCornerLayer directions={directions} point={intersection.point} /> : null}
      </g>;
    })}
    {regularIntersections.filter((intersection) => intersection.degree > 2 && intersection.crosswalk).flatMap((intersection, intersectionIndex) => {
      const directions = intersectionDirections(intersection, roads);
      const crossings = crosswalkDescriptors(intersection, directions).map(crosswalkGeometry);
      return <g data-road-crosswalk-junction="true" key={`crosswalk-junction-${intersectionIndex}`}>
        <g data-road-crosswalk-underlay="true" opacity={CROSSWALK_OPACITY}>
        {crossings.filter(({ active }) => active).map(({ center, halfCrossing, pedestrianWidth, source, target }, directionIndex) => {
          const halfBackground = halfCrossing + 0.18;
          return <line data-road-crosswalk-background="true" data-road-crosswalk-target={target.road.id} key={`crosswalk-background-${directionIndex}`} stroke={roadSurfaceForPreset(target.road.preset)} strokeLinecap="butt" strokeWidth={svgNumber(pedestrianWidth)} x1={svgNumber(center.x - source.unit.x * halfBackground)} x2={svgNumber(center.x + source.unit.x * halfBackground)} y1={svgNumber(center.y - source.unit.y * halfBackground)} y2={svgNumber(center.y + source.unit.y * halfBackground)} />;
        })}
        </g>
        <g data-road-crosswalk-markings="true" opacity={CROSSWALK_OPACITY}>
        {crossings.filter(({ active }) => active).map(({ center, halfCrossing, pedestrianWidth, source, stripeCount, stripeStep, target }, directionIndex) =>
          <g data-crosswalk-center={`${svgNumber(center.x)},${svgNumber(center.y)}`} data-crosswalk-width={svgNumber(pedestrianWidth)} data-road-crosswalk="true" key={`crosswalk-${directionIndex}`}>
            {Array.from({ length: stripeCount }, (_, stripe) => {
            const distance = -halfCrossing + (stripe + 0.5) * stripeStep;
            const stripeCenter = { x: center.x + source.unit.x * distance, y: center.y + source.unit.y * distance };
            const stripeHalfLength = pedestrianWidth / 2;
            return <line data-road-crosswalk-stripe="true" key={stripe} opacity="0.95" stroke={LANE_MARKING} strokeLinecap="butt" strokeWidth={svgNumber(stripeStep * 0.48)} x1={svgNumber(stripeCenter.x - target.unit.x * stripeHalfLength)} x2={svgNumber(stripeCenter.x + target.unit.x * stripeHalfLength)} y1={svgNumber(stripeCenter.y - target.unit.y * stripeHalfLength)} y2={svgNumber(stripeCenter.y + target.unit.y * stripeHalfLength)} />;
          })}
          </g>)}
        </g>
        <SidewalkCornerLayer directions={directions} point={intersection.point} />
      </g>;
    })}
    {roundaboutIntersections.flatMap((intersection, intersectionIndex) => {
      const roundabout = intersection.roadIds.map((id) => roads.find((road) => road.id === id)!).find((road) => road.preset.id.endsWith("-roundabout"))!;
      if (!roundabout.preset.sidewalkLeft) return [];
      const bounds = roundaboutBounds.find((clearance) => clearance.roadIds.includes(roundabout.id));
      if (!bounds) return [];
      const radialDelta = { x: intersection.point.x - bounds.center.x, y: intersection.point.y - bounds.center.y };
      const radialLength = Math.hypot(radialDelta.x, radialDelta.y);
      const radial = { x: radialDelta.x / radialLength, y: radialDelta.y / radialLength };
      const pedestrian = { x: -radial.y, y: radial.x };
      const outerOffset = roadPresetWidthMeters(roundabout.preset) / 2 - 0.9;
      return intersection.roadIds.flatMap((id, roadIndex) => {
        const target = roads.find((road) => road.id === id)!;
        if (target.preset.id.endsWith("-roundabout") || target.preset.category === "PEDESTRIAN") return [];
        const targetDirection = intersectionDirections({ ...intersection, roadIds: [target.id] }, roads)[0]!;
        const signedCrossing = targetDirection.unit.x * pedestrian.y - targetDirection.unit.y * pedestrian.x;
        if (Math.abs(signedCrossing) < 0.1) return [];
        const targetWidth = roadPresetWidthMeters(target.preset);
        const leftRoadwayOffset = -targetWidth / 2 + (target.preset.sidewalkLeft ? 1.8 : 0);
        const rightRoadwayOffset = targetWidth / 2 - (target.preset.sidewalkRight ? 1.8 : 0);
        const crossingPositions = [-leftRoadwayOffset / signedCrossing, -rightRoadwayOffset / signedCrossing].sort((first, second) => first - second);
        const outerRadius = radialLength + outerOffset;
        const crossingLength = crossingPositions[1] - crossingPositions[0];
        const stripeCount = Math.max(2, Math.floor(crossingLength / 0.8));
        const stripeStep = crossingLength / stripeCount;
        const arcPoint = (position: number, radius = outerRadius) => {
          const angle = position / outerRadius;
          return {
            x: bounds.center.x + (radial.x * Math.cos(angle) + pedestrian.x * Math.sin(angle)) * radius,
            y: bounds.center.y + (radial.y * Math.cos(angle) + pedestrian.y * Math.sin(angle)) * radius,
          };
        };
        const arcSampleCount = Math.max(3, stripeCount * 2 + 1);
        const arcPoints = Array.from({ length: arcSampleCount }, (_, index) => {
          const ratio = index / (arcSampleCount - 1);
          return arcPoint(crossingPositions[0] + crossingLength * ratio);
        });
        return <g data-road-roundabout-crosswalk="true" key={`roundabout-crosswalk-${intersectionIndex}-${roadIndex}`} opacity={CROSSWALK_OPACITY}>
          <path
            d={`M${polylineValue(arcPoints).replaceAll(" ", "L")}`}
            data-road-crosswalk-background="true"
            data-road-roundabout-crosswalk-path="sidewalk-arc"
            fill="none"
            stroke={roadSurfaceForPreset(roundabout.preset)}
            strokeLinecap="butt"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
          {Array.from({ length: stripeCount }, (_, stripe) => {
            const position = crossingPositions[0] + (stripe + 0.5) * stripeStep;
            const stripeStart = arcPoint(position, outerRadius - 0.9);
            const stripeEnd = arcPoint(position, outerRadius + 0.9);
            return <line data-road-crosswalk-stripe="true" key={stripe} stroke={LANE_MARKING} strokeLinecap="butt" strokeWidth={svgNumber(stripeStep * 0.48)} x1={svgNumber(stripeStart.x)} x2={svgNumber(stripeEnd.x)} y1={svgNumber(stripeStart.y)} y2={svgNumber(stripeEnd.y)} />;
          })}
        </g>;
      });
    })}
    {roads.map((road) => {
      const offsets = roadDebugOffsets(road.preset);
      return <g key={`debug-${road.id}`}>
        {roadDebug ? offsets.vehicles.map(({ direction, lane, offset }) => <polyline data-road-debug="vehicle" data-road-debug-direction={direction.toLowerCase()} data-road-debug-lane={lane} fill="none" key={`vehicle-${direction}-${lane}`} points={polylineValue(offsetPolyline(road.points, offset))} stroke="#fb923c" strokeDasharray="3 3" strokeWidth="0.65" />) : null}
      </g>;
    })}
    {pedestrianRoutingPaths.map((path) => <polyline
      data-road-debug={path.kind === "CROSSWALK" ? "pedestrian-crosswalk" : "pedestrian"}
      data-road-debug-path-kind={path.kind.toLowerCase().replaceAll("_", "-")}
      data-road-debug-road={path.roadId}
      fill="none"
      key={`pedestrian-path-${path.id}`}
      points={polylineValue(path.points)}
      stroke="#c084fc"
      strokeDasharray={path.kind === "CROSSWALK" ? "1.5 1.5" : "2.5 2.5"}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="0.65"
    />)}
    {roadDebug ? intersections.flatMap((intersection, intersectionIndex) => compatibleVehicleTurns(intersection, roads).map(({ source, target }, turnIndex) => {
      const targetNormal = { x: -target.away.y, y: target.away.x };
      const arrowBack = { x: target.endpoint.x - target.away.x * 2.4, y: target.endpoint.y - target.away.y * 2.4 };
      return <g data-road-debug="vehicle-junction" data-road-debug-source={`${source.road.id}:${source.direction.toLowerCase()}:${source.lane}`} data-road-debug-target={`${target.road.id}:${target.direction.toLowerCase()}:${target.lane}`} key={`vehicle-junction-${intersectionIndex}-${turnIndex}`}>
        <path d={`M${svgNumber(source.endpoint.x)} ${svgNumber(source.endpoint.y)}Q${svgNumber(intersection.point.x)} ${svgNumber(intersection.point.y)} ${svgNumber(target.endpoint.x)} ${svgNumber(target.endpoint.y)}`} fill="none" stroke="#34d399" strokeDasharray="2 2" strokeWidth="0.8" />
        <path d={`M${svgNumber(arrowBack.x + targetNormal.x * 1.4)} ${svgNumber(arrowBack.y + targetNormal.y * 1.4)}L${svgNumber(target.endpoint.x)} ${svgNumber(target.endpoint.y)}L${svgNumber(arrowBack.x - targetNormal.x * 1.4)} ${svgNumber(arrowBack.y - targetNormal.y * 1.4)}`} data-road-debug="vehicle-junction-arrow" fill="none" stroke="#34d399" strokeLinecap="round" strokeLinejoin="round" strokeWidth="0.8" />
      </g>;
    })) : null}
  </>;
}
