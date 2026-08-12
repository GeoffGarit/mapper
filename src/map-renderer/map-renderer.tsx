import { memo, type ReactNode } from "react";

import {
  mergeRoundaboutFragments,
  RoadNetworkOverlay,
  RoadRoundaboutMask,
  RoadSegmentLayer,
  RoadThemeDefs,
} from "@/components/road-segment-layer";
import { roadIntersections } from "@/lib/road-network";
import type {
  EraserStrokeData,
  MapAreaData,
  MapAreaKind,
  MapRendererScene,
  RoadSegmentData,
} from "@/map-renderer/contracts";

const rendererToken = (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "-");

export function mapRendererIds(rendererId: string) {
  const prefix = rendererToken(rendererId);
  return {
    forestFilter: `${prefix}-forest-final-outline`,
    reliefFilter: `${prefix}-relief-final-outline`,
    roadMask: `${prefix}-roundabout-clearance`,
    waterFilter: `${prefix}-water-final-outline`,
    eraserMask: (strokeId: string) => `${prefix}-eraser-mask-${rendererToken(strokeId)}`,
  };
}

function eraserTargetIds(stroke: EraserStrokeData, kind: MapAreaKind) {
  if (kind === "WATER") return stroke.waterAreaIds ?? [];
  if (kind === "FORESTS") return stroke.forestAreaIds ?? [];
  return stroke.reliefAreaIds ?? [];
}

export function MapAreaLayer({
  areas,
  erasers,
  fill,
  infoMode,
  kind,
  rendererId,
  selectedIds,
}: {
  areas: MapAreaData[];
  erasers: EraserStrokeData[];
  fill: string;
  infoMode: boolean;
  kind: MapAreaKind;
  rendererId: string;
  selectedIds: string[];
}) {
  const ids = mapRendererIds(rendererId);
  return areas.map((area) => {
    let renderedArea: ReactNode = <g data-selected={infoMode && selectedIds.includes(area.id)}>
      {area.points.length === 1 ? area.brushShape === "ROUND"
        ? <circle cx={area.points[0].x} cy={area.points[0].y} fill={fill} r={area.brushWidth / 2} />
        : <rect fill={fill} height={area.brushWidth} width={area.brushWidth} x={area.points[0].x - area.brushWidth / 2} y={area.points[0].y - area.brushWidth / 2} />
        : <polyline fill="none" points={area.points.map((point) => `${point.x},${point.y}`).join(" ")} stroke={fill} strokeLinecap={area.brushShape === "ROUND" ? "round" : "square"} strokeLinejoin="round" strokeWidth={area.brushWidth} />}
    </g>;
    const applicableErasers = erasers.filter((stroke) => eraserTargetIds(stroke, kind).includes(area.id));
    for (const stroke of applicableErasers) renderedArea = <g mask={`url(#${ids.eraserMask(stroke.id)})`}>{renderedArea}</g>;
    return <g data-area-id={area.id} key={area.id}>{renderedArea}</g>;
  });
}

function EraserMaskStrokes({ strokes }: { strokes: EraserStrokeData[] }) {
  return strokes.map((stroke) => stroke.points.length === 1 ? stroke.brushShape === "ROUND"
    ? <circle cx={stroke.points[0].x} cy={stroke.points[0].y} fill="black" key={stroke.id} r={stroke.brushWidth / 2} />
    : <rect fill="black" height={stroke.brushWidth} key={stroke.id} width={stroke.brushWidth} x={stroke.points[0].x - stroke.brushWidth / 2} y={stroke.points[0].y - stroke.brushWidth / 2} />
    : <polyline fill="none" key={stroke.id} points={stroke.points.map((point) => `${point.x},${point.y}`).join(" ")} stroke="black" strokeLinecap={stroke.brushShape === "ROUND" ? "round" : "square"} strokeLinejoin="round" strokeWidth={stroke.brushWidth} />);
}

