import { distanceBetween, type Point } from "@/lib/map-viewport";
import { nearestRoadSnap, roadPolylineLength } from "@/lib/road-network";
import type { RoadIntersection } from "@/lib/road-network";
import { roadPresetWidthMeters, type RoadPresetData } from "@/lib/road-presets";

export type RoadDrawingMethod = "STRAIGHT" | "CURVE" | "MIXED";
export type RoadAxisDirection = "BACKWARD" | "FORWARD";

export type RoadSegmentData = {
  id: string;
  name: string;
  description: string;
  preset: RoadPresetData;
  speed: number;
  method: RoadDrawingMethod;
  points: Point[];
  sourceIds?: string[];
};

const ROAD_SURFACE = "#374151";
const SIDEWALK_SURFACE = "#EDE8D0";
const CYCLE_SURFACE = "#10ac84";
const LANE_WIDTHS = { PEDESTRIAN: 1.5, URBAN: 3, RURAL: 3.5 } as const;

function StraightBand({ axis, color, length, start, width }: { axis?: "backward" | "forward"; color: string; length: number; start: number; width: number }) {
  return <rect data-road-axis={axis} fill={color} height={length} width={width} x={start} y="0" />;
}

type RoadEndCapVisibility = { start: boolean; end: boolean };

function RoadEndCaps({ color, points, sidewalk, visibility, width }: { color: string; points: Point[]; sidewalk: boolean; visibility: RoadEndCapVisibility; width: number }) {
  const first = points[0];
  const last = points.at(-1)!;
  if (distanceBetween(first, last) < 0.001 || (!visibility.start && !visibility.end)) return null;
  const cap = (point: Point, key: "start" | "end") => <g data-road-end-cap={key} key={key}>
    <circle cx={point.x} cy={point.y} fill={color} r={width / 2} />
    {sidewalk ? <circle cx={point.x} cy={point.y} data-road-end-sidewalk="true" fill="none" r={Math.max(0, width / 2 - 0.9)} stroke={SIDEWALK_SURFACE} strokeWidth="1.8" /> : null}
  </g>;
  return <g data-road-end-treatment="global-semicircle">
    {visibility.start ? cap(first, "start") : null}
    {visibility.end ? cap(last, "end") : null}
  </g>;
}

