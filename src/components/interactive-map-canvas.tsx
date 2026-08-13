"use client";

import {
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type WheelEvent as ReactWheelEvent,
  useRef,
  useEffect,
  useMemo,
  useState,
} from "react";

import { createEraserStrokeAction, createForestAreaAction, createReliefAreaAction, createRoadSegmentAction, createWaterAreaAction, deleteAllMapObjectsAction, deleteMapAreasAction, deleteRoadAxisAction, deleteRoadPresetAction, splitMapAreaAction, updateForestAreaAction, updateReliefAreaAction, updateRoadAxisAction, updateWaterAreaAction } from "@/app/actions/maps";
import { setGridVisibility, useGridVisibility } from "@/components/map-grid-toggle";
import { MapToolSidebar, type MapToolMode } from "@/components/map-tool-sidebar";
import { RoadPresetEditor } from "@/components/road-preset-editor";
import { RoadPresetPreview } from "@/components/road-preset-preview";
import {
  asRoundaboutPreset,
  BUILT_IN_MAP_THEMES,
  centerInteriorRoadSnap,
  connectedRoadAxisIds,
  createMapRendererScene,
  curvePoints,
  defaultRoundaboutInnerRadius,
  doubleTangentCurvePoints,
  mapRendererIds,
  MapAreaLayer,
  MapRendererDefs,
  MapRendererLayer,
  mapThemeStyle,
  mergeRoundaboutFragments,
  nearestRoadSnap,
  roadAxisAtPoint,
  roadContainsPoint,
  roadEndpointTangent,
  roadIntersections,
  roadPolylineLength,
  roadPresetWidthMeters,
  RoadSegmentGraphic,
  RoadSegmentLayer,
  roundaboutPoints,
  smoothFreehandPoints,
  type RoadSegmentData,
  type RoadSnapTarget,
  type MapTheme,
} from "@mapper/map-renderer";
import {
  createPedestrianRoutingPaths,
  findFastestPedestrianRouteThrough,
  findFastestRoadRouteThrough,
  nearestPedestrianPathLocation,
  nearestRoadRouteLocation,
  type RoadPedestrianRouteLocation,
  type RoadRouteLocation,
  type RoadRouteTravelMode,
} from "@mapper/road-routing";
import {
  clampZoom,
  distanceBetween,
  interpolateView,
  INITIAL_MAP_VIEW,
  midpoint,
  panView,
  parseCoordinate,
  scaleForZoom,
  type MapView,
  type Point,
  zoomViewAtPoint,
} from "@/lib/map-viewport";
import { connectedWaterAreaIds, screenToWorld, splitAreaByEraser, waterAreaContainsPoint, type BrushShape, type EraserScope, type EraserStrokeData, type WaterAreaData } from "@/lib/water-areas";
import { BUILT_IN_ROAD_PRESETS, ROAD_CATEGORY_LABELS, type RoadPresetCategory, type RoadPresetData } from "@/lib/road-presets";

type PinchGesture = {
  distance: number;
  midpoint: Point;
  view: MapView;
};

type AreaKind = "WATER" | "FORESTS" | "RELIEF";
type RoadDrawingMethod = "STRAIGHT" | "CURVE" | "STRAIGHT_CURVE" | "FREEHAND" | "ROUNDABOUT";
type RoadSnapMode = "NONE" | "GRID" | "ROADS";

const STRAIGHT_CURVE_SNAP_ANGLE = 8 * Math.PI / 180;
const ROAD_SNAP_SCREEN_RADIUS = 16;
const ROAD_GRID_SNAP_SCREEN_RADIUS = 10;
const ROAD_GRID_SIZE = 32;
const ROUTE_SNAP_SCREEN_RADIUS = 18;
const MAP_RENDERER_ID = "editor-map";
const MAP_RENDERER_IDS = mapRendererIds(MAP_RENDERER_ID);
const ROAD_DRAWING_SHORTCUTS: Record<string, RoadDrawingMethod> = { d: "STRAIGHT", c: "CURVE", a: "STRAIGHT_CURVE", m: "FREEHAND", o: "ROUNDABOUT" };
const ROAD_SNAP_SHORTCUTS: Record<string, RoadSnapMode> = { x: "NONE", g: "GRID", r: "ROADS" };

function routePointLabel(index: number) {
  return index < 26 ? String.fromCharCode(65 + index) : `P${index + 1}`;
}

function routeDurationLabel(durationSeconds: number) {
  if (durationSeconds < 60) return `${Math.max(1, Math.round(durationSeconds))} s`;
  return `${Math.round(durationSeconds / 60)} min`;
}

function straightCurvePoints(start: Point, end: Point, tangent?: Point): Point[] {
  if (!tangent) return [start, end];
  const delta = { x: end.x - start.x, y: end.y - start.y };
  const deltaLength = Math.hypot(delta.x, delta.y);
  const tangentLength = Math.hypot(tangent.x, tangent.y);
  const alignment = (delta.x * tangent.x + delta.y * tangent.y) / (deltaLength * tangentLength);
  return alignment >= Math.cos(STRAIGHT_CURVE_SNAP_ANGLE) ? [start, end] : curvePoints(start, end, tangent);
}

function ControlTooltip({ children }: { children: ReactNode }) {
  return <span className="pointer-events-none absolute bottom-[calc(100%+.5rem)] left-1/2 z-50 flex w-max max-w-64 -translate-x-1/2 items-center gap-2 rounded-lg border bg-surface px-2 py-1 text-xs font-medium text-ink opacity-0 shadow-xl transition group-hover:opacity-100 group-focus-visible:opacity-100" role="tooltip">{children}</span>;
}

function ShortcutTooltip({ children, shortcut }: { children: ReactNode; shortcut: string }) {
  return <ControlTooltip><span>{children}</span><kbd className="grid min-w-5 place-items-center rounded border border-white/20 bg-canvas px-1.5 py-0.5 font-mono text-[0.65rem] font-bold leading-none text-ink shadow-[inset_0_-1px_0_var(--line)]">{shortcut}</kbd></ControlTooltip>;
}

function RoadCategoryIcon({ category }: { category: RoadPresetCategory | "CUSTOM" }) {
  if (category === "PEDESTRIAN") return <svg aria-hidden="true" className="size-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="4.5" r="2" /><path d="m9 21 1.5-6 1.5-4 3 3 3.5 1M7 12l3.5-4 3.5 2 2-3M12 11l-3 4-3 5" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>;
  if (category === "URBAN") return <svg aria-hidden="true" className="size-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 21V9l6-3v15m0 0V3l8 3v15m0-9h4v9H3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" /><path d="M12 7h2m-2 4h2m-2 4h2M5.5 11h1M5.5 15h1" strokeLinecap="round" /></svg>;
  if (category === "RURAL") return <svg aria-hidden="true" className="size-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M2 15 7 8l3 4 3.5-6L22 17M3 21h18" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" /><path d="m9 21 2-7h2l2 7M11.5 17h1" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>;
  return <svg aria-hidden="true" className="size-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2m4 0h10M9 4v6m0 4v6m8-9v6" strokeLinecap="round" strokeWidth="1.8" /><circle cx="17" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>;
}

function RoadAxisPresetSelect({ disabled, initialPresetId, onChange, presets }: { disabled: boolean; initialPresetId: string; onChange: () => void; presets: RoadPresetData[] }) {
  const [selectedPresetId, setSelectedPresetId] = useState(initialPresetId);
  const selectedPreset = presets.find((preset) => preset.id === selectedPresetId)!;

  return <label className="grid gap-1 rounded-lg border bg-canvas px-2 py-1.5">
    <span className="font-bold text-muted">Type de voirie</span>
    <span className="flex min-w-0 items-center gap-2">
      <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-md border bg-surface" title={`Aperçu de ${selectedPreset.name}`}>
        <RoadPresetPreview className="h-8 w-6" preset={selectedPreset} />
      </span>
      <select
        aria-label="Type de voirie de l’axe"
        className="road-axis-preset-select h-9 min-w-0 flex-1 rounded-md border bg-surface px-2 text-ink outline-none focus:border-accent disabled:cursor-not-allowed disabled:opacity-70"
        disabled={disabled}
        name="presetId"
        onChange={(event) => {
          setSelectedPresetId(event.target.value);
          onChange();
        }}
        value={selectedPresetId}
      >
        {presets.map((preset) => <option className="bg-surface text-ink" key={preset.id} value={preset.id}>{preset.isCustom ? "Personnalisée" : ROAD_CATEGORY_LABELS[preset.category]} · {preset.name}</option>)}
      </select>
    </span>
  </label>;
}

function eraserTargetIds(stroke: EraserStrokeData, kind: AreaKind) {
  if (kind === "WATER") return stroke.waterAreaIds ?? [];
  if (kind === "FORESTS") return stroke.forestAreaIds ?? [];
  return stroke.reliefAreaIds ?? [];
}

