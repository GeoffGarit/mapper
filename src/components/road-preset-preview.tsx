import type { SVGProps } from "react";

import type { RoadPresetData } from "@/lib/road-presets";

const SIDEWALK_COLOR = "#EDE8D0";
const CYCLE_COLOR = "#10ac84";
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
  const surface = preset.category === "PEDESTRIAN" ? SIDEWALK_COLOR : "#374151";
  const medianColor = preset.medianType === "GRASS" ? "#4d7c0f" : preset.medianType === "PLANTED" ? "#166534" : "#78716c";

  return <svg {...svgProps} aria-hidden="true" className={className} data-road-preview={preset.id} fill="none" viewBox="0 0 64 84">
    {preset.sidewalkLeft ? <rect fill={SIDEWALK_COLOR} height="76" rx="2" width={leftSidewalkWidth} x={leftSidewalk} y="4" /> : null}
    {preset.sidewalkRight ? <rect fill={SIDEWALK_COLOR} height="76" rx="2" width={rightSidewalkWidth} x={rightSidewalk} y="4" /> : null}
    {preset.cycleTrackLeft ? <rect fill={CYCLE_COLOR} height="76" rx="2" width={leftCycleWidth} x={leftCycle} y="4" /> : null}
    {preset.cycleTrackRight ? <rect fill={CYCLE_COLOR} height="76" rx="2" width={rightCycleWidth} x={rightCycle} y="4" /> : null}
    {backwardWidth ? <rect fill={surface} height="80" rx="2" stroke="#94a3b8" width={backwardWidth + backwardEmergencyWidth} x={backwardCarriageStart} y="2" /> : null}
    {forwardWidth ? <rect fill={surface} height="80" rx="2" stroke="#94a3b8" width={forwardWidth + forwardEmergencyWidth} x={forwardStart} y="2" /> : null}
    {preset.divided && preset.medianType !== "NONE" ? <rect fill={medianColor} height="80" rx="1.5" width={medianWidth} x={medianStart} y="2" /> : null}
    {preset.motorway && backwardWidth ? <path d={`M${backwardStart} 4v76`} data-road-feature="emergency-lane" stroke="#f8fafc" strokeWidth="1" /> : null}
    {preset.motorway && forwardWidth ? <path d={`M${rightEmergencyStart} 4v76`} data-road-feature="emergency-lane" stroke="#f8fafc" strokeWidth="1" /> : null}
    {preset.motorway && backwardWidth ? <g data-barrier-clearance={BARRIER_CLEARANCE} data-road-feature="safety-barriers" strokeLinecap="round"><path d={`M${backwardCarriageStart - BARRIER_CLEARANCE} 3v78M${medianStart + BARRIER_CLEARANCE} 3v78`} stroke="#dbe4ee" strokeWidth="1.4" /><path d={`M${backwardCarriageStart - BARRIER_CLEARANCE} 3v78M${medianStart + BARRIER_CLEARANCE} 3v78`} stroke="#64748b" strokeDasharray="2 4" strokeWidth=".45" /></g> : null}
    {preset.motorway && forwardWidth ? <g data-barrier-clearance={BARRIER_CLEARANCE} data-road-feature="safety-barriers" strokeLinecap="round"><path d={`M${forwardStart - BARRIER_CLEARANCE} 3v78M${rightEmergencyStart + forwardEmergencyWidth + BARRIER_CLEARANCE} 3v78`} stroke="#dbe4ee" strokeWidth="1.4" /><path d={`M${forwardStart - BARRIER_CLEARANCE} 3v78M${rightEmergencyStart + forwardEmergencyWidth + BARRIER_CLEARANCE} 3v78`} stroke="#64748b" strokeDasharray="2 4" strokeWidth=".45" /></g> : null}
    {Array.from({ length: Math.max(0, preset.lanesBackward - 1) }, (_, index) => <path d={`M${backwardStart + (index + 1) * laneWidth} 5v74`} key={`back-${index}`} stroke="#f8fafc" strokeDasharray="5 4" strokeWidth=".8" />)}
    {Array.from({ length: Math.max(0, preset.lanesForward - 1) }, (_, index) => <path d={`M${forwardStart + (index + 1) * laneWidth} 5v74`} key={`forward-${index}`} stroke="#f8fafc" strokeDasharray="5 4" strokeWidth=".8" />)}
    {!preset.divided && backwardWidth && forwardWidth ? <path d={`M${medianStart} 3v78`} stroke="#f8fafc" strokeWidth="1.2" /> : null}
    {backwardWidth ? <path d={`M${backwardStart + backwardWidth / 2} 25v34m-3-5 3 5 3-5`} stroke={preset.category === "PEDESTRIAN" ? "#64748b" : "#f8fafc"} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" /> : null}
    {forwardWidth ? <path d={`M${forwardStart + forwardWidth / 2} 59V25m-3 5 3-5 3 5`} stroke={preset.category === "PEDESTRIAN" ? "#64748b" : "#f8fafc"} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" /> : null}
  </svg>;
}