function DirectionArrows({ direction, laneCount, laneStart, laneWidth, length }: { direction: "FORWARD" | "BACKWARD"; laneCount: number; laneStart: number; laneWidth: number; length: number }) {
  const repeatCount = Math.max(1, Math.floor(length / 45));
  return Array.from({ length: laneCount }, (_, lane) => Array.from({ length: repeatCount }, (__, index) => {
    const x = laneStart + (lane + 0.5) * laneWidth;
    const y = (index + 0.5) * length / repeatCount;
    const sign = direction === "FORWARD" ? 1 : -1;
    return <path d={`M${x} ${y - 1.6 * sign}v${3.2 * sign}m-0.7 ${-1 * sign} 0.7 ${1 * sign} 0.7 ${-1 * sign}`} data-road-feature="direction-arrow" fill="none" key={`${direction}-${lane}-${index}`} stroke="#f8fafc" strokeLinecap="round" strokeLinejoin="round" strokeWidth="0.35" />;
  }));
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
  const roadSurface = preset.category === "PEDESTRIAN" ? SIDEWALK_SURFACE : ROAD_SURFACE;
  const medianColor = preset.medianType === "GRASS" ? "#4d7c0f" : preset.medianType === "PLANTED" ? "#166534" : "#78716c";
  const showDirections = showArrows && preset.category !== "PEDESTRIAN" && (preset.divided || activeDirections === 1);

  return <g data-road-axis-count={preset.divided && activeDirections === 2 ? 2 : 1} data-road-piece="true" transform={`translate(${start.x} ${start.y}) rotate(${angle - 90})`}>
    <RoadEndCaps color={roadSurface} points={[{ x: 0, y: 0 }, { x: 0, y: length }]} sidewalk={preset.sidewalkLeft || preset.sidewalkRight} visibility={endCaps} width={width} />
    {preset.sidewalkLeft ? <StraightBand color={SIDEWALK_SURFACE} length={length} start={leftSidewalkStart} width={leftSidewalkWidth} /> : null}
    {preset.cycleTrackLeft ? <StraightBand color={CYCLE_SURFACE} length={length} start={leftCycleStart} width={leftCycleWidth} /> : null}
    {backwardWidth > 0 ? <StraightBand axis="backward" color={roadSurface} length={length} start={backwardEmergencyStart} width={backwardEmergencyWidth + backwardWidth} /> : null}
    {preset.divided && medianWidth > 0 && preset.medianType !== "NONE" ? <StraightBand color={medianColor} length={length} start={medianStart} width={medianWidth} /> : null}
    {forwardWidth > 0 ? <StraightBand axis="forward" color={roadSurface} length={length} start={forwardStart} width={forwardWidth + forwardEmergencyWidth} /> : null}
    {preset.cycleTrackRight ? <StraightBand color={CYCLE_SURFACE} length={length} start={rightCycleStart} width={rightCycleWidth} /> : null}
    {preset.sidewalkRight ? <StraightBand color={SIDEWALK_SURFACE} length={length} start={rightSidewalkStart} width={rightSidewalkWidth} /> : null}

    <>
      {Array.from({ length: Math.max(0, preset.lanesBackward - 1) }, (_, index) => <path d={`M${backwardStart + (index + 1) * laneWidth} 0v${length}`} key={`backward-lane-${index}`} stroke="#f8fafc" strokeDasharray="5 4" strokeWidth="0.45" />)}
      {Array.from({ length: Math.max(0, preset.lanesForward - 1) }, (_, index) => <path d={`M${forwardStart + (index + 1) * laneWidth} 0v${length}`} key={`forward-lane-${index}`} stroke="#f8fafc" strokeDasharray="5 4" strokeWidth="0.45" />)}
      {!preset.divided && backwardWidth > 0 && forwardWidth > 0 && preset.category !== "PEDESTRIAN" ? <path d={`M${medianStart} 0v${length}`} data-road-feature="center-line" stroke="#f8fafc" strokeDasharray="5 4" strokeWidth="0.6" /> : null}
      {backwardEmergencyWidth > 0 ? <path d={`M${backwardStart} 0v${length}`} data-road-feature="emergency-lane" stroke="#f8fafc" strokeWidth="0.55" /> : null}
      {forwardEmergencyWidth > 0 ? <path d={`M${forwardEmergencyStart} 0v${length}`} data-road-feature="emergency-lane" stroke="#f8fafc" strokeWidth="0.55" /> : null}
      {showDirections && preset.lanesBackward > 0 ? <DirectionArrows direction="BACKWARD" laneCount={preset.lanesBackward} laneStart={backwardStart} laneWidth={laneWidth} length={length} /> : null}
      {showDirections && preset.lanesForward > 0 ? <DirectionArrows direction="FORWARD" laneCount={preset.lanesForward} laneStart={forwardStart} laneWidth={laneWidth} length={length} /> : null}
      {preset.motorway && backwardWidth > 0 ? <g data-road-feature="safety-barriers"><path d={`M${backwardEmergencyStart - 0.35} 0v${length}M${medianStart + 0.35} 0v${length}`} stroke="#1e293b" strokeWidth="1.35" /><path d={`M${backwardEmergencyStart - 0.35} 0v${length}M${medianStart + 0.35} 0v${length}`} stroke="#cbd5e1" strokeWidth="0.75" /><path d={`M${backwardEmergencyStart - 0.35} 0v${length}M${medianStart + 0.35} 0v${length}`} stroke="#475569" strokeDasharray="0.35 2.3" strokeLinecap="round" strokeWidth="1.05" /></g> : null}
      {preset.motorway && forwardWidth > 0 ? <g data-road-feature="safety-barriers"><path d={`M${forwardStart - 0.35} 0v${length}M${forwardEmergencyStart + forwardEmergencyWidth + 0.35} 0v${length}`} stroke="#1e293b" strokeWidth="1.35" /><path d={`M${forwardStart - 0.35} 0v${length}M${forwardEmergencyStart + forwardEmergencyWidth + 0.35} 0v${length}`} stroke="#cbd5e1" strokeWidth="0.75" /><path d={`M${forwardStart - 0.35} 0v${length}M${forwardEmergencyStart + forwardEmergencyWidth + 0.35} 0v${length}`} stroke="#475569" strokeDasharray="0.35 2.3" strokeLinecap="round" strokeWidth="1.05" /></g> : null}
    </>
  </g>;
}