export const MapRendererDefs = memo(function MapRendererDefs({
  rendererId,
  roundaboutContext,
  scale,
  scene,
}: {
  rendererId: string;
  roundaboutContext: RoadSegmentData[];
  scale: number;
  scene: MapRendererScene;
}) {
  const ids = mapRendererIds(rendererId);
  return <>
    <RoadThemeDefs />
    <filter colorInterpolationFilters="sRGB" height="200%" id={ids.forestFilter} width="200%" x="-50%" y="-50%">
      <feMorphology in="SourceAlpha" operator="dilate" radius={1.5 / scale} result="dilated" />
      <feComposite in="dilated" in2="SourceAlpha" operator="out" result="ring" />
      <feFlood floodColor="var(--map-forest-outline, #052e16)" result="color" />
      <feComposite in="color" in2="ring" operator="in" result="outline" />
      <feMerge><feMergeNode in="outline" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter colorInterpolationFilters="sRGB" height="200%" id={ids.waterFilter} width="200%" x="-50%" y="-50%">
      <feMorphology in="SourceAlpha" operator="dilate" radius={1.5 / scale} result="dilated" />
      <feComposite in="dilated" in2="SourceAlpha" operator="out" result="ring" />
      <feFlood floodColor="var(--map-water-outline, #0284c7)" result="color" />
      <feComposite in="color" in2="ring" operator="in" result="outline" />
      <feMerge><feMergeNode in="outline" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter colorInterpolationFilters="sRGB" height="200%" id={ids.reliefFilter} width="200%" x="-50%" y="-50%">
      <feMorphology in="SourceAlpha" operator="dilate" radius={1.5 / scale} result="dilated" />
      <feComposite in="dilated" in2="SourceAlpha" operator="out" result="ring" />
      <feFlood floodColor="var(--map-relief-outline, #78350f)" result="color" />
      <feComposite in="color" in2="ring" operator="in" result="outline" />
      <feMerge><feMergeNode in="outline" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    {scene.eraserStrokes.map((stroke) => <mask height="20000000" id={ids.eraserMask(stroke.id)} key={stroke.id} maskUnits="userSpaceOnUse" width="20000000" x="-10000000" y="-10000000">
      <rect fill="white" height="20000000" width="20000000" x="-10000000" y="-10000000" />
      <EraserMaskStrokes strokes={[stroke]} />
    </mask>)}
    <RoadRoundaboutMask id={ids.roadMask} roads={roundaboutContext} />
  </>;
});

export const MapRendererLayer = memo(function MapRendererLayer({
  pedestrianDebug,
  rendererId,
  roadDebug,
  scene,
}: {
  pedestrianDebug: boolean;
  rendererId: string;
  roadDebug: boolean;
  scene: MapRendererScene;
}) {
  const ids = mapRendererIds(rendererId);
  const networkRoads = mergeRoundaboutFragments(scene.roadSegments);
  const intersections = roadIntersections(networkRoads);
  return <g data-map-renderer-contract={scene.schemaVersion} data-map-renderer-id={rendererId}>
    <g filter={`url(#${ids.forestFilter})`}><MapAreaLayer areas={scene.forestAreas} erasers={scene.eraserStrokes} fill="var(--map-forest, #166534)" infoMode={false} kind="FORESTS" rendererId={rendererId} selectedIds={[]} /></g>
    <g filter={`url(#${ids.reliefFilter})`}><MapAreaLayer areas={scene.reliefAreas} erasers={scene.eraserStrokes} fill="var(--map-relief, #a16207)" infoMode={false} kind="RELIEF" rendererId={rendererId} selectedIds={[]} /></g>
    <g filter={`url(#${ids.waterFilter})`}><MapAreaLayer areas={scene.waterAreas} erasers={scene.eraserStrokes} fill="var(--map-water, #7dd3fc)" infoMode={false} kind="WATER" rendererId={rendererId} selectedIds={[]} /></g>
    <g mask={`url(#${ids.roadMask})`}>
      <RoadSegmentLayer roads={scene.roadSegments} />
      <RoadNetworkOverlay intersections={intersections} pedestrianDebug={pedestrianDebug} roadDebug={roadDebug} roads={networkRoads} />
    </g>
  </g>;
});