export function InteractiveMapCanvas({
  canEdit = true,
  children,
  initialWaterAreas = [],
  initialForestAreas = [],
  initialEraserStrokes = [],
  initialReliefAreas = [],
  initialDefaultRoadPresets = BUILT_IN_ROAD_PRESETS,
  initialRoadPresets = [],
  initialRoadSegments = [],
  label,
  mapTheme = BUILT_IN_MAP_THEMES[0],
  mapThemeControl,
  mapId = "",
}: {
  canEdit?: boolean;
  children: ReactNode;
  initialWaterAreas?: WaterAreaData[];
  initialForestAreas?: WaterAreaData[];
  initialEraserStrokes?: EraserStrokeData[];
  initialReliefAreas?: WaterAreaData[];
  initialDefaultRoadPresets?: RoadPresetData[];
  initialRoadPresets?: RoadPresetData[];
  initialRoadSegments?: RoadSegmentData[];
  label: string;
  mapTheme?: MapTheme;
  mapThemeControl?: ReactNode;
  mapId?: string;
}) {
  const gridVisible = useGridVisibility();
  const [mobileReadOnly, setMobileReadOnly] = useState(false);
  const [view, setViewState] = useState<MapView>(INITIAL_MAP_VIEW);
  const [dragging, setDragging] = useState(false);
  const viewRef = useRef(view);
  const pointers = useRef(new Map<number, Point>());
  const lastPointer = useRef<Point | null>(null);
  const pinchGesture = useRef<PinchGesture | null>(null);
  const navigationClick = useRef<{ pointerId: number; screenPoint: Point } | null>(null);
  const animationFrame = useRef<number | null>(null);
  const viewRenderFrame = useRef<number | null>(null);
  const [coordinateError, setCoordinateError] = useState(false);
  const [toolMode, setToolMode] = useState<MapToolMode>("NAVIGATION");
  const [brushShape, setBrushShape] = useState<BrushShape>("ROUND");
  const [brushWidth, setBrushWidth] = useState(48);
  const [waterAreas, setWaterAreas] = useState(initialWaterAreas);
  const [forestAreas, setForestAreas] = useState(initialForestAreas);
  const [eraserStrokes, setEraserStrokes] = useState(initialEraserStrokes);
  const [reliefAreas, setReliefAreas] = useState(initialReliefAreas);
  const [activeStroke, setActiveStroke] = useState<Point[]>([]);
  const activeStrokeRef = useRef<Point[]>([]);
  const [pendingEraser, setPendingEraser] = useState<EraserStrokeData | null>(null);
  const [brushPosition, setBrushPosition] = useState<Point | null>(null);
  const [selectedAreaIds, setSelectedAreaIds] = useState<string[]>([]);
  const [selectedAreaKind, setSelectedAreaKind] = useState<AreaKind | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [toolErasers, setToolErasers] = useState<Record<AreaKind, boolean>>({ WATER: false, FORESTS: false, RELIEF: false });
  const initialRoadPreset = initialDefaultRoadPresets.find((preset) => preset.category === "URBAN") ?? initialDefaultRoadPresets[0]!;
  const [roadPresetId, setRoadPresetId] = useState(initialRoadPreset.id);
  const [roadPresetSection, setRoadPresetSection] = useState<RoadPresetCategory | "CUSTOM">(initialRoadPreset.category);
  const [customRoadPresets, setCustomRoadPresets] = useState(initialRoadPresets);
  const [roadPresetEditorOpen, setRoadPresetEditorOpen] = useState(false);
  const [roadSpeed, setRoadSpeed] = useState("");
  const [roadDrawingMethod, setRoadDrawingMethod] = useState<RoadDrawingMethod>("STRAIGHT_CURVE");
  const [roundaboutRadius, setRoundaboutRadius] = useState("");
  const [roundaboutPreviewCenter, setRoundaboutPreviewCenter] = useState<Point | null>(null);
  const [roadSnapMode, setRoadSnapMode] = useState<RoadSnapMode>("ROADS");
  const [roadSegments, setRoadSegments] = useState(initialRoadSegments);
  const [pendingRoadStart, setPendingRoadStart] = useState<Point | null>(null);
  const [roadStartSnap, setRoadStartSnap] = useState<RoadSnapTarget | null>(null);
  const [roadHoverSnap, setRoadHoverSnap] = useState<RoadSnapTarget | null>(null);
  const [activeRoadPoints, setActiveRoadPoints] = useState<Point[]>([]);
  const activeRoadPointsRef = useRef<Point[]>([]);
  const roadPointerId = useRef<number | null>(null);
  const roadPointerStart = useRef<Point | null>(null);
  const roadPointerMoved = useRef(false);
  const [selectedRoadIds, setSelectedRoadIds] = useState<string[]>([]);
  const [pedestrianDebug, setPedestrianDebug] = useState(false);
  const [roadDebug, setRoadDebug] = useState(false);
  const [routeMode, setRouteMode] = useState<RoadRouteTravelMode>("VEHICLE");
  const [routeLocations, setRouteLocations] = useState<(RoadPedestrianRouteLocation | RoadRouteLocation)[]>([]);
  const [routeClosed, setRouteClosed] = useState(false);
  const [routeHover, setRouteHover] = useState<RoadPedestrianRouteLocation | RoadRouteLocation | null>(null);
  const [routeSelectionError, setRouteSelectionError] = useState(false);
  const [vehicleMaxSpeed, setVehicleMaxSpeed] = useState("0");
  const [walkingSpeed, setWalkingSpeed] = useState("5");
  const editingAllowed = canEdit && !mobileReadOnly;

  useEffect(() => {
    const updateMobileAccess = () => {
      const mobile = window.innerWidth <= 640;
      setMobileReadOnly(mobile);
      if (mobile) {
        setToolMode("NAVIGATION");
        setPendingRoadStart(null);
        setActiveRoadPoints([]);
        activeRoadPointsRef.current = [];
        roadPointerId.current = null;
        roadPointerStart.current = null;
        roadPointerMoved.current = false;
        setActiveStroke([]);
        activeStrokeRef.current = [];
        pointers.current.clear();
        navigationClick.current = null;
        setDragging(false);
      }
    };
    updateMobileAccess();
    window.addEventListener("resize", updateMobileAccess);
    return () => {
      window.removeEventListener("resize", updateMobileAccess);
      if (animationFrame.current !== null) {
        cancelAnimationFrame(animationFrame.current);
      }
      if (viewRenderFrame.current !== null) {
        cancelAnimationFrame(viewRenderFrame.current);
      }
    };
  }, []);

  useEffect(() => {
    if (toolMode !== "ROAD") return;
    const handleRoadShortcut = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable='true']")) return;
      const key = event.key.toLowerCase();
      const drawingMethod = ROAD_DRAWING_SHORTCUTS[key];
      if (drawingMethod) {
        event.preventDefault();
        setRoadDrawingMethod(drawingMethod);
        return;
      }
      const snapMode = ROAD_SNAP_SHORTCUTS[key];
      if (!snapMode) return;
      event.preventDefault();
      setRoadSnapMode(snapMode);
      if (snapMode === "GRID") setGridVisibility(true);
    };
    window.addEventListener("keydown", handleRoadShortcut);
    return () => window.removeEventListener("keydown", handleRoadShortcut);
  }, [toolMode]);

  function setView(nextView: MapView) {
    viewRef.current = nextView;
    setViewState(nextView);
  }

  function setViewCoalesced(nextView: MapView) {
    viewRef.current = nextView;
    if (viewRenderFrame.current !== null) return;
    setViewState(nextView);
    viewRenderFrame.current = requestAnimationFrame(() => {
      viewRenderFrame.current = null;
      setViewState(viewRef.current);
    });
  }

  function cancelNavigation() {
    if (animationFrame.current !== null) {
      cancelAnimationFrame(animationFrame.current);
      animationFrame.current = null;
    }
  }

  function navigateTo(target: MapView) {
    cancelNavigation();

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setView(target);
      return;
    }

    const start = viewRef.current;
    // eslint-disable-next-line react-hooks/purity -- navigateTo runs from an event handler, never during render.
    const startedAt = performance.now();
    const duration = 700;

    function animate(timestamp: number) {
      const progress = Math.min(1, (timestamp - startedAt) / duration);
      setView(interpolateView(start, target, progress));

      if (progress < 1) {
        animationFrame.current = requestAnimationFrame(animate);
      } else {
        animationFrame.current = null;
      }
    }

    animationFrame.current = requestAnimationFrame(animate);
  }

  function handleCoordinateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const coordinates = ["x", "y", "z"].map((name) =>
      parseCoordinate(formData.get(name)),
    );

    if (coordinates.some((coordinate) => coordinate === null)) {
      setCoordinateError(true);
      return;
    }

    const [x, y, z] = coordinates as [number, number, number];
    setCoordinateError(false);
    navigateTo({ x, y, z: clampZoom(z) });
  }

  function startPinchGesture() {
    const [first, second] = [...pointers.current.values()];
    pinchGesture.current = {
      distance: distanceBetween(first, second),
      midpoint: midpoint(first, second),
      view: viewRef.current,
    };
  }

  async function splitErasedAreas(
    kind: AreaKind,
    areas: WaterAreaData[],
    eraser: EraserStrokeData,
    setAreas: typeof setWaterAreas,
  ) {
    const eraserArea: WaterAreaData = { ...eraser, name: "", description: "" };
    for (const area of areas) {
      const fragments = splitAreaByEraser(area, eraserArea);
      if (fragments.length === 1 && fragments[0] === area.points) continue;
      const created = await splitMapAreaAction({ kind, areaId: area.id, eraserId: eraser.id, fragments });
      if (!created) continue;
      const replacements = created.map((replacement) => ({ ...replacement, points: replacement.points as unknown as Point[] }));
      setAreas((current) => [...current.filter((candidate) => candidate.id !== area.id), ...replacements]);
      const targetKey = kind === "WATER" ? "waterAreaIds" : kind === "FORESTS" ? "forestAreaIds" : "reliefAreaIds";
      setEraserStrokes((current) => current.map((stroke) => {
        const targets = stroke[targetKey] ?? [];
        return targets.includes(area.id)
          ? { ...stroke, [targetKey]: [...targets.filter((id) => id !== area.id), ...replacements.map((replacement) => replacement.id)] }
          : stroke;
      }));
    }
  }

  function inspectAtPoint(worldPoint: Point) {
    const road = [...roadSegments].reverse().find((candidate) => roadAxisAtPoint(candidate, worldPoint) !== null || roadContainsPoint(candidate, worldPoint));
    if (road) {
      setSelectedRoadIds(connectedRoadAxisIds(roadSegments, road.id));
      setSelectedAreaIds([]);
      setSelectedAreaKind(null);
      setSaveStatus("idle");
      return;
    }
    setSelectedRoadIds([]);
    const erasedAtPoint = (kind: AreaKind, areaId: string) => eraserStrokes.some((stroke) => eraserTargetIds(stroke, kind).includes(areaId) && waterAreaContainsPoint({ ...stroke, name: "", description: "" }, worldPoint));
    const waterArea = [...waterAreas].reverse().find((item) => waterAreaContainsPoint(item, worldPoint) && !erasedAtPoint("WATER", item.id));
    const reliefArea = [...reliefAreas].reverse().find((item) => waterAreaContainsPoint(item, worldPoint) && !erasedAtPoint("RELIEF", item.id));
    const forestArea = [...forestAreas].reverse().find((item) => waterAreaContainsPoint(item, worldPoint) && !erasedAtPoint("FORESTS", item.id));
    const area = waterArea ?? reliefArea ?? forestArea;
    const kind = waterArea ? "WATER" : reliefArea ? "RELIEF" : forestArea ? "FORESTS" : null;
    const areas = kind === "WATER" ? waterAreas : kind === "RELIEF" ? reliefAreas : forestAreas;
    setSaveStatus("idle");
    setSelectedAreaKind(kind);
    setSelectedAreaIds(area ? connectedWaterAreaIds(areas, area.id) : []);
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLElement>) {
    cancelNavigation();
    const rect = event.currentTarget.getBoundingClientRect();
    const screenPoint = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    const worldPoint = screenToWorld(screenPoint, { x: rect.width, y: rect.height }, viewRef.current, scaleForZoom(viewRef.current.z));
    if (toolMode === "ROUTE") {
      if (event.button === 2) {
        setRouteLocations([]);
        setRouteClosed(false);
        setRouteSelectionError(false);
        return;
      }
      if (event.button !== 0) return;
      if (routeClosed) return;
      const snapDistance = ROUTE_SNAP_SCREEN_RADIUS / scaleForZoom(viewRef.current.z);
      if (routeLocations.length >= 2 && distanceBetween(worldPoint, routeLocations[0].point) <= snapDistance) {
        setRouteClosed(true);
        setRouteHover(null);
        setRouteSelectionError(false);
        return;
      }
      const location = routeMode === "PEDESTRIAN"
        ? nearestPedestrianPathLocation(pedestrianRoutingPaths, worldPoint, snapDistance)
        : nearestRoadRouteLocation(networkRoads, worldPoint, snapDistance);
      if (!location) {
        setRouteSelectionError(true);
        return;
      }
      setRouteSelectionError(false);
      setRouteLocations((current) => [...current, location]);
      return;
    }
    if (toolMode === "ROAD") {
      if (event.button === 2) {
        clearRoadDraft();
        return;
      }
      if (!editingAllowed || event.button !== 0) return;
      if (roadDrawingMethod === "ROUNDABOUT") {
        const snapTarget = roadSnapAtPoint(worldPoint);
        void persistRoundabout(snapTarget?.point ?? worldPoint);
        return;
      }
      /* c8 ignore next -- Pointer Events may omit capture in older browsers */
      event.currentTarget.setPointerCapture?.(event.pointerId);
      roadPointerId.current = event.pointerId;
      const snappedStart = roadDrawingMethod === "FREEHAND" ? null : roadSnapAtPoint(worldPoint);
      if (!pendingRoadStart) setRoadStartSnap(snappedStart);
      roadPointerStart.current = snappedStart?.point ?? worldPoint;
      roadPointerMoved.current = false;
      const start = snappedStart?.point ?? worldPoint;
      const points = roadDrawingMethod === "FREEHAND" ? [worldPoint] : pendingRoadStart ? [pendingRoadStart, worldPoint] : [start];
      activeRoadPointsRef.current = points;
      setActiveRoadPoints(points);
      return;
    }
    if ((toolMode === "WATER" || toolMode === "FORESTS" || toolMode === "RELIEF" || toolMode === "ERASER") && editingAllowed) {
      /* c8 ignore next -- Pointer Events may omit capture in older browsers */
      event.currentTarget.setPointerCapture?.(event.pointerId);
      pointers.current.set(event.pointerId, screenPoint);
      activeStrokeRef.current = [worldPoint];
      setActiveStroke([worldPoint]);
      return;
    }
    /* c8 ignore next -- Pointer Events may omit capture in older browsers */
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const point = { x: event.clientX, y: event.clientY };
    inspectAtPoint(worldPoint);
    pointers.current.set(event.pointerId, point);
    lastPointer.current = point;
    navigationClick.current = { pointerId: event.pointerId, screenPoint };
    setDragging(true);

    if (pointers.current.size === 2) {
      navigationClick.current = null;
      startPinchGesture();
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const screenPoint = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    if (toolMode === "WATER" || toolMode === "FORESTS" || toolMode === "RELIEF" || toolMode === "ERASER") setBrushPosition(screenPoint);
    if (toolMode === "ROUTE") {
      if (routeClosed) {
        setRouteHover(null);
        return;
      }
      const worldPoint = screenToWorld(screenPoint, { x: rect.width, y: rect.height }, viewRef.current, scaleForZoom(viewRef.current.z));
      const snapDistance = ROUTE_SNAP_SCREEN_RADIUS / scaleForZoom(viewRef.current.z);
      setRouteHover(routeMode === "PEDESTRIAN"
        ? nearestPedestrianPathLocation(pedestrianRoutingPaths, worldPoint, snapDistance)
        : nearestRoadRouteLocation(networkRoads, worldPoint, snapDistance));
      return;
    }
    if (toolMode === "ROAD") {
      const worldPoint = screenToWorld(screenPoint, { x: rect.width, y: rect.height }, viewRef.current, scaleForZoom(viewRef.current.z));
      if (roadDrawingMethod === "ROUNDABOUT") {
        const snapTarget = roadSnapAtPoint(worldPoint);
        setRoundaboutPreviewCenter(snapTarget?.point ?? worldPoint);
        setRoadHoverSnap(snapTarget);
        return;
      }
      const drawingStart = pendingRoadStart ?? roadPointerStart.current ?? undefined;
      setRoadHoverSnap(roadSnapAtPoint(worldPoint, drawingStart));
      if (roadPointerId.current === event.pointerId && roadPointerStart.current) {
        roadPointerMoved.current ||= distanceBetween(roadPointerStart.current, worldPoint) >= 2 / scaleForZoom(viewRef.current.z);
        const previous = activeRoadPointsRef.current.at(-1)!;
        const points = roadDrawingMethod === "FREEHAND" && distanceBetween(previous, worldPoint) >= 2 / scaleForZoom(viewRef.current.z)
          ? [...activeRoadPointsRef.current, worldPoint]
          : roadDrawingMethod === "FREEHAND"
            ? activeRoadPointsRef.current
            : [pendingRoadStart ?? roadPointerStart.current, worldPoint];
        activeRoadPointsRef.current = points;
        setActiveRoadPoints(points);
      } else if (pendingRoadStart) {
        const points = [pendingRoadStart, worldPoint];
        activeRoadPointsRef.current = points;
        setActiveRoadPoints(points);
      }
      return;
    }
    if (!pointers.current.has(event.pointerId)) {
      return;
    }

    if (toolMode === "WATER" || toolMode === "FORESTS" || toolMode === "RELIEF" || toolMode === "ERASER") {
      const worldPoint = screenToWorld(screenPoint, { x: rect.width, y: rect.height }, viewRef.current, scaleForZoom(viewRef.current.z));
      const previous = activeStrokeRef.current.at(-1)!;
      if (distanceBetween(previous, worldPoint) >= brushWidth / 5) {
        activeStrokeRef.current = [...activeStrokeRef.current, worldPoint];
        setActiveStroke(activeStrokeRef.current);
      }
      return;
    }

    const point = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, point);
    if (navigationClick.current?.pointerId === event.pointerId && distanceBetween(navigationClick.current.screenPoint, screenPoint) >= 4) {
      navigationClick.current = null;
      setSelectedRoadIds([]);
      setSelectedAreaIds([]);
      setSelectedAreaKind(null);
    }

    if (pointers.current.size >= 2 && pinchGesture.current) {
      const [first, second] = [...pointers.current.values()];
      const gesture = pinchGesture.current;
      const nextMidpoint = midpoint(first, second);
      const ratio = distanceBetween(first, second) / gesture.distance;
      const z = clampZoom(gesture.view.z + 2 * Math.log2(ratio));
      const scale = scaleForZoom(z);
      setViewCoalesced({
        x: gesture.view.x - (nextMidpoint.x - gesture.midpoint.x) / scale,
        y: gesture.view.y - (nextMidpoint.y - gesture.midpoint.y) / scale,
        z,
      });
      return;
    }

    const previousPoint = lastPointer.current!;
    setViewCoalesced(
      panView(viewRef.current, {
        x: point.x - previousPoint.x,
        y: point.y - previousPoint.y,
      }),
    );
    lastPointer.current = point;
  }

  async function handlePointerEnd(event: ReactPointerEvent<HTMLElement>) {
    if (toolMode === "ROAD" && roadPointerId.current === event.pointerId && roadPointerStart.current) {
      const rect = event.currentTarget.getBoundingClientRect();
      const screenPoint = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      const rawEnd = screenToWorld(screenPoint, { x: rect.width, y: rect.height }, viewRef.current, scaleForZoom(viewRef.current.z));
      if (roadDrawingMethod === "FREEHAND") {
        const previous = activeRoadPointsRef.current.at(-1)!;
        const points = distanceBetween(previous, rawEnd) >= 0.5 / scaleForZoom(viewRef.current.z) ? [...activeRoadPointsRef.current, rawEnd] : activeRoadPointsRef.current;
        const shouldCreate = roadPointerMoved.current && points.length >= 2;
        roadPointerId.current = null;
        roadPointerStart.current = null;
        roadPointerMoved.current = false;
        setPendingRoadStart(null);
        activeRoadPointsRef.current = [];
        setActiveRoadPoints([]);
        if (shouldCreate) await persistRoadSegment(points);
        return;
      }
      const start = pendingRoadStart ?? roadPointerStart.current;
      const snapTarget = roadSnapAtPoint(rawEnd, start);
      const end = snapTarget?.point ?? rawEnd;
      const shouldCreate = roadPointerMoved.current || pendingRoadStart !== null;
      const continueClickDrawing = pendingRoadStart !== null && !roadPointerMoved.current;
      roadPointerId.current = null;
      roadPointerStart.current = null;
      roadPointerMoved.current = false;
      if (shouldCreate && distanceBetween(start, end) >= 1) {
        clearRoadDraft();
        const created = await persistRoadSegment([start, end], snapTarget);
        if (created && continueClickDrawing) {
          setPendingRoadStart(end);
          activeRoadPointsRef.current = [end];
          setActiveRoadPoints([end]);
        }
      } else if (shouldCreate) {
        const points = [start];
        setPendingRoadStart(start);
        activeRoadPointsRef.current = points;
        setActiveRoadPoints(points);
      } else {
        setPendingRoadStart(start);
        activeRoadPointsRef.current = [start];
        setActiveRoadPoints([start]);
      }
      return;
    }
    if ((toolMode === "WATER" || toolMode === "FORESTS" || toolMode === "RELIEF" || toolMode === "ERASER") && pointers.current.has(event.pointerId)) {
      pointers.current.delete(event.pointerId);
      const points = activeStrokeRef.current;
      activeStrokeRef.current = [];
      setActiveStroke([]);
      const erasing = toolMode === "ERASER" || toolErasers[toolMode as AreaKind];
      if (erasing) {
        const scope: EraserScope = toolMode === "ERASER" ? "ALL" : toolMode;
        const waterAreaIds = scope === "FORESTS" ? [] : waterAreas.map((area) => area.id);
        const forestAreaIds = scope === "WATER" || scope === "RELIEF" ? [] : forestAreas.map((area) => area.id);
        const reliefAreaIds = scope === "WATER" || scope === "FORESTS" ? [] : reliefAreas.map((area) => area.id);
        setPendingEraser({ id: "active-eraser", scope, brushShape, brushWidth, points, waterAreaIds, forestAreaIds, reliefAreaIds });
        const created = await createEraserStrokeAction(mapId, { scope, brushShape, brushWidth, points, waterAreaIds: scope === "FORESTS" || scope === "RELIEF" ? [] : waterAreaIds, forestAreaIds, reliefAreaIds });
        if (created) {
          const eraser = { ...created, points: created.points as unknown as Point[] };
          setEraserStrokes((current) => [...current, eraser]);
          if (scope === "ALL" || scope === "WATER") await splitErasedAreas("WATER", waterAreas, eraser, setWaterAreas);
          if (scope === "ALL" || scope === "FORESTS") await splitErasedAreas("FORESTS", forestAreas, eraser, setForestAreas);
          if (scope === "ALL" || scope === "RELIEF") await splitErasedAreas("RELIEF", reliefAreas, eraser, setReliefAreas);
        }
        setPendingEraser(null);
      } else {
        const created = toolMode === "WATER"
          ? await createWaterAreaAction(mapId, { brushShape, brushWidth, points })
          : toolMode === "FORESTS"
            ? await createForestAreaAction(mapId, { brushShape, brushWidth, points })
            : await createReliefAreaAction(mapId, { brushShape, brushWidth, points });
        /* c8 ignore else -- the guarded server rejection is exercised with an async action mock */
        if (created) {
          const area = { ...created, points: created.points as unknown as Point[] };
          if (toolMode === "WATER") setWaterAreas((current) => [...current, area]);
          else if (toolMode === "FORESTS") setForestAreas((current) => [...current, area]);
          else setReliefAreas((current) => [...current, area]);
        }
      }
      return;
    }
    navigationClick.current = null;
    pointers.current.delete(event.pointerId);
    pinchGesture.current = null;

    if (pointers.current.size === 1) {
      lastPointer.current = [...pointers.current.values()][0];
      return;
    }

    lastPointer.current = null;
    setDragging(false);
  }

  function handleWheel(event: ReactWheelEvent<HTMLElement>) {
    event.preventDefault();
    cancelNavigation();
    const rect = event.currentTarget.getBoundingClientRect();
    const offset = {
      x: event.clientX - (rect.left + rect.width / 2),
      y: event.clientY - (rect.top + rect.height / 2),
    };
    setViewCoalesced(zoomViewAtPoint(viewRef.current, viewRef.current.z - event.deltaY * 0.01, offset));
  }

  const scale = scaleForZoom(view.z);
  const gridStyle = gridVisible
    ? {
        backgroundImage:
          "linear-gradient(var(--map-grid) 1px, transparent 1px), linear-gradient(90deg, var(--map-grid) 1px, transparent 1px)",
        backgroundPosition: `calc(50% + ${ROAD_GRID_SIZE * scale / 2}px - ${view.x * scale}px) calc(50% + ${ROAD_GRID_SIZE * scale / 2}px - ${view.y * scale}px)`,
        backgroundSize: `${ROAD_GRID_SIZE * scale}px ${ROAD_GRID_SIZE * scale}px`,
      }
    : undefined;
  const cursorClass =
    toolMode === "NAVIGATION"
        ? dragging
          ? "cursor-grabbing"
          : "cursor-grab"
        : toolMode === "ROAD"
          ? roadHoverSnap
            ? "cursor-none"
            : "cursor-crosshair"
          : toolMode === "ROUTE"
            ? routeClosed
              ? "cursor-default"
              : routeHover
                ? "cursor-none"
                : "cursor-crosshair"
          : "cursor-crosshair cursor-none";

  const selectedAreas = selectedAreaKind === "WATER" ? waterAreas : selectedAreaKind === "RELIEF" ? reliefAreas : forestAreas;
  const selectedArea = selectedAreas.find((area) => selectedAreaIds.includes(area.id)) ?? null;
  const allRoadPresets = useMemo(() => [...initialDefaultRoadPresets, ...customRoadPresets], [initialDefaultRoadPresets, customRoadPresets]);
  const selectedRoadPreset = allRoadPresets.find((preset) => preset.id === roadPresetId)!;
  const selectedRoundaboutPreset = useMemo(() => asRoundaboutPreset(selectedRoadPreset), [selectedRoadPreset]);
  const defaultRoundaboutRadius = defaultRoundaboutInnerRadius(selectedRoadPreset);
  const activeRoundaboutRadius = Number(roundaboutRadius) || defaultRoundaboutRadius;
  const roundaboutGeometry = useMemo(() => roundaboutPreviewCenter
    ? roundaboutPoints(roundaboutPreviewCenter, activeRoundaboutRadius, roadPresetWidthMeters(selectedRoundaboutPreset))
    : [], [activeRoundaboutRadius, roundaboutPreviewCenter, selectedRoundaboutPreset]);
  const roundaboutPreviewRoad: RoadSegmentData | null = useMemo(() => roundaboutGeometry.length >= 2 ? { id: "active-roundabout", name: "Rond-point", description: "", preset: selectedRoundaboutPreset, speed: Number(roadSpeed) || selectedRoadPreset.defaultSpeed, method: "CURVE", points: roundaboutGeometry } : null, [roadSpeed, roundaboutGeometry, selectedRoadPreset.defaultSpeed, selectedRoundaboutPreset]);
  const roundaboutMaskRoads = useMemo(() => roundaboutPreviewRoad ? [...roadSegments, roundaboutPreviewRoad] : roadSegments, [roadSegments, roundaboutPreviewRoad]);
  const visibleRoadPresets = useMemo(() => roadPresetSection === "CUSTOM"
    ? customRoadPresets
    : allRoadPresets.filter((preset) => preset.category === roadPresetSection), [allRoadPresets, customRoadPresets, roadPresetSection]);
  // These geometry functions are pure; the compiler cannot infer that imported arrays stay immutable.
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const networkRoads = useMemo(() => mergeRoundaboutFragments(roadSegments), [roadSegments]);
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const pedestrianRoutingPaths = useMemo(() => createPedestrianRoutingPaths(networkRoads), [networkRoads]);
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const intersections = useMemo(() => roadIntersections(networkRoads), [networkRoads]);
  const routeCalculationLocations = useMemo(() => routeClosed && routeLocations[0] ? [...routeLocations, routeLocations[0]] : routeLocations, [routeClosed, routeLocations]);
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const fastestVehicleRoute = useMemo(() => routeMode === "VEHICLE" && routeCalculationLocations.length >= 2 ? findFastestRoadRouteThrough(networkRoads, routeCalculationLocations as RoadRouteLocation[], { maxSpeedKph: Number(vehicleMaxSpeed) || 0 }) : null, [networkRoads, routeCalculationLocations, routeMode, vehicleMaxSpeed]);
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const fastestPedestrianRoute = useMemo(() => routeMode === "PEDESTRIAN" && routeCalculationLocations.length >= 2 ? findFastestPedestrianRouteThrough(networkRoads, routeCalculationLocations as RoadPedestrianRouteLocation[], { walkingSpeedKph: Number(walkingSpeed) || 5 }) : null, [networkRoads, routeCalculationLocations, routeMode, walkingSpeed]);
  const fastestRoute = fastestVehicleRoute ?? fastestPedestrianRoute;
  const selectedRoads = useMemo(() => roadSegments.filter((road) => selectedRoadIds.includes(road.id)), [roadSegments, selectedRoadIds]);
  const selectedRoad = selectedRoads[0] ?? null;
  const selectedRoadIsRoundabout = selectedRoad?.preset.id.endsWith("-roundabout") ?? false;
  const selectedRoadBasePresetId = selectedRoadIsRoundabout
    ? selectedRoad!.preset.id.slice(0, -"-roundabout".length)
    : selectedRoad?.preset.id ?? "";
  const selectedRoadBasePreset = selectedRoad
    ? selectedRoadIsRoundabout
      ? { ...selectedRoad.preset, id: selectedRoadBasePresetId, name: selectedRoad.preset.name.replace(/^Rond-point · /, "") }
      : selectedRoad.preset
    : null;
  const roadAxisPresets = selectedRoadBasePreset && !allRoadPresets.some((preset) => preset.id === selectedRoadBasePresetId)
    ? [selectedRoadBasePreset, ...allRoadPresets]
    : allRoadPresets;
  const selectedRoadSegmentCount = selectedRoad?.preset.id.endsWith("-roundabout") ? 1 : selectedRoadIds.length;
  const selectedRoadLength = selectedRoads.reduce((total, road) => total + roadPolylineLength(road.points), 0);
  const activeRoadSnap = activeRoadPoints.length >= 2 ? roadSnapAtPoint(activeRoadPoints.at(-1)!, activeRoadPoints[0]) : null;
  const visibleRoadSnap = activeRoadSnap ?? roadHoverSnap;
  const activeRoadInputPoints = activeRoadSnap ? [activeRoadPoints[0], activeRoadSnap.point] : activeRoadPoints;
  const activeRoadGeometry = roadGeometry(activeRoadInputPoints, activeRoadSnap);
  const activeRoadMethod: RoadSegmentData["method"] = activeRoadSnap?.endpoint || roadDrawingMethod === "FREEHAND" || roadDrawingMethod === "ROUNDABOUT" || (roadDrawingMethod === "STRAIGHT_CURVE" && activeRoadGeometry.length > 2)
    ? "CURVE"
    : roadDrawingMethod === "STRAIGHT_CURVE"
      ? "STRAIGHT"
      : roadDrawingMethod;

  async function deleteCustomRoadPreset(preset: RoadPresetData) {
    if (!window.confirm(`Supprimer définitivement le preset « ${preset.name} » ?`)) return;
    const deleted = await deleteRoadPresetAction(mapId, preset.id);
    if (!deleted) return;
    const fallback = initialDefaultRoadPresets.find((candidate) => candidate.category === preset.category) ?? initialDefaultRoadPresets[0];
    setCustomRoadPresets((current) => current.filter((candidate) => candidate.id !== preset.id));
    setRoadPresetId((current) => current === preset.id ? fallback.id : current);
  }

  function clearRoadDraft() {
    roadPointerId.current = null;
    roadPointerStart.current = null;
    roadPointerMoved.current = false;
    setPendingRoadStart(null);
    setRoadStartSnap(null);
    setRoadHoverSnap(null);
    setRoundaboutPreviewCenter(null);
    activeRoadPointsRef.current = [];
    setActiveRoadPoints([]);
  }

  function exitRoadDrawing() {
    clearRoadDraft();
    setToolMode("NAVIGATION");
  }

  function tangentAtRoadEnd(point: Point) {
    const previous = [...roadSegments].reverse().find((road) => roadEndpointTangent(road, point));
    return previous ? roadEndpointTangent(previous, point) : undefined;
  }

  function roadSnapAtPoint(point: Point, start?: Point): RoadSnapTarget | null {
    if (roadDrawingMethod === "FREEHAND") return null;
    const gridPoint = { x: Math.round(point.x / ROAD_GRID_SIZE) * ROAD_GRID_SIZE, y: Math.round(point.y / ROAD_GRID_SIZE) * ROAD_GRID_SIZE };
    const gridTarget: RoadSnapTarget = {
      point: gridPoint,
      roadId: "grid",
      endpoint: null,
      lineOffset: 0,
      tangent: { x: 0, y: 0 },
    };
    if (roadSnapMode === "GRID") return gridTarget;
    if (roadSnapMode !== "ROADS") return null;
    const junction = intersections
      .filter((intersection) => intersection.degree > 2 && (!start || distanceBetween(start, intersection.point) >= 0.01))
      .map((intersection) => ({ intersection, distance: distanceBetween(point, intersection.point) }))
      .filter(({ distance }) => distance <= ROAD_SNAP_SCREEN_RADIUS / scale)
      .sort((first, second) => first.distance - second.distance)[0]?.intersection;
    if (junction) return { point: junction.point, roadId: "intersection", endpoint: null, lineOffset: 0, tangent: { x: 0, y: 0 } };
    const originRoad = start ? nearestRoadSnap(roadSegments, start, 0.01) : null;
    const excludedRoadIds = originRoad ? [originRoad.roadId] : [];
    const nearestTarget = centerInteriorRoadSnap(nearestRoadSnap(roadSegments, point, ROAD_SNAP_SCREEN_RADIUS / scale, excludedRoadIds, roadDrawingMethod === "ROUNDABOUT"));
    const targetRoad = nearestTarget ? roadSegments.find((road) => road.id === nearestTarget.roadId) : null;
    const roundaboutRoads = targetRoad?.preset.id.endsWith("-roundabout")
      ? networkRoads.filter((road) => road.id === targetRoad.id || road.sourceIds?.includes(targetRoad.id) === true)
      : [];
    const roadTarget = roundaboutRoads.length
      ? nearestRoadSnap(roundaboutRoads, point, ROAD_SNAP_SCREEN_RADIUS / scale, excludedRoadIds, true)
      : nearestTarget;
    if (roadTarget || !gridVisible) return roadTarget;
    return distanceBetween(point, gridPoint) <= ROAD_GRID_SNAP_SCREEN_RADIUS / scale ? gridTarget : null;
  }

  function roadGeometry(points: Point[], snapTarget: RoadSnapTarget | null): Point[] {
    if (points.length < 2) return points;
    const start = points[0];
    const end = points.at(-1)!;
    const tangent = tangentAtRoadEnd(start);
    if (snapTarget?.endpoint) {
      return doubleTangentCurvePoints(start, end, tangent ?? { x: end.x - start.x, y: end.y - start.y }, snapTarget.tangent);
    }
    if (roadDrawingMethod === "CURVE") return curvePoints(start, end, tangent);
    if (roadDrawingMethod === "STRAIGHT_CURVE") return straightCurvePoints(start, end, tangent);
    return roadDrawingMethod === "FREEHAND" ? smoothFreehandPoints(points) : points;
  }

  async function persistRoadSegment(points: Point[], snapTarget: RoadSnapTarget | null = null) {
    const speed = Number(roadSpeed) || selectedRoadPreset.defaultSpeed;
    const geometry = roadGeometry(points, snapTarget);
    const method = snapTarget?.endpoint || roadDrawingMethod === "FREEHAND" || roadDrawingMethod === "ROUNDABOUT" || (roadDrawingMethod === "STRAIGHT_CURVE" && geometry.length > 2)
      ? "CURVE"
      : roadDrawingMethod === "STRAIGHT_CURVE"
        ? "STRAIGHT"
        : roadDrawingMethod;
    const stored = await createRoadSegmentAction(mapId, { preset: selectedRoadPreset, speed, method, points: geometry });
    if (!stored) return null;
    const roads = stored.map((road) => ({ ...road, preset: road.preset as unknown as RoadPresetData, points: road.points as unknown as Point[] }));
    setRoadSegments(roads);
    const end = geometry.at(-1)!;
    return roads.find((road) => road.points.some((point) => distanceBetween(point, end) < 0.01))!;
  }

  async function persistRoundabout(center: Point) {
    const speed = Number(roadSpeed) || selectedRoadPreset.defaultSpeed;
    const points = roundaboutPoints(center, activeRoundaboutRadius, roadPresetWidthMeters(selectedRoundaboutPreset));
    const stored = await createRoadSegmentAction(mapId, { preset: selectedRoundaboutPreset, speed, method: "CURVE", points });
    if (!stored) return;
    setRoadSegments(stored.map((road) => ({ ...road, preset: road.preset as unknown as RoadPresetData, points: road.points as unknown as Point[] })));
  }
  const toolErasing = toolMode === "WATER" ? toolErasers.WATER : toolMode === "FORESTS" ? toolErasers.FORESTS : toolMode === "RELIEF" ? toolErasers.RELIEF : false;
  const activeEraserScope: EraserScope | null = activeStroke.length && (toolMode === "ERASER" || toolErasing) ? toolMode === "ERASER" ? "ALL" : toolMode as AreaKind : null;
  const activeEraser: EraserStrokeData | null = useMemo(() => activeEraserScope ? {
    id: "active-eraser",
    scope: activeEraserScope,
    brushShape,
    brushWidth,
    points: activeStroke,
    waterAreaIds: activeEraserScope === "FORESTS" || activeEraserScope === "RELIEF" ? [] : waterAreas.map((area) => area.id),
    forestAreaIds: activeEraserScope === "WATER" || activeEraserScope === "RELIEF" ? [] : forestAreas.map((area) => area.id),
    reliefAreaIds: activeEraserScope === "WATER" || activeEraserScope === "FORESTS" ? [] : reliefAreas.map((area) => area.id),
  } : pendingEraser, [activeEraserScope, activeStroke, brushShape, brushWidth, forestAreas, pendingEraser, reliefAreas, waterAreas]);
  const visibleErasers = useMemo(() => activeEraser ? [...eraserStrokes, activeEraser] : eraserStrokes, [activeEraser, eraserStrokes]);
  const visibleWaterAreas = useMemo(() => [
    ...waterAreas,
    ...(toolMode === "WATER" && !toolErasers.WATER && activeStroke.length ? [{ id: "active-water", name: "", description: "", brushShape, brushWidth, points: activeStroke }] : []),
  ], [activeStroke, brushShape, brushWidth, toolErasers.WATER, toolMode, waterAreas]);
  const visibleForestAreas = useMemo(() => [
    ...forestAreas,
    ...(toolMode === "FORESTS" && !toolErasers.FORESTS && activeStroke.length ? [{ id: "active-forest", name: "", description: "", brushShape, brushWidth, points: activeStroke }] : []),
  ], [activeStroke, brushShape, brushWidth, forestAreas, toolErasers.FORESTS, toolMode]);
  const visibleReliefAreas = useMemo(() => [
    ...reliefAreas,
    ...(toolMode === "RELIEF" && !toolErasers.RELIEF && activeStroke.length ? [{ id: "active-relief", name: "", description: "", brushShape, brushWidth, points: activeStroke }] : []),
  ], [activeStroke, brushShape, brushWidth, reliefAreas, toolErasers.RELIEF, toolMode]);
  const rendererScene = useMemo(() => createMapRendererScene({
    eraserStrokes: visibleErasers,
    forestAreas: visibleForestAreas,
    reliefAreas: visibleReliefAreas,
    roadSegments,
    waterAreas: visibleWaterAreas,
  }), [roadSegments, visibleErasers, visibleForestAreas, visibleReliefAreas, visibleWaterAreas]);

  function changeToolMode(mode: MapToolMode) {
    if (mode !== "ROAD") clearRoadDraft();
    if (mode !== "ROUTE") setRouteHover(null);
    if (mode !== "NAVIGATION") {
      setSelectedAreaIds([]);
      setSelectedAreaKind(null);
      setSelectedRoadIds([]);
      setSaveStatus("idle");
    }
    setToolMode(mode);
  }

  async function deleteAllObjects() {
    if (!window.confirm("Supprimer définitivement tous les objets de cette carte ?")) return;
    if (await deleteAllMapObjectsAction(mapId)) {
      setWaterAreas([]);
      setForestAreas([]);
      setReliefAreas([]);
      setEraserStrokes([]);
      setRoadSegments([]);
      setRouteLocations([]);
      setRouteClosed(false);
      setSelectedRoadIds([]);
      setSelectedAreaIds([]);
      setSelectedAreaKind(null);
    }
  }

  async function saveArea(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name"));
    const description = String(data.get("description"));
    const updateArea = selectedAreaKind === "WATER" ? updateWaterAreaAction : selectedAreaKind === "RELIEF" ? updateReliefAreaAction : updateForestAreaAction;
    setSaveStatus("saving");
    try {
      const updates = await Promise.all(selectedAreaIds.map((areaId) => updateArea(areaId, { name, description })));
      if (!updates.every(Boolean)) {
        setSaveStatus("error");
        return;
      }
      const updateAreas = (current: WaterAreaData[]) => current.map((area) => selectedAreaIds.includes(area.id) ? { ...area, name, description } : area);
      if (selectedAreaKind === "WATER") setWaterAreas(updateAreas);
      else if (selectedAreaKind === "RELIEF") setReliefAreas(updateAreas);
      else setForestAreas(updateAreas);
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    }
  }

  async function saveRoadAxis(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name"));
    const description = String(data.get("description"));
    const selectedPreset = roadAxisPresets.find((preset) => preset.id === String(data.get("presetId")))!;
    const preset = selectedRoadIsRoundabout ? asRoundaboutPreset(selectedPreset) : selectedPreset;
    const speed = Number(data.get("speed"));
    setSaveStatus("saving");
    const saved = await updateRoadAxisAction(mapId, { segmentIds: selectedRoadIds, name, description, preset, speed });
    if (!saved) {
      setSaveStatus("error");
      return;
    }
    setRoadSegments((current) => current.map((road) => selectedRoadIds.includes(road.id) ? { ...road, name, description, preset, speed } : road));
    setSaveStatus("saved");
  }

  async function deleteSelectedRoadAxis() {
    if (!window.confirm("Supprimer définitivement cet axe routier ?")) return;
    const deletedIds = selectedRoadIds;
    if (!await deleteRoadAxisAction(mapId, deletedIds)) {
      setSaveStatus("error");
      return;
    }
    setRoadSegments((current) => current.filter((road) => !deletedIds.includes(road.id)));
    setSelectedRoadIds([]);
    setSaveStatus("idle");
  }

  async function deleteSelectedObject() {
    if (!window.confirm("Supprimer définitivement cet objet et toutes ses parties connectées ?")) return;
    const waterIds = selectedAreaKind === "WATER" ? selectedAreaIds : [];
    const forestIds = selectedAreaKind === "FORESTS" ? selectedAreaIds : [];
    const reliefIds = selectedAreaKind === "RELIEF" ? selectedAreaIds : [];
    if (await deleteMapAreasAction(mapId, { waterIds, forestIds, reliefIds })) {
      setWaterAreas((current) => current.filter((area) => !waterIds.includes(area.id)));
      setForestAreas((current) => current.filter((area) => !forestIds.includes(area.id)));
      setReliefAreas((current) => current.filter((area) => !reliefIds.includes(area.id)));
      setSelectedAreaIds([]);
      setSelectedAreaKind(null);
    }
  }

  return (
    <section
      aria-label={label}
      className={`map-canvas relative min-h-0 flex-1 touch-none overflow-hidden select-none ${cursorClass}`}
      data-dragging={dragging}
      data-grid-visible={gridVisible}
      data-tool-mode={toolMode}
      onPointerCancel={handlePointerEnd}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => { setRoadHoverSnap(null); setRouteHover(null); }}
      onPointerUp={handlePointerEnd}
      onContextMenu={toolMode === "ROAD" ? (event) => { event.preventDefault(); clearRoadDraft(); } : toolMode === "ROUTE" ? (event) => { event.preventDefault(); setRouteLocations([]); setRouteClosed(false); setRouteSelectionError(false); } : undefined}
      onWheel={handleWheel}
    >
      {!mobileReadOnly ? <MapToolSidebar brushShape={brushShape} brushWidth={brushWidth} canEdit={editingAllowed} erasing={toolErasing} mode={toolMode} onBrushShapeChange={setBrushShape} onBrushWidthChange={setBrushWidth} onDeleteAll={deleteAllObjects} onErasingChange={(erasing) => setToolErasers((current) => ({ ...current, [toolMode as AreaKind]: erasing }))} onModeChange={changeToolMode} onPedestrianDebugChange={setPedestrianDebug} onRoadDebugChange={setRoadDebug} pedestrianDebug={pedestrianDebug} roadDebug={roadDebug} themeControl={mapThemeControl} /> : null}
      {mobileReadOnly && canEdit ? <div className="pointer-events-none absolute left-1/2 top-2 z-20 -translate-x-1/2 rounded-full border bg-surface/95 px-3 py-1.5 text-xs font-semibold text-muted shadow-lg">Lecture seule sur mobile</div> : null}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden bg-[var(--map-canvas)]"
        data-map-renderer-theme="true"
        data-map-theme={mapTheme.id}
        data-map-theme-mode={mapTheme.mode}
        id={`map-theme-${mapId}`}
        style={{ ...mapThemeStyle(mapTheme), ...gridStyle }}
      >
      <svg aria-label="Objets cartographiques" className="absolute inset-0 size-full overflow-visible">
        <svg className="overflow-visible" height="100%" width="100%" x="50%" y="50%">
          <defs>
            <MapRendererDefs rendererId={MAP_RENDERER_ID} roundaboutContext={roundaboutMaskRoads} scale={scale} scene={rendererScene} />
            <filter colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse" height="20000000" id="selected-final-outline" width="20000000" x="-10000000" y="-10000000">
              <feMorphology in="SourceAlpha" operator="dilate" radius={3 / scale} result="dilated" />
              <feComposite in="dilated" in2="SourceAlpha" operator="out" result="ring" />
              <feFlood floodColor="#a855f7" result="color" />
              <feComposite in="color" in2="ring" operator="in" result="violetOutline" />
              <feGaussianBlur in="violetOutline" result="violetGlow" stdDeviation={2 / scale} />
              <feMerge><feMergeNode in="violetGlow" /><feMergeNode in="violetOutline" /></feMerge>
            </filter>
          </defs>
          <g transform={`scale(${scale}) translate(${-view.x} ${-view.y})`}>
            <MapRendererLayer pedestrianDebug={pedestrianDebug} rendererId={MAP_RENDERER_ID} roadDebug={roadDebug} scene={rendererScene} />
            <g mask={`url(#${MAP_RENDERER_IDS.roadMask})`}>
              {activeRoadGeometry.length >= 2 && roadDrawingMethod !== "ROUNDABOUT" ? <RoadSegmentGraphic preview road={{ id: "active-road", name: "Axe routier", description: "", preset: selectedRoadPreset, speed: Number(roadSpeed) || selectedRoadPreset.defaultSpeed, method: activeRoadMethod, points: activeRoadGeometry }} /> : null}
              {roundaboutPreviewRoad ? <RoadSegmentGraphic preview road={roundaboutPreviewRoad} /> : null}
            </g>
            {roadStartSnap ? <circle data-road-snap-offset={roadStartSnap.lineOffset} data-road-snap-target="origin" fill="var(--map-surface)" r={5 / scale} stroke="#38bdf8" strokeWidth={2 / scale} cx={roadStartSnap.point.x} cy={roadStartSnap.point.y} /> : null}
            {visibleRoadSnap ? <g data-road-snap-cursor="true">
              <circle data-road-snap-offset={visibleRoadSnap.lineOffset} data-road-snap-source={visibleRoadSnap.roadId === "grid" ? "grid" : "road"} data-road-snap-target={visibleRoadSnap.endpoint?.toLowerCase() ?? "axis"} fill="var(--map-surface)" r={5 / scale} stroke="#38bdf8" strokeWidth={2 / scale} cx={visibleRoadSnap.point.x} cy={visibleRoadSnap.point.y} />
              <path d={`M${visibleRoadSnap.point.x - 8 / scale} ${visibleRoadSnap.point.y}H${visibleRoadSnap.point.x + 8 / scale}M${visibleRoadSnap.point.x} ${visibleRoadSnap.point.y - 8 / scale}V${visibleRoadSnap.point.y + 8 / scale}`} fill="none" stroke="#38bdf8" strokeWidth={1.25 / scale} />
            </g> : null}
            {selectedAreaKind === "FORESTS" ? <g filter="url(#selected-final-outline)"><MapAreaLayer areas={visibleForestAreas.filter((area) => selectedAreaIds.includes(area.id))} erasers={eraserStrokes} fill="var(--map-forest, #166534)" infoMode kind="FORESTS" rendererId={MAP_RENDERER_ID} selectedIds={selectedAreaIds} /></g> : null}
            {selectedAreaKind === "RELIEF" ? <g filter="url(#selected-final-outline)"><MapAreaLayer areas={visibleReliefAreas.filter((area) => selectedAreaIds.includes(area.id))} erasers={eraserStrokes} fill="var(--map-relief, #a16207)" infoMode kind="RELIEF" rendererId={MAP_RENDERER_ID} selectedIds={selectedAreaIds} /></g> : null}
            {selectedAreaKind === "WATER" ? <g filter="url(#selected-final-outline)"><MapAreaLayer areas={visibleWaterAreas.filter((area) => selectedAreaIds.includes(area.id))} erasers={eraserStrokes} fill="var(--map-water, #7dd3fc)" infoMode kind="WATER" rendererId={MAP_RENDERER_ID} selectedIds={selectedAreaIds} /></g> : null}
            {selectedRoadIds.length ? <g mask={`url(#${MAP_RENDERER_IDS.roadMask})`}><g data-road-axis-selection="true" filter="url(#selected-final-outline)"><RoadSegmentLayer roads={selectedRoads} roundaboutContext={roadSegments} /></g></g> : null}
            {fastestRoute ? <polyline data-road-route="fastest" data-route-mode={routeMode.toLowerCase()} fill="none" points={(fastestVehicleRoute ? fastestVehicleRoute.lanePoints : fastestPedestrianRoute!.points).map((point) => `${point.x},${point.y}`).join(" ")} stroke="#10b981" strokeLinecap="round" strokeLinejoin="round" strokeWidth={4 / scale} /> : null}
            {routeLocations.map((location, index) => {
              const last = index === routeLocations.length - 1;
              const kind = index === 0 ? "start" : last ? "end" : "via";
              const color = index === 0 ? "#10b981" : last ? "#ef4444" : "#8b5cf6";
              return <g data-route-closed={index === 0 && routeClosed || undefined} data-route-point={kind} data-route-point-index={index} key={`${location.roadId}-${index}`} transform={`translate(${location.point.x} ${location.point.y})`}>
                {index === 0 && routeLocations.length >= 2 && !routeClosed ? <circle data-route-close-target="origin" fill="none" r={11 / scale} stroke="#10b981" strokeDasharray={`${3 / scale} ${2 / scale}`} strokeWidth={1.5 / scale} /> : null}
                <circle fill={color} r={7 / scale} stroke={index === 0 && routeClosed ? "#ef4444" : "white"} strokeWidth={(index === 0 && routeClosed ? 4 : 2) / scale} />
                <text fill="white" fontSize={7 / scale} fontWeight="700" textAnchor="middle" y={2.5 / scale}>{routePointLabel(index)}</text>
              </g>;
            })}
            {toolMode === "ROUTE" && !routeClosed && routeHover ? <circle data-route-point="hover" fill="none" r={9 / scale} stroke="#34d399" strokeDasharray={`${3 / scale} ${2 / scale}`} strokeWidth={2 / scale} cx={routeHover.point.x} cy={routeHover.point.y} /> : null}
          </g>
        </svg>
      </svg>
      </div>
      {(toolMode === "WATER" || toolMode === "FORESTS" || toolMode === "RELIEF" || toolMode === "ERASER") && brushPosition ? <div aria-hidden="true" className={`pointer-events-none absolute z-20 border-2 ${toolMode === "ERASER" || toolErasing ? "border-red-500 bg-red-500/20" : toolMode === "WATER" ? "border-sky-600 bg-sky-300/35" : toolMode === "RELIEF" ? "border-amber-900 bg-amber-700/35" : "border-green-950 bg-green-800/35"} ${brushShape === "ROUND" ? "rounded-full" : ""}`} style={{ height: brushWidth * scale, left: brushPosition.x, top: brushPosition.y, transform: "translate(-50%, -50%)", width: brushWidth * scale }} /> : null}
      <div className="map-info-panels absolute right-4 top-4 z-10 grid max-h-[calc(100%-2rem)] w-[min(24rem,calc(100vw-2rem))] gap-3 overflow-auto">
      <div className="map-coordinate-panel rounded-xl border bg-surface/90 p-3 text-xs text-muted shadow-lg backdrop-blur">
        <output className="flex gap-3 font-mono" aria-label="Coordonnées de la vue">
          <span>x: {view.x.toFixed(2)}</span>
          <span>y: {view.y.toFixed(2)}</span>
          <span>z: {view.z.toFixed(2)}</span>
        </output>
        <form
          aria-label="Naviguer vers des coordonnées"
          className="mt-3 grid grid-cols-[repeat(3,minmax(0,4.5rem))_auto] gap-2"
          onPointerDown={(event) => event.stopPropagation()}
          onSubmit={handleCoordinateSubmit}
          onWheel={(event) => event.stopPropagation()}
        >
          <label className="grid gap-1">
            <span className="sr-only">Coordonnée x</span>
            <input className="h-9 min-w-0 rounded-lg border bg-canvas px-2 font-mono outline-none focus:border-accent" defaultValue="0" name="x" required step="any" type="number" />
          </label>
          <label className="grid gap-1">
            <span className="sr-only">Coordonnée y</span>
            <input className="h-9 min-w-0 rounded-lg border bg-canvas px-2 font-mono outline-none focus:border-accent" defaultValue="0" name="y" required step="any" type="number" />
          </label>
          <label className="grid gap-1">
            <span className="sr-only">Niveau de zoom z</span>
            <input className="h-9 min-w-0 rounded-lg border bg-canvas px-2 font-mono outline-none focus:border-accent" defaultValue="10" max="20" min="1" name="z" required step="any" type="number" />
          </label>
          <button className="grid size-9 place-items-center rounded-lg bg-accent text-white transition hover:bg-accent-strong" title="Naviguer" type="submit">
            <span className="sr-only">Naviguer</span>
            <svg aria-hidden="true" className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="m5 12 14-7-7 14-1.5-5.5L5 12Z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
            </svg>
          </button>
        </form>
        {coordinateError ? <p className="map-status-error mt-2" role="alert">Coordonnées invalides.</p> : null}
      </div>
      {toolMode === "ROUTE" ? <section aria-label="Calcul d’itinéraire" className="grid gap-3 rounded-xl border bg-surface/95 p-4 text-sm shadow-xl backdrop-blur" onPointerDown={(event) => event.stopPropagation()} onWheel={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-emerald-500">Réseau routier</p><h2 className="mt-1 font-semibold">Trajet le plus rapide</h2></div>{routeLocations.length ? <div className="flex gap-2"><button className="text-xs font-semibold text-muted hover:text-accent" onClick={() => { if (routeClosed) setRouteClosed(false); else setRouteLocations((current) => current.slice(0, -1)); setRouteSelectionError(false); }} type="button">{routeClosed ? "Annuler la fermeture" : "Annuler le dernier"}</button><button className="text-xs font-semibold text-muted hover:text-accent" onClick={() => { setRouteLocations([]); setRouteClosed(false); setRouteSelectionError(false); }} type="button">Effacer</button></div> : null}</div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {(["VEHICLE", "PEDESTRIAN"] as const).map((mode) => <button aria-label={mode === "VEHICLE" ? "Mode véhicule" : "Mode piéton"} aria-pressed={routeMode === mode} className="rounded-lg border px-3 py-2 font-semibold aria-pressed:border-emerald-500 aria-pressed:bg-emerald-500/15 aria-pressed:text-emerald-500" key={mode} onClick={() => { setRouteMode(mode); setRouteLocations([]); setRouteClosed(false); setRouteHover(null); setRouteSelectionError(false); }} type="button">{mode === "VEHICLE" ? "Véhicule" : "Piéton"}</button>)}
        </div>
        <ol className="grid max-h-36 gap-2 overflow-auto text-xs">
          {routeLocations.map((_, index) => <li className="flex items-center gap-2" key={index}><span className={`grid size-6 place-items-center rounded-full font-bold text-white ${index === 0 ? "bg-emerald-500" : index === routeLocations.length - 1 ? "bg-red-500" : "bg-violet-500"}`}>{routePointLabel(index)}</span><span>{index === 0 ? "Départ" : index === routeLocations.length - 1 ? "Arrivée actuelle" : `Étape ${index}`}</span></li>)}
          {routeClosed
            ? <li className="flex items-center gap-2 font-semibold text-emerald-500"><span className="grid size-6 place-items-center rounded-full border border-emerald-500 font-bold">A</span><span>Boucle terminée au point A</span></li>
            : <li className="flex items-center gap-2 text-muted"><span className="grid size-6 place-items-center rounded-full border border-dashed font-bold">+</span><span>{routeLocations.length >= 2 ? "Ajoutez une étape ou cliquez sur A pour terminer" : routeLocations.length ? `Cliquez sur une ${routeMode === "PEDESTRIAN" ? "voie piétonne ou un trottoir" : "route"} pour ajouter une étape` : `Cliquez sur une ${routeMode === "PEDESTRIAN" ? "voie piétonne ou un trottoir" : "route"} pour placer le départ`}</span></li>}
        </ol>
        {routeMode === "VEHICLE" ? <label className="grid gap-1 text-xs font-semibold">Vitesse maximale du véhicule
          <span className="flex items-center gap-2"><input aria-label="Vitesse maximale du véhicule" className="h-9 min-w-0 flex-1 rounded-lg border bg-canvas px-3 font-normal" min="0" onChange={(event) => setVehicleMaxSpeed(event.target.value)} type="number" value={vehicleMaxSpeed} /><span className="text-muted">km/h</span></span>
          <span className="font-normal text-muted">0 = aucune limite propre au véhicule</span>
        </label> : <label className="grid gap-1 text-xs font-semibold">Vitesse de marche
          <span className="flex items-center gap-2"><input aria-label="Vitesse de marche" className="h-9 min-w-0 flex-1 rounded-lg border bg-canvas px-3 font-normal" max="30" min="1" onChange={(event) => setWalkingSpeed(event.target.value)} type="number" value={walkingSpeed} /><span className="text-muted">km/h</span></span>
        </label>}
        {fastestRoute ? <><div className="grid grid-cols-2 gap-2"><span className="rounded-lg border bg-canvas px-3 py-2"><b className="block text-xs text-muted">Distance</b>{fastestRoute.distanceMeters < 1000 ? `${Math.round(fastestRoute.distanceMeters)} m` : `${(fastestRoute.distanceMeters / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km`}</span><span className="rounded-lg border bg-canvas px-3 py-2"><b className="block text-xs text-muted">Durée estimée</b>{routeDurationLabel(fastestRoute.durationSeconds)}</span></div>{fastestVehicleRoute ? <p className="text-[0.7rem] text-muted">{fastestVehicleRoute.legCount} tronçon{fastestVehicleRoute.legCount > 1 ? "s" : ""} · {fastestVehicleRoute.intersectionCount} carrefour{fastestVehicleRoute.intersectionCount > 1 ? "s" : ""} · {fastestVehicleRoute.laneChanges} changement{fastestVehicleRoute.laneChanges > 1 ? "s" : ""} de voie</p> : <p className="text-[0.7rem] text-muted">{fastestPedestrianRoute!.legCount} tronçon{fastestPedestrianRoute!.legCount > 1 ? "s" : ""} · {fastestPedestrianRoute!.crossingCount} passage{fastestPedestrianRoute!.crossingCount > 1 ? "s" : ""} piéton{fastestPedestrianRoute!.crossingCount > 1 ? "s" : ""}</p>}</> : routeLocations.length >= 2 ? <p className="map-status-error text-xs" role="alert">{routeMode === "PEDESTRIAN" ? "Aucun cheminement piéton relié par des passages protégés." : "Aucun trajet compatible avec les sens de circulation."}</p> : null}
        {routeSelectionError ? <p className="map-status-error text-xs" role="alert">{routeMode === "PEDESTRIAN" ? "Aucune voie piétonne ni aucun trottoir à proximité." : "Aucune infrastructure routière à proximité."}</p> : null}
        <p className="text-[0.7rem] leading-5 text-muted">{routeMode === "PEDESTRIAN" ? "Cheminement limité aux voies dédiées, trottoirs et passages piétons." : "Estimation avec accélération 2,5 m/s², freinage 3,5 m/s², limitations, carrefours et choix de voie."} Après deux points, cliquez sur A pour boucler et terminer. Clic droit pour réinitialiser.</p>
      </section> : null}
      {selectedRoad ? <form aria-label="Informations de l’axe routier" className="grid gap-3 rounded-xl border bg-surface/95 p-4 shadow-xl backdrop-blur" onPointerDown={(event) => event.stopPropagation()} onSubmit={saveRoadAxis} onWheel={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between"><div><h2 className="font-semibold">Infrastructure routière</h2><p className="text-xs text-muted">Axe routier · {selectedRoadSegmentCount} segment{selectedRoadSegmentCount > 1 ? "s" : ""}</p></div><button aria-label="Fermer les informations routières" className="text-muted" onClick={() => { setSelectedRoadIds([]); setSaveStatus("idle"); }} type="button">×</button></div>
        <label className="grid gap-1 text-xs"><span>Nom</span><input className="rounded-lg border bg-canvas px-3 py-2" defaultValue={selectedRoad.name} disabled={!editingAllowed} key={`${selectedRoad.id}-road-name`} name="name" onChange={() => setSaveStatus("idle")} required /></label>
        <label className="grid gap-1 text-xs"><span>Description</span><textarea className="min-h-20 rounded-lg border bg-canvas px-3 py-2" defaultValue={selectedRoad.description} disabled={!editingAllowed} key={`${selectedRoad.id}-road-description`} name="description" onChange={() => setSaveStatus("idle")} /></label>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <RoadAxisPresetSelect disabled={!editingAllowed} initialPresetId={selectedRoadBasePresetId} key={`${selectedRoad.id}-road-preset`} onChange={() => setSaveStatus("idle")} presets={roadAxisPresets} />
          <span className="rounded-lg border bg-canvas px-3 py-2"><b className="block text-muted">Longueur de l’axe</b>{selectedRoadLength.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} m</span>
        </div>
        <label className="grid gap-1 text-xs"><span>Vitesse</span><span className="flex items-center gap-3"><span aria-label="Limitation de vitesse de l’axe" className="speed-limit-sign grid size-11 shrink-0 place-items-center rounded-full bg-white text-sm font-black text-slate-950 ring-1 ring-red-950/20">{selectedRoad.speed || selectedRoad.preset.defaultSpeed}</span><input className="h-10 min-w-0 flex-1 rounded-lg border bg-canvas px-3" defaultValue={selectedRoad.speed || selectedRoad.preset.defaultSpeed} disabled={!editingAllowed} max="300" min="1" name="speed" onChange={() => setSaveStatus("idle")} required type="number" /><span>km/h</span></span></label>
        {editingAllowed ? <div className="grid grid-cols-2 gap-2">
          <button className={`rounded-lg px-3 py-2 text-sm font-semibold text-white transition active:scale-[0.98] ${saveStatus === "saved" ? "bg-emerald-600" : saveStatus === "error" ? "bg-red-600" : "bg-accent hover:bg-accent-strong"}`} type="submit">{saveStatus === "saving" ? "Enregistrement…" : saveStatus === "saved" ? "Enregistré" : "Enregistrer"}</button>
          <button className="rounded-lg border border-red-500/40 px-3 py-2 text-sm font-semibold text-red-500 transition hover:bg-red-500/10 active:scale-[0.97]" onClick={() => void deleteSelectedRoadAxis()} type="button">Supprimer l’axe</button>
        </div> : null}
        <div aria-live="polite" className="min-h-4 text-center text-xs">{saveStatus === "error" ? <span className="text-red-500" role="alert">Échec de l’enregistrement.</span> : saveStatus === "saved" ? <span className="text-emerald-500">Modifications enregistrées.</span> : null}</div>
      </form> : null}
      {selectedArea ? <form className="grid gap-3 rounded-xl border bg-surface/95 p-4 shadow-xl backdrop-blur" onPointerDown={(event) => event.stopPropagation()} onSubmit={saveArea} onWheel={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between"><h2 className="font-semibold">{selectedAreaKind === "WATER" ? "Étendue d’eau" : selectedAreaKind === "RELIEF" ? "Relief" : "Forêt"}</h2><button aria-label="Fermer les informations" className="text-muted" onClick={() => { setSelectedAreaIds([]); setSelectedAreaKind(null); setSaveStatus("idle"); }} type="button">×</button></div>
        <label className="grid gap-1 text-xs"><span>Nom</span><input className="rounded-lg border bg-canvas px-3 py-2" defaultValue={selectedArea.name} disabled={!editingAllowed} key={`${selectedArea.id}-name`} name="name" onChange={() => setSaveStatus("idle")} required /></label>
        <label className="grid gap-1 text-xs"><span>Description</span><textarea className="min-h-24 rounded-lg border bg-canvas px-3 py-2" defaultValue={selectedArea.description} disabled={!editingAllowed} key={`${selectedArea.id}-description`} name="description" onChange={() => setSaveStatus("idle")} /></label>
        {editingAllowed ? <>
          <div className="grid grid-cols-2 gap-2">
            <button className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-white shadow-sm transition duration-200 active:scale-[0.97] disabled:cursor-wait disabled:opacity-80 ${saveStatus === "saved" ? "bg-emerald-600" : saveStatus === "error" ? "bg-red-600" : "bg-accent hover:bg-accent-strong"}`} disabled={saveStatus === "saving"} type="submit">
              {saveStatus === "saving" ? <svg aria-hidden="true" className="size-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-30" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" /><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeLinecap="round" strokeWidth="3" /></svg> : saveStatus === "saved" ? <svg aria-hidden="true" className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" /></svg> : <svg aria-hidden="true" className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 4h12l2 2v14H5V4Zm3 0v6h8V4M8 20v-6h8v6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>}
              {saveStatus === "saving" ? "Enregistrement…" : saveStatus === "saved" ? "Enregistré" : "Enregistrer"}
            </button>
            <button className="rounded-lg border border-red-500/40 px-3 py-2 text-sm font-semibold text-red-500 transition hover:bg-red-500/10 active:scale-[0.97]" onClick={deleteSelectedObject} type="button">Supprimer l’objet</button>
          </div>
          <div aria-live="polite" className="min-h-5 text-center text-xs font-medium">
            {saveStatus === "saved" ? <span className="map-status-success">Modifications enregistrées.</span> : saveStatus === "error" ? <span className="map-status-error" role="alert">Échec de l’enregistrement. Réessayez.</span> : null}
          </div>
        </> : null}
      </form> : null}
      </div>
      {toolMode === "ROAD" && !mobileReadOnly ? <div className="road-toolbox absolute bottom-4 left-1/2 z-20 grid w-[min(78rem,calc(100%-2rem))] -translate-x-1/2 gap-2" onPointerDown={(event) => event.stopPropagation()} onWheel={(event) => event.stopPropagation()}>
        <div className="road-toolbox-top grid grid-cols-2 gap-2">
          <div aria-label="Limitation de vitesse" className="flex min-w-0 items-center justify-center gap-3 rounded-2xl border bg-surface/95 p-2 shadow-xl backdrop-blur-xl" role="group">
            <div aria-hidden="true" className="speed-limit-sign grid size-11 shrink-0 place-items-center rounded-full bg-white text-sm font-black text-slate-950 ring-1 ring-red-950/20">{roadSpeed || selectedRoadPreset.defaultSpeed}</div>
            <label className="flex min-w-0 items-center gap-2 text-xs font-semibold text-muted"><span className="hidden sm:inline">Vitesse</span><input aria-label="Vitesse maximale" className="h-9 w-20 rounded-lg border bg-canvas px-2 text-center font-mono text-ink" inputMode="numeric" min="1" onChange={(event) => setRoadSpeed(event.target.value)} placeholder={String(selectedRoadPreset.defaultSpeed)} type="number" value={roadSpeed} /><span>km/h</span></label>
            {roadDrawingMethod === "ROUNDABOUT" ? <label className="flex min-w-0 items-center gap-2 border-l pl-3 text-xs font-semibold text-muted"><span className="hidden sm:inline">Rayon intérieur</span><input aria-label="Rayon intérieur du rond-point" className="h-9 w-20 rounded-lg border bg-canvas px-2 text-center font-mono text-ink" inputMode="decimal" min="2" onChange={(event) => setRoundaboutRadius(event.target.value)} placeholder={String(defaultRoundaboutRadius)} step="0.5" type="number" value={roundaboutRadius} /><span>m</span></label> : null}
          </div>
          <div aria-label="Méthode de tracé routier" className="flex min-w-0 items-center justify-center gap-2 rounded-2xl border bg-surface/95 p-2 shadow-xl backdrop-blur-xl" role="toolbar">
            <span className="hidden text-[0.65rem] font-semibold text-muted xl:block">Tracé</span>
            <button aria-label="Segments droits" aria-pressed={roadDrawingMethod === "STRAIGHT"} className="group relative grid size-9 shrink-0 place-items-center rounded-lg border text-muted transition aria-pressed:border-amber-400 aria-pressed:bg-amber-400/15 aria-pressed:text-amber-300" onClick={() => setRoadDrawingMethod("STRAIGHT")} type="button"><svg aria-hidden="true" className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 18 11 7l9 9" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" /><circle cx="4" cy="18" fill="currentColor" r="2" stroke="none" /><circle cx="11" cy="7" fill="currentColor" r="2" stroke="none" /><circle cx="20" cy="16" fill="currentColor" r="2" stroke="none" /></svg><ShortcutTooltip shortcut="D">Segments droits entre des points</ShortcutTooltip></button>
            <button aria-label="Courbes" aria-pressed={roadDrawingMethod === "CURVE"} className="group relative grid size-9 shrink-0 place-items-center rounded-lg border text-muted transition aria-pressed:border-amber-400 aria-pressed:bg-amber-400/15 aria-pressed:text-amber-300" onClick={() => setRoadDrawingMethod("CURVE")} type="button"><svg aria-hidden="true" className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 18C5 7 16 5 20 15" strokeLinecap="round" strokeWidth="2" /><path d="M4 18 7 6m13 9-2-9" opacity=".45" strokeDasharray="2 2" strokeWidth="1" /><circle cx="4" cy="18" fill="currentColor" r="2" stroke="none" /><circle cx="20" cy="15" fill="currentColor" r="2" stroke="none" /><circle cx="7" cy="6" fill="currentColor" opacity=".6" r="1.3" stroke="none" /><circle cx="18" cy="6" fill="currentColor" opacity=".6" r="1.3" stroke="none" /></svg><ShortcutTooltip shortcut="C">Courbes contrôlées par des poignées</ShortcutTooltip></button>
            <button aria-label="Droit puis courbe automatique" aria-pressed={roadDrawingMethod === "STRAIGHT_CURVE"} className="group relative grid size-9 shrink-0 place-items-center rounded-lg border text-muted transition aria-pressed:border-amber-400 aria-pressed:bg-amber-400/15 aria-pressed:text-amber-300" onClick={() => setRoadDrawingMethod("STRAIGHT_CURVE")} type="button"><svg aria-hidden="true" className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 18h7c5.5 0 4-10 11-10" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" /><path d="M8 15v6m8-12 4 3" opacity=".5" strokeDasharray="2 2" strokeWidth="1" /><circle cx="3" cy="18" fill="currentColor" r="2" stroke="none" /><circle cx="21" cy="8" fill="currentColor" r="2" stroke="none" /></svg><ShortcutTooltip shortcut="A">Premier segment droit, puis courbe tangente ou droite si elle est presque alignée</ShortcutTooltip></button>
            <button aria-label="Tracé à main levée" aria-pressed={roadDrawingMethod === "FREEHAND"} className="group relative grid size-9 shrink-0 place-items-center rounded-lg border text-muted transition aria-pressed:border-amber-400 aria-pressed:bg-amber-400/15 aria-pressed:text-amber-300" onClick={() => setRoadDrawingMethod("FREEHAND")} type="button"><svg aria-hidden="true" className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 16c3-8 5 4 8-4s5 4 10-5" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" /><path d="m18 5 3 2-2 3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.4" /></svg><ShortcutTooltip shortcut="M">Suivre le geste avec un tracé automatiquement lissé</ShortcutTooltip></button>
            <button aria-label="Rond-point" aria-pressed={roadDrawingMethod === "ROUNDABOUT"} className="group relative grid size-9 shrink-0 place-items-center rounded-lg border text-muted transition aria-pressed:border-amber-400 aria-pressed:bg-amber-400/15 aria-pressed:text-amber-300" onClick={() => { clearRoadDraft(); setRoadDrawingMethod("ROUNDABOUT"); }} type="button"><svg aria-hidden="true" className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M18.8 7.5A8 8 0 1 0 20 12" strokeLinecap="round" strokeWidth="2" /><path d="m16.5 5.5 2.5 2.2.6-3.3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" /><circle cx="12" cy="12" fill="currentColor" opacity=".18" r="3.2" stroke="none" /></svg><ShortcutTooltip shortcut="O">Placer un rond-point à sens unique antihoraire</ShortcutTooltip></button>
            <span aria-hidden="true" className="h-7 border-l" />
            <span className="hidden text-[0.65rem] font-semibold text-muted xl:block">Snap</span>
            <button aria-label="Sans magnétisme" aria-pressed={roadSnapMode === "NONE"} className="group relative grid size-9 shrink-0 place-items-center rounded-lg border text-muted transition aria-pressed:border-sky-400 aria-pressed:bg-sky-400/15 aria-pressed:text-sky-300" onClick={() => setRoadSnapMode("NONE")} type="button"><svg aria-hidden="true" className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M7 3v8a5 5 0 0 0 10 0V3M7 7h4m2 0h4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" /><path d="m4 4 16 16" stroke="#ef4444" strokeLinecap="round" strokeWidth="2.2" /></svg><ShortcutTooltip shortcut="X">Aucun magnétisme</ShortcutTooltip></button>
            <button aria-label="Magnétisme sur la grille" aria-pressed={roadSnapMode === "GRID"} className="group relative grid size-9 shrink-0 place-items-center rounded-lg border text-muted transition aria-pressed:border-sky-400 aria-pressed:bg-sky-400/15 aria-pressed:text-sky-300" onClick={() => { setRoadSnapMode("GRID"); setGridVisibility(true); }} type="button"><svg aria-hidden="true" className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 3h18v18H3V3Zm6 0v18m6-18v18M3 9h18M3 15h18" opacity=".65" strokeWidth="1.2" /><path d="M12 5v8m-3-3 3 3 3-3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" /><circle cx="12" cy="15" fill="#38bdf8" r="2.2" stroke="none" /></svg><ShortcutTooltip shortcut="G">Accrocher les points à la grille</ShortcutTooltip></button>
            <button aria-label="Magnétisme sur les routes" aria-pressed={roadSnapMode === "ROADS"} className="group relative grid size-9 shrink-0 place-items-center rounded-lg border text-muted transition aria-pressed:border-sky-400 aria-pressed:bg-sky-400/15 aria-pressed:text-sky-300" onClick={() => setRoadSnapMode("ROADS")} type="button"><svg aria-hidden="true" className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 7h18M3 11h18" opacity=".65" strokeWidth="1.7" /><path d="M12 21V14m-3 3 3-3 3 3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" /><circle cx="12" cy="9" fill="#38bdf8" r="2.3" stroke="none" /></svg><ShortcutTooltip shortcut="R">Accrocher aux routes, puis aux intersections visibles de la grille</ShortcutTooltip></button>
            <span aria-hidden="true" className="h-7 border-l" />
            <button aria-label="Quitter le tracé" className="group relative grid size-9 shrink-0 place-items-center rounded-lg border border-red-400/40 text-red-400 transition hover:bg-red-500/15" onClick={exitRoadDrawing} type="button"><svg aria-hidden="true" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" strokeWidth="2" /></svg><ControlTooltip>Effacer le tracé en cours et quitter l’outil</ControlTooltip></button>
          </div>
        </div>
        <div aria-label="Préréglages routiers" className="road-presets-toolbar flex min-w-0 items-center gap-2 overflow-visible rounded-2xl border bg-surface/95 p-2 shadow-2xl shadow-black/20 backdrop-blur-xl" role="toolbar">
          <div className="road-preset-summary w-52 shrink-0 border-r pr-3 text-xs"><span className="block font-semibold text-amber-400">Preset sélectionné</span><span className="block truncate text-muted">{selectedRoadPreset.name}</span><span className="mt-1 block font-medium text-ink">Largeur : {roadPresetWidthMeters(selectedRoadPreset).toLocaleString("fr-FR")} m</span></div>
          <div aria-label="Catégories de presets" className="flex shrink-0 gap-1 border-r pr-2" role="group">{(["PEDESTRIAN", "URBAN", "RURAL", "CUSTOM"] as const).map((category) => <button aria-label={ROAD_CATEGORY_LABELS[category]} aria-pressed={roadPresetSection === category} className="group relative grid size-12 shrink-0 place-items-center rounded-xl border text-muted transition hover:border-amber-400/60 aria-pressed:border-amber-400 aria-pressed:bg-amber-400/15 aria-pressed:text-amber-300" key={category} onClick={() => setRoadPresetSection(category)} title={ROAD_CATEGORY_LABELS[category]} type="button"><RoadCategoryIcon category={category} /><ControlTooltip>{ROAD_CATEGORY_LABELS[category]}</ControlTooltip></button>)}</div>
          <div aria-label="Liste des presets routiers" className="road-preset-scroll flex h-20 min-w-0 flex-1 items-start gap-2 overflow-x-scroll overflow-y-hidden px-0.5 pt-1" role="group">
            {visibleRoadPresets.map((preset) => <div className="group/preset relative h-16 w-24 shrink-0" key={preset.id}><button aria-label={preset.name} aria-pressed={roadPresetId === preset.id} className="group grid size-full place-items-center overflow-hidden rounded-xl border text-muted transition hover:border-amber-400/60 aria-pressed:border-amber-400 aria-pressed:bg-amber-400/15" onClick={() => { clearRoadDraft(); setRoadPresetId(preset.id); }} title={preset.name} type="button"><RoadPresetPreview className="h-[3.75rem] w-[5.5rem] scale-[1.3]" preset={preset} /><span className="pointer-events-none absolute bottom-[calc(100%+.5rem)] left-1/2 z-50 w-max max-w-64 -translate-x-1/2 rounded-lg border bg-surface px-2 py-1 text-xs font-medium text-ink opacity-0 shadow-xl transition group-hover:opacity-100 group-focus-visible:opacity-100" role="tooltip">{preset.name}{preset.isCustom ? " · custom" : ""} · {roadPresetWidthMeters(preset).toLocaleString("fr-FR")} m</span></button>{preset.isCustom && editingAllowed ? <button aria-label={`Supprimer le preset ${preset.name}`} className="absolute right-1 top-1 grid size-6 place-items-center rounded-md border border-red-400/50 bg-surface/95 text-red-400 opacity-0 shadow-md transition hover:bg-red-500 hover:text-white focus-visible:opacity-100 group-hover/preset:opacity-100" onClick={() => void deleteCustomRoadPreset(preset)} title="Supprimer ce preset" type="button"><svg aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 7h16m-10 4v6m4-6v6M9 7l1-3h4l1 3m3 0-1 13H7L6 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg></button> : null}</div>)}
            {editingAllowed ? <button aria-label="Créer un preset personnalisé" className="group relative grid h-16 w-24 shrink-0 place-items-center rounded-xl border border-dashed text-violet-400 transition hover:border-violet-400 hover:bg-violet-400/10" onClick={() => setRoadPresetEditorOpen(true)} type="button"><svg aria-hidden="true" className="size-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" strokeLinecap="round" strokeWidth="2" /></svg><ControlTooltip>Créer un preset personnalisé</ControlTooltip></button> : null}
          </div>
        </div>
      </div> : null}
      {roadPresetEditorOpen && editingAllowed ? <RoadPresetEditor mapId={mapId} onClose={() => setRoadPresetEditorOpen(false)} onCreated={(preset) => { setCustomRoadPresets((current) => [...current, preset]); setRoadPresetId(preset.id); setRoadPresetSection("CUSTOM"); }} /> : null}
      {toolMode === "NAVIGATION" ? <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 -translate-x-1/2 rounded-full border bg-surface/80 px-4 py-2 text-xs text-muted backdrop-blur">
        Glisser pour déplacer · Molette ou pincement pour zoomer
      </div> : null}
      {children}
    </section>
  );
}