function pointAlongPolyline(points: Point[], target: number) {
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
  /* v8 ignore start -- arrow targets are always strictly inside a non-empty polyline */
  const end = points.at(-1)!;
  const before = points.at(-2)!;
  return { point: end, angle: Math.atan2(end.y - before.y, end.x - before.x) * 180 / Math.PI };
  /* v8 ignore stop */
}

function PolylineDirectionArrows({ direction, laneCount, laneStart, laneWidth, minimumRepeatCount = 1, points }: { direction: "FORWARD" | "BACKWARD"; laneCount: number; laneStart: number; laneWidth: number; minimumRepeatCount?: number; points: Point[] }) {
  return Array.from({ length: laneCount }, (_, lane) => {
    const lanePoints = offsetPolyline(points, -(laneStart + (lane + 0.5) * laneWidth));
    const length = roadPolylineLength(lanePoints);
    const repeatCount = Math.max(minimumRepeatCount, Math.floor(length / 45));
    return Array.from({ length: repeatCount }, (__, index) => {
      const sample = pointAlongPolyline(lanePoints, (index + 0.5) * length / repeatCount);
      const sign = direction === "FORWARD" ? 1 : -1;
      return <path d={`M0 ${-1.6 * sign}v${3.2 * sign}m-0.7 ${-1 * sign} 0.7 ${1 * sign} 0.7 ${-1 * sign}`} data-road-feature="direction-arrow" fill="none" key={`${direction}-${lane}-${index}`} stroke="#f8fafc" strokeLinecap="round" strokeLinejoin="round" strokeWidth="0.35" transform={`translate(${sample.point.x} ${sample.point.y}) rotate(${sample.angle - 90})`} />;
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
  const renderedPoints = roundedRoadPoints(road.points, width);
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
  const line = (offset: number) => polylineValue(offsetPolyline(renderedPoints, -offset));
  const band = (start: number, bandWidth: number, color: string, key: string, axis?: "backward" | "forward") => bandWidth > 0 ? <polyline data-road-axis={axis} data-road-band={key} fill="none" key={key} points={line(start + bandWidth / 2)} stroke={color} strokeLinecap="butt" strokeLinejoin="round" strokeWidth={bandWidth} /> : null;
  const barrier = (offset: number, key: string) => <g data-road-feature="safety-barriers" key={key}>
    <polyline fill="none" points={line(offset)} stroke="#1e293b" strokeLinejoin="round" strokeWidth="1.35" />
    <polyline fill="none" points={line(offset)} stroke="#cbd5e1" strokeLinejoin="round" strokeWidth="0.75" />
    <polyline fill="none" points={line(offset)} stroke="#475569" strokeDasharray="0.35 2.3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.05" />
  </g>;
  const medianColor = preset.medianType === "GRASS" ? "#4d7c0f" : preset.medianType === "PLANTED" ? "#166534" : "#78716c";
  const showDirections = preset.category !== "PEDESTRIAN" && (preset.divided || activeDirections === 1);
  return <g data-road-axis-count={preset.divided && activeDirections === 2 ? 2 : 1} data-road-continuous="true" data-road-render-point-count={renderedPoints.length}>
    <RoadEndCaps color={preset.category === "PEDESTRIAN" ? SIDEWALK_SURFACE : ROAD_SURFACE} points={renderedPoints} sidewalk={preset.sidewalkLeft || preset.sidewalkRight} visibility={endCaps} width={width} />
    {band(leftSidewalkStart, leftSidewalkWidth, SIDEWALK_SURFACE, "left-sidewalk")}
    {band(leftCycleStart, leftCycleWidth, CYCLE_SURFACE, "left-cycle")}
    {band(backwardEmergencyStart, backwardEmergency + backwardWidth, preset.category === "PEDESTRIAN" ? SIDEWALK_SURFACE : ROAD_SURFACE, "backward-road", "backward")}
    {preset.divided && preset.medianType !== "NONE" ? band(medianStart, medianWidth, medianColor, "median") : null}
    {band(forwardStart, forwardWidth + forwardEmergency, preset.category === "PEDESTRIAN" ? SIDEWALK_SURFACE : ROAD_SURFACE, "forward-road", "forward")}
    {band(rightCycleStart, rightCycleWidth, CYCLE_SURFACE, "right-cycle")}
    {band(rightSidewalkStart, rightSidewalkWidth, SIDEWALK_SURFACE, "right-sidewalk")}
    {Array.from({ length: Math.max(0, preset.lanesBackward - 1) }, (_, index) => <polyline fill="none" key={`backward-line-${index}`} points={line(backwardStart + (index + 1) * laneWidth)} stroke="#f8fafc" strokeDasharray="5 4" strokeWidth="0.45" />)}
    {Array.from({ length: Math.max(0, preset.lanesForward - 1) }, (_, index) => <polyline fill="none" key={`forward-line-${index}`} points={line(forwardStart + (index + 1) * laneWidth)} stroke="#f8fafc" strokeDasharray="5 4" strokeWidth="0.45" />)}
    {!preset.divided && backwardWidth > 0 && forwardWidth > 0 && preset.category !== "PEDESTRIAN" ? <polyline data-road-feature="center-line" fill="none" points={line(medianStart)} stroke="#f8fafc" strokeDasharray="5 4" strokeWidth="0.6" /> : null}
    {backwardEmergency > 0 ? <polyline data-road-feature="emergency-lane" fill="none" points={line(backwardStart)} stroke="#f8fafc" strokeWidth="0.55" /> : null}
    {forwardEmergency > 0 ? <polyline data-road-feature="emergency-lane" fill="none" points={line(forwardEmergencyStart)} stroke="#f8fafc" strokeWidth="0.55" /> : null}
    {showDirections && preset.lanesBackward > 0 ? <PolylineDirectionArrows direction="BACKWARD" laneCount={preset.lanesBackward} laneStart={backwardStart} laneWidth={laneWidth} points={renderedPoints} /> : null}
    {showDirections && preset.lanesForward > 0 ? <PolylineDirectionArrows direction="FORWARD" laneCount={preset.lanesForward} laneStart={forwardStart} laneWidth={laneWidth} minimumRepeatCount={preset.id.endsWith("-roundabout") ? 4 : 1} points={renderedPoints} /> : null}
    {preset.motorway && backwardWidth > 0 ? <>{barrier(backwardEmergencyStart - 0.35, "backward-outer-barrier")}{barrier(medianStart + 0.35, "backward-inner-barrier")}</> : null}
    {preset.motorway && forwardWidth > 0 ? <>{barrier(forwardStart - 0.35, "forward-inner-barrier")}{barrier(forwardEmergencyStart + forwardEmergency + 0.35, "forward-outer-barrier")}</> : null}
  </g>;
}

export function RoadSegmentGraphic({ endCaps = { start: true, end: true }, road, preview = false }: { endCaps?: RoadEndCapVisibility; road: RoadSegmentData; preview?: boolean }) {
  const length = roadPolylineLength(road.points);
  if (length < 0.01) return null;
  return <g data-road-id={road.id} data-road-length={length} data-road-preview={preview || undefined} data-road-segment-count={road.sourceIds?.length ?? 1} data-road-width={roadPresetWidthMeters(road.preset)} opacity={preview ? 0.72 : 1}>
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
  return <mask height="20000000" id={id} maskUnits="userSpaceOnUse" width="20000000" x="-10000000" y="-10000000">
    <rect fill="white" height="20000000" width="20000000" x="-10000000" y="-10000000" />
    {clearances.map((clearance) => <circle cx={clearance.center.x} cy={clearance.center.y} data-roundabout-clearance={clearance.id} fill="black" key={clearance.id} r={clearance.radius} />)}
  </mask>;
}

export function RoadSegmentLayer({ roads, roundaboutContext = roads }: { roads: RoadSegmentData[]; roundaboutContext?: RoadSegmentData[] }) {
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
}

function offsetPolyline(points: Point[], offset: number): Point[] {
  return points.map((point, index) => {
    const before = points[Math.max(0, index - 1)];
    const after = points[Math.min(points.length - 1, index + 1)];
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
    return band.width > 0 ? <polyline data-road-axis-highlight={axis.toLowerCase()} fill="none" key={`${road.id}-${axis}`} points={polylineValue(offsetPolyline(points, -band.center))} stroke={ROAD_SURFACE} strokeLinecap="butt" strokeLinejoin="round" strokeWidth={band.width} /> : null;
  });
}

const polylineValue = (points: Point[]) => points.map((point) => `${point.x},${point.y}`).join(" ");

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
      ...Array.from({ length: preset.lanesBackward }, (_, index) => backwardStart + (index + 0.5) * laneWidth),
      ...Array.from({ length: preset.lanesForward }, (_, index) => forwardStart + (index + 0.5) * laneWidth),
    ],
    pedestrians: [
      ...(preset.sidewalkLeft ? [-width / 2 + 0.9] : []),
      ...(preset.category === "PEDESTRIAN" ? [0] : []),
      ...(preset.sidewalkRight ? [width / 2 - 0.9] : []),
    ],
  };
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
  return [...unique.values()];
}

type CrosswalkDescriptor = { active: boolean; center: Point; pedestrianWidth: number; source: IntersectionDirection; target: IntersectionDirection };
type CrosswalkGeometry = CrosswalkDescriptor & { connectionLength: number; halfCrossing: number; stripeCount: number; stripeStep: number };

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
  const targetTotalWidth = roadPresetWidthMeters(target.road.preset);
  const targetRoadwayWidth = targetTotalWidth - Number(target.road.preset.sidewalkLeft) * 1.8 - Number(target.road.preset.sidewalkRight) * 1.8;
  const crossingFactor = Math.max(0.5, Math.abs(source.unit.x * target.unit.y - source.unit.y * target.unit.x));
  const crossingLength = targetRoadwayWidth / crossingFactor;
  const stripeCount = Math.max(2, Math.floor(crossingLength / 0.8));
  return {
    ...descriptor,
    connectionLength: targetTotalWidth / crossingFactor,
    halfCrossing: crossingLength / 2,
    stripeCount,
    stripeStep: crossingLength / stripeCount,
  };
}

