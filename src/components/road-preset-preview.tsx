import type { SVGProps } from "react";

import type { RoadPresetData } from "@/lib/road-presets";

const SIDEWALK_COLOR = "var(--map-road-sidewalk-surface-paint, var(--map-road-sidewalk, #EDE8D0))";
const CYCLE_COLOR = "var(--map-road-cycle-surface-paint, var(--map-road-cycle, #10ac84))";
const LANE_MARKING = "var(--map-road-lane-marking, #f8fafc)";
const LANE_MARKING_OPACITY = "var(--map-road-lane-marking-opacity, 1)";
const CENTER_LINE_OPACITY = "var(--map-road-center-line-opacity, 1)";
const MEDIAN_OPACITY = "var(--map-road-median-opacity, 1)";
const BARRIER_OPACITY = "var(--map-road-barrier-opacity, 1)";
const DIVIDED_ARROW_OPACITY = "var(--map-road-divided-arrow-opacity, 1)";
const BARRIER_CLEARANCE = 1.25;

export function RoadPresetPreview({ preset, className = "h-12 w-12", ...svgProps }: { preset: RoadPresetData; className?: string } & Omit<SVGProps<SVGSVGElement>, "children">) {
  const lanes = Math.max(1, preset.lanesForward + preset.lanesBackward);
  const leftSidewalkWidth = preset.sidewalkLeft ? 4 : 0;
  const rightSidewalkWidth = preset.sidewalkRight ? 4 : 0;
  const leftCycleWidth = preset.cycleTrackLeft ? 5 : 0;
  const rightCycleWidth = preset.cycleTrackRight ? 5 : 0;
  const leftCycleSetback = preset.cycleTrackLeft && preset.category === "RURAL" ? 2 : 0;
  const rightCycleSetback = preset.cycleTrackRight && preset.category === "RURAL" ? 2 : 0;
  const backwardEmergencyWidth = preset.motorway && preset.lanesBackward > 0 ? 4.5 : 0;
  const forwardEmergencyWidth = preset.motorway && preset.lanesForward > 0 ? 4.5 : 0;
  const hasBothDirections = preset.lanesBackward > 0 && preset.lanesForward > 0;
  const medianWidth = preset.divided && hasBothDirections ? Math.max(3, Math.min(10, preset.medianWidth)) : 0;
  const edgeWidth = leftSidewalkWidth + rightSidewalkWidth + leftCycleWidth + rightCycleWidth + leftCycleSetback * 2 + rightCycleSetback * 2;
  const available = 58 - edgeWidth - backwardEmergencyWidth - forwardEmergencyWidth - medianWidth;
  const laneWidth = Math.max(3.5, Math.min(7, available / lanes));
  const backwardWidth = preset.lanesBackward * laneWidth;
  const forwardWidth = preset.lanesForward * laneWidth;
  const contentWidth = edgeWidth + backwardEmergencyWidth + forwardEmergencyWidth + backwardWidth + forwardWidth + medianWidth;
  const start = (64 - contentWidth) / 2;
  const leftSidewalk = start;
  const leftCycle = leftSidewalk + leftSidewalkWidth + leftCycleSetback;
  const backwardCarriageStart = leftCycle + leftCycleWidth + leftCycleSetback;
  const backwardStart = backwardCarriageStart + backwardEmergencyWidth;
  const medianStart = backwardStart + backwardWidth;
  const forwardStart = medianStart + medianWidth;
  const rightEmergencyStart = forwardStart + forwardWidth;
  const rightCycle = rightEmergencyStart + forwardEmergencyWidth + rightCycleSetback;
  const rightSidewalk = rightCycle + rightCycleWidth + rightCycleSetback;
  const surface = preset.category === "PEDESTRIAN"
    ? "var(--map-road-pedestrian-surface-paint, var(--map-road-pedestrian, #EDE8D0))"
    : preset.motorway
      ? "var(--map-road-motorway-surface, var(--map-road-surface, #374151))"
      : preset.category === "RURAL"
        ? "var(--map-road-rural-surface-paint, var(--map-road-surface, #374151))"
        : "var(--map-road-urban-surface-paint, var(--map-road-surface, #374151))";
  const laneMarking = preset.motorway ? "var(--map-road-motorway-lane-marking, var(--map-road-lane-marking, #f8fafc))" : LANE_MARKING;
  const centerLine = preset.motorway ? "var(--map-road-motorway-center-line, var(--map-road-center-line, #f8fafc))" : "var(--map-road-center-line, #f8fafc)";
  const directionArrow = preset.motorway ? "var(--map-road-motorway-direction-arrow, var(--map-road-direction-arrow, #f8fafc))" : "var(--map-road-direction-arrow, #f8fafc)";
  const outline = preset.motorway ? "var(--map-road-motorway-outline, var(--map-road-outline, #94a3b8))" : "var(--map-road-outline, #94a3b8)";
  const surfaceFilter = preset.category === "PEDESTRIAN"
    ? "var(--map-road-pedestrian-surface-filter, none)"
    : preset.category === "RURAL"
      ? "var(--map-road-rural-surface-filter, none)"
      : "var(--map-road-urban-surface-filter, none)";
  const directionOpacity = hasBothDirections ? DIVIDED_ARROW_OPACITY : 1;
  const showDirections = preset.category !== "PEDESTRIAN" && (preset.divided || !hasBothDirections);
  const medianColor = preset.medianType === "GRASS" ? "var(--map-road-median-grass, #4d7c0f)" : preset.medianType === "PLANTED" ? "var(--map-road-median-planted, #166534)" : "var(--map-road-median-paved, #78716c)";

  return <svg {...svgProps} aria-hidden="true" className={className} data-road-preview={preset.id} fill="none" viewBox="0 0 64 84">
    {preset.sidewalkLeft ? <rect fill={SIDEWALK_COLOR} filter="var(--map-road-sidewalk-surface-filter, none)" height="76" rx="2" width={leftSidewalkWidth} x={leftSidewalk} y="4" /> : null}
    {preset.sidewalkRight ? <rect fill={SIDEWALK_COLOR} filter="var(--map-road-sidewalk-surface-filter, none)" height="76" rx="2" width={rightSidewalkWidth} x={rightSidewalk} y="4" /> : null}
    {preset.cycleTrackLeft ? <rect fill={CYCLE_COLOR} filter="var(--map-road-cycle-surface-filter, none)" height="76" rx="2" width={leftCycleWidth} x={leftCycle} y="4" /> : null}
    {preset.cycleTrackRight ? <rect fill={CYCLE_COLOR} filter="var(--map-road-cycle-surface-filter, none)" height="76" rx="2" width={rightCycleWidth} x={rightCycle} y="4" /> : null}
    {backwardWidth ? <rect fill={surface} filter={surfaceFilter} height="80" rx="2" stroke={outline} width={backwardWidth + backwardEmergencyWidth} x={backwardCarriageStart} y="2" /> : null}
    {forwardWidth ? <rect fill={surface} filter={surfaceFilter} height="80" rx="2" stroke={outline} width={forwardWidth + forwardEmergencyWidth} x={forwardStart} y="2" /> : null}
    {preset.divided && preset.medianType !== "NONE" ? <rect fill={medianColor} height="80" opacity={MEDIAN_OPACITY} rx="1.5" width={medianWidth} x={medianStart} y="2" /> : null}
    {preset.motorway && backwardWidth ? <path d={`M${backwardStart} 4v76`} data-road-feature="emergency-lane" opacity={LANE_MARKING_OPACITY} stroke={laneMarking} strokeWidth="1" /> : null}
    {preset.motorway && forwardWidth ? <path d={`M${rightEmergencyStart} 4v76`} data-road-feature="emergency-lane" opacity={LANE_MARKING_OPACITY} stroke={laneMarking} strokeWidth="1" /> : null}
    {preset.motorway && backwardWidth ? <g data-barrier-clearance={BARRIER_CLEARANCE} data-road-feature="safety-barriers" opacity={BARRIER_OPACITY} strokeLinecap="round"><path d={`M${backwardCarriageStart - BARRIER_CLEARANCE} 3v78M${medianStart + BARRIER_CLEARANCE} 3v78`} stroke="var(--map-road-barrier-inner, #dbe4ee)" strokeWidth="1.4" /><path d={`M${backwardCarriageStart - BARRIER_CLEARANCE} 3v78M${medianStart + BARRIER_CLEARANCE} 3v78`} stroke="var(--map-road-barrier-stripe, #64748b)" strokeDasharray="2 4" strokeWidth=".45" /></g> : null}
    {preset.motorway && forwardWidth ? <g data-barrier-clearance={BARRIER_CLEARANCE} data-road-feature="safety-barriers" opacity={BARRIER_OPACITY} strokeLinecap="round"><path d={`M${forwardStart - BARRIER_CLEARANCE} 3v78M${rightEmergencyStart + forwardEmergencyWidth + BARRIER_CLEARANCE} 3v78`} stroke="var(--map-road-barrier-inner, #dbe4ee)" strokeWidth="1.4" /><path d={`M${forwardStart - BARRIER_CLEARANCE} 3v78M${rightEmergencyStart + forwardEmergencyWidth + BARRIER_CLEARANCE} 3v78`} stroke="var(--map-road-barrier-stripe, #64748b)" strokeDasharray="2 4" strokeWidth=".45" /></g> : null}
    {Array.from({ length: Math.max(0, preset.lanesBackward - 1) }, (_, index) => <path d={`M${backwardStart + (index + 1) * laneWidth} 5v74`} key={`back-${index}`} opacity={LANE_MARKING_OPACITY} stroke={laneMarking} strokeDasharray="var(--map-road-lane-dash, 5 4)" strokeWidth=".8" />)}
    {Array.from({ length: Math.max(0, preset.lanesForward - 1) }, (_, index) => <path d={`M${forwardStart + (index + 1) * laneWidth} 5v74`} key={`forward-${index}`} opacity={LANE_MARKING_OPACITY} stroke={laneMarking} strokeDasharray="var(--map-road-lane-dash, 5 4)" strokeWidth=".8" />)}
    {!preset.divided && backwardWidth && forwardWidth ? <path d={`M${medianStart} 3v78`} opacity={CENTER_LINE_OPACITY} stroke={centerLine} strokeDasharray="var(--map-road-center-dash, 5 4)" strokeWidth="1.2" /> : null}
    {showDirections && backwardWidth ? <path d={`M${backwardStart + backwardWidth / 2} 25v34m-3-5 3 5 3-5`} opacity={directionOpacity} stroke={directionArrow} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" /> : null}
    {showDirections && forwardWidth ? <path d={`M${forwardStart + forwardWidth / 2} 59V25m-3 5 3-5 3 5`} opacity={directionOpacity} stroke={directionArrow} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" /> : null}
  </svg>;
}