function corridorPolygon(center: Point, direction: IntersectionDirection, length: number): Point[] {
  const halfLength = length / 2;
  const halfWidth = roadPresetWidthMeters(direction.road.preset) / 2;
  const normal = { x: -direction.unit.y, y: direction.unit.x };
  return [
    { x: center.x - direction.unit.x * halfLength - normal.x * halfWidth, y: center.y - direction.unit.y * halfLength - normal.y * halfWidth },
    { x: center.x + direction.unit.x * halfLength - normal.x * halfWidth, y: center.y + direction.unit.y * halfLength - normal.y * halfWidth },
    { x: center.x + direction.unit.x * halfLength + normal.x * halfWidth, y: center.y + direction.unit.y * halfLength + normal.y * halfWidth },
    { x: center.x - direction.unit.x * halfLength + normal.x * halfWidth, y: center.y - direction.unit.y * halfLength + normal.y * halfWidth },
  ];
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

export function RoadNetworkOverlay({ intersections, pedestrianDebug, roadDebug, roads }: { intersections: RoadIntersection[]; pedestrianDebug: boolean; roadDebug: boolean; roads: RoadSegmentData[] }) {
  const roundaboutBounds = roundaboutClearances(roads);
  const roundaboutIntersections = intersections.filter((intersection) => intersection.roadIds.some((id) => roads.find((road) => road.id === id)?.preset.id.endsWith("-roundabout")));
  const regularIntersections = intersections.filter((intersection) => !roundaboutIntersections.includes(intersection) && !roundaboutBounds.some((bounds) => distanceBetween(bounds.center, intersection.point) < bounds.radius + bounds.roadWidth));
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
      if (snap.endpoint) {
        const targetTangentLength = Math.hypot(snap.tangent.x, snap.tangent.y);
        const targetNormal = { x: -snap.tangent.y / targetTangentLength, y: snap.tangent.x / targetTangentLength };
        const targetEndpoint = { x: snap.point.x - targetNormal.x * snap.lineOffset, y: snap.point.y - targetNormal.y * snap.lineOffset };
        const targetArm = endpointTransitionArm(target, targetEndpoint)!;
        const targetDistance = Math.min(Math.max(sourceWidth, targetWidth) * 1.2, targetArm.length * 0.45);
        const outer = transitionBetweenSections(endpoint, sourceArm.unit, distance, sourceWidth, targetEndpoint, targetArm.unit, targetDistance, targetWidth);
        const inner = transitionBetweenSections(endpoint, sourceArm.unit, distance, sourceRoadwayWidth, targetEndpoint, targetArm.unit, targetDistance, roadwayWidth(target.preset));
        const eitherSidewalk = hasSidewalk || target.preset.sidewalkLeft || target.preset.sidewalkRight;
        return <g data-road-lateral-transition="center" data-road-transition-offset={snap.lineOffset} key={`lateral-transition-${source.id}-${endpointIndex}-${target.id}`}>
          <polygon fill={eitherSidewalk ? SIDEWALK_SURFACE : ROAD_SURFACE} points={polylineValue(outer)} />
          <polygon fill={ROAD_SURFACE} points={polylineValue(inner)} />
        </g>;
      }
      const outer = alignedTaperPolygon(endpoint, sourceArm.unit, distance, sourceWidth, sourceRoadwayWidth);
      const inner = alignedTaperPolygon(endpoint, sourceArm.unit, distance, sourceRoadwayWidth, sourceRoadwayWidth);
      const targetTangentLength = Math.hypot(snap.tangent.x, snap.tangent.y);
      const targetNormal = { x: -snap.tangent.y / targetTangentLength, y: snap.tangent.x / targetTangentLength };
      const anchor = { x: snap.point.x - targetNormal.x * snap.lineOffset, y: snap.point.y - targetNormal.y * snap.lineOffset };
      return <g data-road-lateral-transition="true" key={`lateral-transition-${source.id}-${endpointIndex}-${target.id}`}>
        <polygon fill={hasSidewalk ? SIDEWALK_SURFACE : ROAD_SURFACE} points={polylineValue(outer)} />
        <polygon fill={ROAD_SURFACE} points={polylineValue(inner)} />
        <line data-road-lateral-connector="true" stroke={ROAD_SURFACE} strokeLinecap="round" strokeWidth={sourceRoadwayWidth} x1={endpoint.x} x2={anchor.x} y1={endpoint.y} y2={anchor.y} />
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
      return <g data-road-transition="true" key={`road-transition-${intersectionIndex}`}>
        <polygon data-road-transition-outer="true" fill={hasSidewalk ? SIDEWALK_SURFACE : ROAD_SURFACE} points={polylineValue(outer)} />
        <polygon data-road-transition-surface="true" fill={ROAD_SURFACE} points={polylineValue(inner)} />
      </g>;
    })}
    {regularIntersections.filter((intersection) => intersection.degree > 2).flatMap((intersection, intersectionIndex) => {
      const directions = intersectionDirections(intersection, roads);
      const surfaceLength = Math.max(...directions.map(({ road }) => roadPresetWidthMeters(road.preset))) * 6;
      return directions.flatMap((first, firstIndex) => directions.slice(firstIndex + 1).map((second, relativeSecondIndex) => {
        const cross = Math.abs(first.unit.x * second.unit.y - first.unit.y * second.unit.x);
        if (cross <= 0.1) return null;
        const secondIndex = firstIndex + relativeSecondIndex + 1;
        const contact = clippedPolygon(corridorPolygon(intersection.point, first, surfaceLength), corridorPolygon(intersection.point, second, surfaceLength));
        return <polygon data-road-intersection-surface="true" fill={ROAD_SURFACE} key={`road-contact-${intersectionIndex}-${firstIndex}-${secondIndex}`} points={polylineValue(contact)} />;
      }));
    })}
    {regularIntersections.filter((intersection) => intersection.degree > 2 && intersection.crosswalk).flatMap((intersection, intersectionIndex) => {
      const directions = intersectionDirections(intersection, roads);
      const crossings = crosswalkDescriptors(intersection, directions).map(crosswalkGeometry);
      return <g data-road-crosswalk-junction="true" key={`crosswalk-junction-${intersectionIndex}`}>
        {crossings.map(({ active, center, connectionLength, pedestrianWidth, source }, directionIndex) => {
          const halfConnection = connectionLength / 2 + (active ? 0.16 : 0.42);
          const connectionWidth = pedestrianWidth + (active ? 0.08 : 0.28);
          return <line data-road-sidewalk-active={active} data-road-sidewalk-connection="true" key={`sidewalk-connection-${directionIndex}`} stroke={SIDEWALK_SURFACE} strokeLinecap="butt" strokeWidth={connectionWidth} x1={center.x - source.unit.x * halfConnection} x2={center.x + source.unit.x * halfConnection} y1={center.y - source.unit.y * halfConnection} y2={center.y + source.unit.y * halfConnection} />;
        })}
        {crossings.filter(({ active }) => active).map(({ center, connectionLength, pedestrianWidth, source }, directionIndex) => {
          const halfBackground = connectionLength / 2 + 0.18;
          return <line data-road-crosswalk-background="true" key={`crosswalk-background-${directionIndex}`} stroke={ROAD_SURFACE} strokeLinecap="butt" strokeWidth={pedestrianWidth + 0.16} x1={center.x - source.unit.x * halfBackground} x2={center.x + source.unit.x * halfBackground} y1={center.y - source.unit.y * halfBackground} y2={center.y + source.unit.y * halfBackground} />;
        })}
        {crossings.filter(({ active }) => active).map(({ center, halfCrossing, pedestrianWidth, source, stripeCount, stripeStep, target }, directionIndex) =>
          <g data-crosswalk-center={`${center.x},${center.y}`} data-crosswalk-width={pedestrianWidth} data-road-crosswalk="true" key={`crosswalk-${directionIndex}`}>
            {Array.from({ length: stripeCount }, (_, stripe) => {
            const distance = -halfCrossing + (stripe + 0.5) * stripeStep;
            const stripeCenter = { x: center.x + source.unit.x * distance, y: center.y + source.unit.y * distance };
            const stripeHalfLength = pedestrianWidth * 0.48;
            return <line data-road-crosswalk-stripe="true" key={stripe} opacity="0.95" stroke="#f8fafc" strokeLinecap="butt" strokeWidth={stripeStep * 0.48} x1={stripeCenter.x - target.unit.x * stripeHalfLength} x2={stripeCenter.x + target.unit.x * stripeHalfLength} y1={stripeCenter.y - target.unit.y * stripeHalfLength} y2={stripeCenter.y + target.unit.y * stripeHalfLength} />;
          })}
          </g>)}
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
      const outerSidewalkPoint = { x: intersection.point.x + radial.x * outerOffset, y: intersection.point.y + radial.y * outerOffset };
      return intersection.roadIds.flatMap((id, roadIndex) => {
        const target = roads.find((road) => road.id === id)!;
        if (target.preset.id.endsWith("-roundabout") || target.preset.category === "PEDESTRIAN") return [];
        const targetDirection = intersectionDirections({ ...intersection, roadIds: [target.id] }, roads)[0]!;
        const signedCrossing = targetDirection.unit.x * pedestrian.y - targetDirection.unit.y * pedestrian.x;
        if (Math.abs(signedCrossing) < 0.1) return [];
        const outerDelta = { x: outerSidewalkPoint.x - intersection.point.x, y: outerSidewalkPoint.y - intersection.point.y };
        const distanceAlongTarget = (outerDelta.x * pedestrian.y - outerDelta.y * pedestrian.x) / signedCrossing;
        const center = { x: intersection.point.x + targetDirection.unit.x * distanceAlongTarget, y: intersection.point.y + targetDirection.unit.y * distanceAlongTarget };
        const crossingFactor = Math.max(0.5, Math.abs(signedCrossing));
        const crossingLength = roadwayWidth(target.preset) / crossingFactor;
        const stripeCount = Math.max(2, Math.floor(crossingLength / 0.8));
        const stripeStep = crossingLength / stripeCount;
        return <g data-road-roundabout-crosswalk="true" key={`roundabout-crosswalk-${intersectionIndex}-${roadIndex}`}>
          <line data-road-roundabout-approach-clearance="true" stroke={ROAD_SURFACE} strokeLinecap="butt" strokeWidth={roadPresetWidthMeters(target.preset)} x1={intersection.point.x} x2={center.x} y1={intersection.point.y} y2={center.y} />
          <line data-road-crosswalk-background="true" stroke={ROAD_SURFACE} strokeLinecap="butt" strokeWidth="1.96" x1={center.x - pedestrian.x * (crossingLength / 2 + 0.18)} x2={center.x + pedestrian.x * (crossingLength / 2 + 0.18)} y1={center.y - pedestrian.y * (crossingLength / 2 + 0.18)} y2={center.y + pedestrian.y * (crossingLength / 2 + 0.18)} />
          {Array.from({ length: stripeCount }, (_, stripe) => {
            const position = -crossingLength / 2 + (stripe + 0.5) * stripeStep;
            const stripeCenter = { x: center.x + pedestrian.x * position, y: center.y + pedestrian.y * position };
            return <line data-road-crosswalk-stripe="true" key={stripe} stroke="#f8fafc" strokeLinecap="butt" strokeWidth={stripeStep * 0.48} x1={stripeCenter.x - targetDirection.unit.x * 0.86} x2={stripeCenter.x + targetDirection.unit.x * 0.86} y1={stripeCenter.y - targetDirection.unit.y * 0.86} y2={stripeCenter.y + targetDirection.unit.y * 0.86} />;
          })}
        </g>;
      });
    })}
    {roads.map((road) => {
      const offsets = roadDebugOffsets(road.preset);
      return <g key={`debug-${road.id}`}>
        {roadDebug ? offsets.vehicles.map((offset, index) => <polyline data-road-debug="vehicle" fill="none" key={`vehicle-${index}`} points={polylineValue(offsetPolyline(road.points, offset))} stroke="#fb923c" strokeDasharray="3 3" strokeWidth="0.65" />) : null}
        {pedestrianDebug ? offsets.pedestrians.map((offset, index) => <polyline data-road-debug="pedestrian" fill="none" key={`pedestrian-${index}`} points={polylineValue(offsetPolyline(road.points, offset))} stroke="#c084fc" strokeDasharray="2.5 2.5" strokeWidth="0.65" />) : null}
      </g>;
    })}
    {pedestrianDebug ? regularIntersections.filter((intersection) => intersection.degree > 2 && intersection.crosswalk).flatMap((intersection, intersectionIndex) => {
      const directions = intersectionDirections(intersection, roads);
      return crosswalkDescriptors(intersection, directions).filter(({ active }) => active).map(({ center, source, target }, directionIndex) => {
        const targetWidth = roadPresetWidthMeters(target.road.preset) - Number(target.road.preset.sidewalkLeft) * 1.8 - Number(target.road.preset.sidewalkRight) * 1.8;
        const halfWidth = targetWidth / Math.max(0.5, Math.abs(source.unit.x * target.unit.y - source.unit.y * target.unit.x)) / 2;
        return <path d={`M${center.x - source.unit.x * halfWidth} ${center.y - source.unit.y * halfWidth}L${center.x + source.unit.x * halfWidth} ${center.y + source.unit.y * halfWidth}`} data-road-debug="pedestrian-crosswalk" fill="none" key={`pedestrian-crosswalk-${intersectionIndex}-${directionIndex}`} stroke="#c084fc" strokeDasharray="1.5 1.5" strokeWidth="0.65" />;
      });
    }) : null}
  </>;
}
