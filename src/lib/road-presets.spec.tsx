/// <reference types="jest" />
import { renderToStaticMarkup } from "react-dom/server";

import { RoadPresetPreview } from "@/components/road-preset-preview";
import { mergeRoadContinuations, mergeRoundaboutFragments, pointAlongPolyline, roadAxisAtPoint, RoadAxisHighlight, RoadNetworkOverlay, RoadSegmentGraphic, RoadSegmentLayer, RoadThemeDefs, type RoadSegmentData } from "@/components/road-segment-layer";
import { centerInteriorRoadSnap, connectedRoadAxisIds, curvePoints, doubleTangentCurvePoints, nearestRoadSnap, roadContainsPoint, roadEndpointTangent, roadEndTangent, roadIntersections, roadPolylineLength, roundaboutPoints, smoothFreehandPoints, splitRoadsAtIntersections } from "@/lib/road-network";
import { asRoundaboutPreset, BUILT_IN_ROAD_PRESETS, defaultRoundaboutInnerRadius, ROAD_CATEGORY_LABELS, ROAD_MEDIAN_LABELS, roadPresetWidthMeters, roadSnapOffsets, type RoadPresetData } from "@/lib/road-presets";

const custom = (overrides: Partial<RoadPresetData>): RoadPresetData => ({
  id: "test",
  name: "Test",
  category: "URBAN",
  lanesForward: 1,
  lanesBackward: 1,
  divided: false,
  medianWidth: 0,
  medianType: "NONE",
  sidewalkLeft: false,
  sidewalkRight: false,
  cycleTrackLeft: false,
  cycleTrackRight: false,
  motorway: false,
  defaultSpeed: 50,
  isCustom: true,
  ...overrides,
});

describe("road presets", () => {
  it("falls back to the final segment when a sample target exceeds the polyline", () => {
    expect(pointAlongPolyline([{ x: 0, y: 0 }, { x: 10, y: 0 }], 20)).toEqual({
      point: { x: 10, y: 0 },
      angle: 0,
    });
  });

  it("defines deterministic surface patterns without unbounded SVG filters", () => {
    const markup = renderToStaticMarkup(<svg><defs><RoadThemeDefs /></defs></svg>);
    expect(markup).not.toContain("<filter");
    expect(markup).not.toContain("feTurbulence");
    expect(markup).toContain('id="mapper-road-asphalt-road"');
    expect(markup).toContain('id="mapper-road-gravel-road"');
    expect(markup.match(/data-road-surface-pattern="gravel"/g)).toHaveLength(4);
    expect(markup).toContain("<ellipse");
    expect(markup).toContain('height="3.132"');
    expect(markup).toContain('transform="scale(.58)"');
    expect(markup).toContain("var(--map-road-gravel-highlight, #cbd5e1)");
    expect(markup).toContain('id="mapper-road-paved-road"');
    expect(markup).toContain('id="mapper-road-paved-sidewalk"');
    expect(markup).toContain('id="mapper-road-paved-cycle"');
    expect(markup).toContain('height="1.6" id="mapper-road-paved-road"');
    expect(markup).toContain('patternUnits="userSpaceOnUse"');
  });

  it("provides the complete categorized built-in catalogue", () => {
    expect(BUILT_IN_ROAD_PRESETS.filter((preset) => preset.category === "PEDESTRIAN").length).toBeGreaterThanOrEqual(4);
    expect(BUILT_IN_ROAD_PRESETS.filter((preset) => preset.category === "URBAN").length).toBeGreaterThanOrEqual(6);
    expect(BUILT_IN_ROAD_PRESETS.filter((preset) => preset.category === "RURAL").length).toBeGreaterThanOrEqual(8);
    expect(BUILT_IN_ROAD_PRESETS.every((preset) => !preset.isCustom)).toBe(true);
    expect(BUILT_IN_ROAD_PRESETS.filter((preset) => preset.id.startsWith("rural-divided")).every((preset) => preset.medianType === "NONE")).toBe(true);
    expect(BUILT_IN_ROAD_PRESETS.filter((preset) => preset.motorway).every((preset) => !preset.sidewalkLeft && !preset.sidewalkRight && !preset.cycleTrackLeft && !preset.cycleTrackRight)).toBe(true);
    expect(ROAD_CATEGORY_LABELS.CUSTOM).toBe("Presets customs");
    expect(ROAD_MEDIAN_LABELS.PAVED).toBe("Séparateur minéral");
  });

  it("generates coherent previews for asymmetric, pedestrian and separated roads", () => {
    const previews = [
      custom({ id: "back-only", lanesForward: 0, lanesBackward: 2 }),
      custom({ id: "forward-only", lanesForward: 3, lanesBackward: 0, sidewalkLeft: true }),
      custom({ id: "pedestrian", category: "PEDESTRIAN", cycleTrackRight: true }),
      custom({ id: "rural-cycle", category: "RURAL", cycleTrackLeft: true }),
      custom({ id: "grass", divided: true, medianType: "GRASS", medianWidth: 20 }),
      custom({ id: "planted", divided: true, medianType: "PLANTED", medianWidth: 0 }),
      custom({ id: "paved", divided: true, medianType: "PAVED", medianWidth: 4 }),
      custom({ id: "empty", divided: true, medianType: "NONE", medianWidth: 4 }),
      custom({ id: "motorway", category: "RURAL", lanesForward: 3, lanesBackward: 3, divided: true, medianType: "NONE", medianWidth: 5, motorway: true }),
      custom({ id: "motorway-forward", category: "RURAL", lanesForward: 2, lanesBackward: 0, divided: true, medianType: "NONE", medianWidth: 5, motorway: true }),
      custom({ id: "motorway-backward", category: "RURAL", lanesForward: 0, lanesBackward: 2, divided: true, medianType: "NONE", medianWidth: 5, motorway: true }),
    ];
    const markup = previews.map((preset) => renderToStaticMarkup(<RoadPresetPreview preset={preset} />)).join("");
    expect(markup).toContain("#EDE8D0");
    expect(markup).toContain("#10ac84");
    expect(markup).toContain("#4d7c0f");
    expect(markup).toContain("#166534");
    expect(markup).toContain("#78716c");
    expect(markup).toContain('data-road-feature="emergency-lane"');
    expect(markup).toContain('data-road-feature="safety-barriers"');
    expect(markup).toContain('data-barrier-clearance="1.25"');
    expect(markup).toContain('class="h-12 w-12"');
    const twoWayMotorway = renderToStaticMarkup(<RoadPresetPreview preset={previews[8]} />);
    const forwardMotorway = renderToStaticMarkup(<RoadPresetPreview preset={previews[9]} />);
    const backwardMotorway = renderToStaticMarkup(<RoadPresetPreview preset={previews[10]} />);
    expect(twoWayMotorway.match(/data-road-feature="safety-barriers"/g)).toHaveLength(2);
    expect(forwardMotorway.match(/data-road-feature="safety-barriers"/g)).toHaveLength(1);
    expect(backwardMotorway.match(/data-road-feature="safety-barriers"/g)).toHaveLength(1);
  });

  it("calculates the total width from every road structure component", () => {
    expect(roadPresetWidthMeters(custom({ category: "PEDESTRIAN", lanesForward: 1, lanesBackward: 1, cycleTrackRight: true }))).toBe(4.5);
    expect(roadPresetWidthMeters(custom({ category: "URBAN", lanesForward: 2, lanesBackward: 1, sidewalkLeft: true, sidewalkRight: true, cycleTrackLeft: true }))).toBe(14.1);
    expect(roadPresetWidthMeters(custom({ category: "RURAL", lanesForward: 1, lanesBackward: 1, cycleTrackRight: true }))).toBe(9.5);
    expect(roadPresetWidthMeters(custom({ category: "RURAL", lanesForward: 3, lanesBackward: 3, divided: true, medianWidth: 5, motorway: true }))).toBe(32.5);
    expect(roadPresetWidthMeters(custom({ category: "RURAL", lanesForward: 2, lanesBackward: 0, divided: true, medianWidth: 5, motorway: true }))).toBe(11);
  });

  it("builds a closed, counterclockwise and coherent roundabout from a road preset", () => {
    const source = custom({ id: "roundabout-source", lanesForward: 2, lanesBackward: 3, divided: true, medianWidth: 4, medianType: "PLANTED", sidewalkLeft: true, sidewalkRight: true });
    const roundabout = asRoundaboutPreset(source);
    expect(roundabout).toMatchObject({
      id: "roundabout-source-roundabout",
      name: "Rond-point · Test",
      lanesForward: 3,
      lanesBackward: 0,
      divided: false,
      medianWidth: 0,
      medianType: "NONE",
      sidewalkLeft: true,
      sidewalkRight: false,
    });
    expect(defaultRoundaboutInnerRadius(custom({ category: "PEDESTRIAN" }))).toBeGreaterThanOrEqual(4);
    expect(defaultRoundaboutInnerRadius(custom({ category: "URBAN" }))).toBeGreaterThanOrEqual(8);
    expect(defaultRoundaboutInnerRadius(custom({ category: "RURAL" }))).toBeGreaterThanOrEqual(15);
    expect(defaultRoundaboutInnerRadius(custom({ category: "RURAL", motorway: true }))).toBeGreaterThanOrEqual(25);

    const points = roundaboutPoints({ x: 10, y: 20 }, 8, 10);
    expect(points).toHaveLength(97);
    expect(points.at(-1)).toEqual(points[0]);
    expect(points[0]).toEqual({ x: 23, y: 20 });
    expect(points[1].y).toBeLessThan(points[0].y);
    const markup = renderToStaticMarkup(<RoadSegmentGraphic road={{ id: "roundabout", name: "Rond-point", description: "", preset: roundabout, speed: 30, method: "CURVE", points }} />);
    expect(markup).not.toContain('data-road-end-treatment="global-semicircle"');
    expect(markup).toContain('data-road-feature="direction-arrow"');
    expect(markup).toContain('data-road-feature="aligned-paving"');
    expect(markup).toContain('data-road-paving-seam="transverse"');
    expect(markup).toContain('opacity="var(--map-road-urban-paving-opacity, 0)"');
    expect(markup).toContain('data-road-band="left-sidewalk"');
    expect(markup).not.toContain('data-road-band="right-sidewalk"');
    expect(markup.match(/data-road-feature="direction-arrow"/g)).toHaveLength(12);
    const sidewalkLoop = markup.match(/d="([^"]+)"[^>]*data-road-band="left-sidewalk"/)?.[1];
    expect(sidewalkLoop?.endsWith("Z")).toBe(true);

    const crossingRoad: RoadSegmentData = { id: "road-below", name: "Route existante", description: "", preset: source, speed: 50, method: "STRAIGHT", points: [{ x: -30, y: 20 }, { x: 50, y: 20 }] };
    const renderedRoundaboutPoints = roundaboutPoints({ x: 10, y: 20 }, 8, roadPresetWidthMeters(roundabout));
    const layer = renderToStaticMarkup(<RoadSegmentLayer roads={[crossingRoad, { id: "roundabout", name: "Rond-point", description: "", preset: roundabout, speed: 30, method: "CURVE", points: renderedRoundaboutPoints }]} />);
    expect(layer).toContain('data-roundabout-clearance="roundabout"');
    expect(layer).toContain('r="8"');
    expect(layer).toContain('mask="url(#road-roundabout-mask-');
    expect(layer).toContain('data-road-roundabout-mask-bounds="true"');
    expect(layer).not.toContain('20000000');
    expect(layer).not.toContain('-10000000');
    const roundaboutRoad: RoadSegmentData = { id: "roundabout", name: "Rond-point", description: "", preset: roundabout, speed: 30, method: "CURVE", points: renderedRoundaboutPoints };
    const roundaboutIntersections = roadIntersections([crossingRoad, roundaboutRoad]);
    const overlay = renderToStaticMarkup(<RoadNetworkOverlay intersections={roundaboutIntersections} pedestrianDebug roadDebug={false} roads={[crossingRoad, roundaboutRoad]} />);
    expect(overlay.match(/data-road-roundabout-crosswalk="true"/g)).toHaveLength(2);
    expect(overlay.match(/data-road-roundabout-crosswalk-path="sidewalk-arc"/g)).toHaveLength(2);
    expect(overlay).toContain('data-road-debug-path-kind="sidewalk-left"');
    expect(overlay).toContain('data-road-debug-path-kind="sidewalk-connection"');
    expect(overlay).toContain('data-road-debug-path-kind="crosswalk"');
    expect(overlay).toContain('data-road-debug-road="roundabout"');
    expect(overlay).not.toContain('data-road-roundabout-approach-clearance="true"');
    expect(overlay).not.toContain('data-road-roundabout-sidewalk-connection="tangent-curve"');
    expect(overlay).not.toContain("NaN");
    expect(overlay).toContain('data-road-crosswalk-stripe="true"');
    expect(overlay).not.toContain('data-road-intersection-surface="true"');
    expect(overlay).not.toContain('data-road-crosswalk-junction="true"');

    const crossingVertical: RoadSegmentData = { ...crossingRoad, id: "road-vertical", points: [{ x: 10, y: -30 }, { x: 10, y: 70 }] };
    const replacementRoads = [crossingRoad, crossingVertical, roundaboutRoad];
    const replacementOverlay = renderToStaticMarkup(<RoadNetworkOverlay intersections={roadIntersections(replacementRoads)} pedestrianDebug={false} roadDebug={false} roads={replacementRoads} />);
    expect(replacementOverlay.match(/data-road-roundabout-crosswalk="true"/g)).toHaveLength(4);
    expect(replacementOverlay.match(/data-road-roundabout-crosswalk-path="sidewalk-arc"/g)).toHaveLength(4);
    expect(replacementOverlay).not.toContain('data-road-intersection-surface="true"');
    expect(replacementOverlay).not.toContain('data-road-crosswalk-junction="true"');

    const overlappingRoad = { ...crossingRoad, id: "road-overlapping" };
    const sharedContact = { point: renderedRoundaboutPoints[0], roadIds: [roundaboutRoad.id, crossingRoad.id, overlappingRoad.id], crosswalk: true, degree: 6 };
    const overlappingOverlay = renderToStaticMarkup(<RoadNetworkOverlay intersections={[sharedContact]} pedestrianDebug={false} roadDebug={false} roads={[crossingRoad, overlappingRoad, roundaboutRoad]} />);
    expect(overlappingOverlay.match(/data-road-roundabout-crosswalk="true"/g)).toHaveLength(2);

    const fragments = [
      { ...roundaboutRoad, id: "roundabout-fragment-a", points: renderedRoundaboutPoints.slice(0, 33) },
      { ...roundaboutRoad, id: "roundabout-fragment-b", points: renderedRoundaboutPoints.slice(32, 65).reverse() },
      { ...roundaboutRoad, id: "roundabout-fragment-c", points: renderedRoundaboutPoints.slice(64) },
    ];
    const rebuilt = mergeRoundaboutFragments(fragments);
    expect(rebuilt).toHaveLength(1);
    expect(rebuilt[0].points[0]).toEqual(rebuilt[0].points.at(-1));
    expect(rebuilt[0].sourceIds).toEqual(expect.arrayContaining(fragments.map((fragment) => fragment.id)));
    expect(connectedRoadAxisIds([crossingRoad, ...fragments], fragments[1].id)).toEqual(expect.arrayContaining(fragments.map((fragment) => fragment.id)));
    expect(connectedRoadAxisIds([crossingRoad, ...fragments], fragments[1].id)).toHaveLength(fragments.length);
    expect(connectedRoadAxisIds([{ ...roundaboutRoad, id: "empty-roundabout", points: [] }], "empty-roundabout")).toEqual(["empty-roundabout"]);
    const prepend = mergeRoundaboutFragments([
      { ...roundaboutRoad, id: "prepend-current", points: [{ x: 10, y: 0 }, { x: 20, y: 0 }], sourceIds: ["prepend-current-source"] },
      { ...roundaboutRoad, id: "prepend-candidate", points: [{ x: 0, y: 0 }, { x: 10, y: 0 }] },
    ]);
    expect(prepend[0].points).toEqual([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }]);
    expect(prepend[0].sourceIds).toContain("prepend-current-source");
    const prependReversed = mergeRoundaboutFragments([
      { ...roundaboutRoad, id: "reverse-current", points: [{ x: 10, y: 0 }, { x: 20, y: 0 }] },
      { ...roundaboutRoad, id: "reverse-candidate", points: [{ x: 10, y: 0 }, { x: 0, y: 0 }] },
    ]);
    expect(prependReversed[0].points).toEqual([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }]);
    const fragmentedOverlay = renderToStaticMarkup(<RoadNetworkOverlay intersections={[{ ...sharedContact, roadIds: [fragments[0].id, fragments[1].id, crossingRoad.id] }]} pedestrianDebug={false} roadDebug={false} roads={[crossingRoad, ...fragments]} />);
    expect(fragmentedOverlay.match(/data-road-roundabout-crosswalk="true"/g)).toHaveLength(1);
    expect(renderToStaticMarkup(<RoadSegmentLayer roads={[crossingRoad, ...fragments]} />).match(/data-road-continuous="true"/g)).toHaveLength(1);
    expect(splitRoadsAtIntersections([crossingRoad, roundaboutRoad]).filter((fragment) => fragment.source.id === roundaboutRoad.id)).toEqual([{ source: roundaboutRoad, points: roundaboutRoad.points }]);

    const leftContact = renderedRoundaboutPoints[48];
    const approach = { ...crossingRoad, id: "roundabout-approach", points: [{ x: leftContact.x - 30, y: leftContact.y }, leftContact] };
    const approachLayer = renderToStaticMarkup(<RoadSegmentLayer roads={[approach, roundaboutRoad]} />);
    expect(approachLayer).toContain('data-road-end-cap="start"');
    expect(approachLayer).not.toContain('data-road-end-cap="end"');
    const reverseApproach = { ...approach, id: "reverse-roundabout-approach", points: [...approach.points].reverse() };
    const reverseApproachLayer = renderToStaticMarkup(<RoadSegmentLayer roads={[reverseApproach]} roundaboutContext={[reverseApproach, roundaboutRoad]} />);
    expect(reverseApproachLayer).not.toContain('data-road-end-cap="start"');
    expect(reverseApproachLayer).toContain('data-road-end-cap="end"');
    expect(renderToStaticMarkup(<RoadSegmentGraphic endCaps={{ start: false, end: false }} road={approach} />)).not.toContain('data-road-end-treatment="global-semicircle"');

    const rightContact = renderedRoundaboutPoints[0];
    const throughFragments = [
      { ...crossingRoad, id: "left-of-roundabout", points: [{ x: leftContact.x - 30, y: leftContact.y }, leftContact] },
      { ...crossingRoad, id: "inside-roundabout", points: [leftContact, rightContact] },
      { ...crossingRoad, id: "right-of-roundabout", points: [rightContact, { x: rightContact.x + 30, y: rightContact.y }] },
      roundaboutRoad,
    ];
    expect(connectedRoadAxisIds(throughFragments, "left-of-roundabout")).toEqual(["left-of-roundabout"]);
    expect(connectedRoadAxisIds(throughFragments, "right-of-roundabout")).toEqual(["right-of-roundabout"]);
    const tangentApproach = { ...crossingRoad, id: "tangent-roundabout-approach", points: [{ x: rightContact.x, y: rightContact.y - 30 }, rightContact] };
    const tangentContact = { point: rightContact, roadIds: [roundaboutRoad.id, tangentApproach.id], crosswalk: true, degree: 3 };
    expect(renderToStaticMarkup(<RoadNetworkOverlay intersections={[tangentContact]} pedestrianDebug={false} roadDebug={false} roads={[tangentApproach, roundaboutRoad]} />)).not.toContain('data-road-roundabout-crosswalk="true"');

    const noSidewalkApproach = { ...crossingRoad, id: "no-sidewalk-roundabout-approach", preset: { ...source, sidewalkLeft: false, sidewalkRight: false }, points: [{ x: rightContact.x + 30, y: rightContact.y }, rightContact] };
    const noSidewalkContact = { point: rightContact, roadIds: [roundaboutRoad.id, noSidewalkApproach.id], crosswalk: true, degree: 3 };
    const noSidewalkOverlay = renderToStaticMarkup(<RoadNetworkOverlay intersections={[noSidewalkContact]} pedestrianDebug={false} roadDebug={false} roads={[noSidewalkApproach, roundaboutRoad]} />);
    expect(noSidewalkOverlay.match(/data-road-roundabout-crosswalk="true"/g)).toHaveLength(1);
    expect(noSidewalkOverlay).not.toContain('data-road-roundabout-sidewalk-connection="tangent-curve"');
    expect(noSidewalkOverlay).toContain('data-road-roundabout-crosswalk-path="sidewalk-arc"');
    expect(noSidewalkOverlay).not.toContain('data-road-roundabout-roadway-clearance="true"');
    expect(noSidewalkOverlay).not.toContain("NaN");

    const incompleteRoundabout = { ...roundaboutRoad, id: "incomplete-roundabout", points: renderedRoundaboutPoints.slice(0, 2) };
    const incompleteOverlay = renderToStaticMarkup(<RoadNetworkOverlay intersections={[{ ...sharedContact, roadIds: [incompleteRoundabout.id, crossingRoad.id] }]} pedestrianDebug={false} roadDebug={false} roads={[crossingRoad, incompleteRoundabout]} />);
    expect(incompleteOverlay).not.toContain('data-road-roundabout-crosswalk="true"');

    const bareRoundabout = { ...roundaboutRoad, id: "bare-roundabout", preset: asRoundaboutPreset(custom({ id: "bare", sidewalkLeft: false, sidewalkRight: false })) };
    const pedestrianApproach = { ...crossingRoad, id: "pedestrian-approach", preset: custom({ id: "pedestrian-approach", category: "PEDESTRIAN" as const }) };
    const bareIntersections = roadIntersections([pedestrianApproach, bareRoundabout]);
    expect(renderToStaticMarkup(<RoadNetworkOverlay intersections={bareIntersections} pedestrianDebug={false} roadDebug={false} roads={[pedestrianApproach, bareRoundabout]} />)).not.toContain('data-road-roundabout-crosswalk="true"');
  });

  it("stretches road cross-sections over their metric segment length", () => {
    const preset = custom({ id: "segment-preset", sidewalkLeft: true, sidewalkRight: true });
    const road = { id: "segment", name: "Rue test", description: "", preset, speed: 50, method: "STRAIGHT" as const, points: [{ x: 10, y: 20 }, { x: 110, y: 20 }] };
    const normal = renderToStaticMarkup(<RoadSegmentGraphic road={road} />);
    const preview = renderToStaticMarkup(<RoadSegmentGraphic preview road={road} />);
    const layer = renderToStaticMarkup(<RoadSegmentLayer roads={[road]} />);
    expect(normal).toContain('data-road-length="100"');
    expect(normal).toContain('data-road-width="9.6"');
    expect(normal).toContain('data-road-end-treatment="global-semicircle"');
    expect(normal.match(/data-road-end-sidewalk="true"/g)).toHaveLength(2);
    expect(normal).toContain('data-road-feature="schematic-outline"');
    expect(normal).toContain('stroke-width="var(--map-road-outline-width, 0px)"');
    expect(normal).not.toContain('data-road-feature="direction-arrow"');
    expect(preview).toContain('data-road-preview="true"');
    expect(preview).toContain('opacity="0.72"');
    expect(layer).toContain('data-road-id="segment"');
    const north = { ...road, id: "north", preset: custom({ id: "narrow", sidewalkLeft: true, sidewalkRight: true }), points: [{ x: 0, y: -50 }, { x: 0, y: 0 }] };
    const south = { ...road, id: "south", preset: custom({ id: "narrow", sidewalkLeft: true, sidewalkRight: true }), points: [{ x: 0, y: 0 }, { x: 0, y: 50 }] };
    const crossingPreset = custom({ id: "wide", lanesForward: 2, lanesBackward: 2, divided: true, medianWidth: 3, sidewalkLeft: true, sidewalkRight: true });
    const west = { ...road, id: "west", preset: crossingPreset, points: [{ x: -50, y: 0 }, { x: 0, y: 0 }] };
    const east = { ...road, id: "east", preset: crossingPreset, points: [{ x: 0, y: 0 }, { x: 50, y: 0 }] };
    const intersectionLayer = renderToStaticMarkup(<RoadSegmentLayer roads={[north, south, west, east]} />);
    expect(intersectionLayer.match(/data-road-end-cap=/g)).toHaveLength(4);
    expect(intersectionLayer.match(/data-road-end-sidewalk="true"/g)).toHaveLength(4);
    const selectedIntersectionLayer = renderToStaticMarkup(<RoadSegmentLayer roads={[north]} roundaboutContext={[north, south, west, east]} />);
    expect(selectedIntersectionLayer).toContain('data-road-end-cap="start"');
    expect(selectedIntersectionLayer).not.toContain('data-road-end-cap="end"');
    expect(renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, points: [] }} />)).toBe("");
    expect(renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, points: [{ x: 1, y: 1 }, { x: 1, y: 1 }] }} />)).toBe("");
    const oneWay = renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, preset: custom({ lanesForward: 1, lanesBackward: 0 }) }} />);
    const divided = renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, preset: custom({ lanesForward: 2, lanesBackward: 2, divided: true, medianWidth: 3, medianType: "PLANTED" }) }} />);
    const pedestrian = renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, preset: custom({ category: "PEDESTRIAN", lanesForward: 1, lanesBackward: 0 }) }} />);
    expect(oneWay).not.toContain('data-road-end-sidewalk="true"');
    expect(oneWay.match(/data-road-feature="direction-arrow"/g)).toHaveLength(2);
    expect(oneWay).toContain('data-road-feature="direction-arrow" fill="none" opacity="1"');
    expect(divided.match(/data-road-feature="direction-arrow"/g)).toHaveLength(8);
    expect(divided).toContain('opacity="var(--map-road-divided-arrow-opacity, 1)"');
    expect(pedestrian).not.toContain('data-road-feature="direction-arrow"');

    const structuralVariants = [
      custom({ id: "rural-equipped", category: "RURAL", lanesForward: 2, lanesBackward: 2, divided: true, medianWidth: 4, medianType: "GRASS", sidewalkLeft: true, sidewalkRight: true, cycleTrackLeft: true, cycleTrackRight: true }),
      custom({ id: "motorway-both", category: "RURAL", lanesForward: 2, lanesBackward: 2, divided: true, medianWidth: 4, medianType: "NONE", motorway: true }),
      custom({ id: "motorway-forward", category: "RURAL", lanesForward: 2, lanesBackward: 0, divided: true, medianWidth: 4, medianType: "GRASS", motorway: true }),
      custom({ id: "motorway-backward", category: "RURAL", lanesForward: 0, lanesBackward: 2, divided: false, motorway: true }),
      custom({ id: "paved", lanesForward: 1, lanesBackward: 1, divided: true, medianWidth: 2, medianType: "PAVED" }),
      custom({ id: "two-way", lanesForward: 1, lanesBackward: 1, divided: false }),
      custom({ id: "pedestrian-two-way", category: "PEDESTRIAN", lanesForward: 1, lanesBackward: 1, divided: false }),
      custom({ id: "empty-road", lanesForward: 0, lanesBackward: 0, divided: false }),
    ].map((variant, index) => ({ ...road, id: `variant-${index}`, preset: variant, points: [{ x: 0, y: 0 }, { x: 0, y: index === 0 ? 20 : 100 }] }));
    const structuralMarkup = renderToStaticMarkup(<RoadSegmentLayer roads={structuralVariants} />);
    expect(structuralMarkup).toContain("#4d7c0f");
    expect(structuralMarkup).toContain("#78716c");
    expect(structuralMarkup).toContain("#10ac84");
    expect(structuralMarkup).toContain('data-road-feature="emergency-lane"');
    expect(structuralMarkup).toContain('data-road-feature="safety-barriers"');
    expect(structuralMarkup).toContain('opacity="var(--map-road-barrier-opacity, 1)"');
    expect(structuralMarkup).toContain('opacity="var(--map-road-median-opacity, 1)"');
    expect(structuralMarkup).toContain('opacity="var(--map-road-lane-marking-opacity, 1)"');
    expect(structuralMarkup).toContain('data-road-feature="center-line"');
    expect(structuralMarkup).toContain('stroke-dasharray="var(--map-road-lane-dash, 5 4)"');
    expect(structuralMarkup).toContain("var(--map-road-motorway-surface");

    const continuousVariants = [
      custom({ id: "continuous-equipped", category: "RURAL", lanesForward: 2, lanesBackward: 2, divided: true, medianWidth: 4, medianType: "GRASS", sidewalkLeft: true, sidewalkRight: true, cycleTrackLeft: true, cycleTrackRight: true }),
      custom({ id: "continuous-planted", lanesForward: 2, lanesBackward: 2, divided: true, medianWidth: 3, medianType: "PLANTED" }),
      custom({ id: "continuous-pedestrian", category: "PEDESTRIAN", lanesForward: 1, lanesBackward: 1 }),
      custom({ id: "continuous-motorway", category: "RURAL", lanesForward: 2, lanesBackward: 2, divided: true, medianWidth: 4, motorway: true }),
      custom({ id: "continuous-motorway-forward", category: "RURAL", lanesForward: 2, lanesBackward: 0, divided: true, motorway: true }),
      custom({ id: "continuous-motorway-backward", category: "RURAL", lanesForward: 0, lanesBackward: 2, divided: true, motorway: true }),
    ].map((variant, index) => ({ ...road, id: `continuous-${index}`, preset: variant, points: [{ x: 0, y: index * 20 }, { x: 50, y: index * 20 }, { x: 100, y: index * 20 + 10 }] }));
    const continuousMarkup = renderToStaticMarkup(<RoadSegmentLayer roads={continuousVariants} />);
    expect(continuousMarkup).toContain('data-road-band="left-cycle"');
    expect(continuousMarkup).toContain('data-road-band="right-cycle"');
    expect(continuousMarkup).toContain('data-road-band="median"');
    expect(continuousMarkup).toContain('data-road-edge="left"');
    expect(continuousMarkup).toContain('data-road-edge="right"');
    expect(continuousMarkup).not.toContain("calc(");
    expect(continuousMarkup).toContain('data-road-feature="emergency-lane"');
    expect(continuousMarkup).toContain('data-road-feature="safety-barriers"');
    expect(continuousMarkup).toContain("var(--map-road-motorway-surface");
    expect(continuousMarkup).toContain("#4d7c0f");
    expect(continuousMarkup).toContain("#166534");
    expect(continuousMarkup).toContain("#EDE8D0");
  });

  it("calculates road geometry, intersections, axes and tangent curves", () => {
    const preset = custom({ sidewalkLeft: true });
    const road = (id: string, points: { x: number; y: number }[], overrides: Partial<RoadPresetData> = {}): RoadSegmentData => ({
      id, name: id, description: "", preset: { ...preset, ...overrides }, speed: 50, method: "STRAIGHT", points,
    });
    const horizontal = road("horizontal", [{ x: -10, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 }]);
    const vertical = road("vertical", [{ x: 0, y: -10 }, { x: 0, y: 10 }], { sidewalkLeft: false });
    const endpoint = road("endpoint", [{ x: 10, y: 0 }, { x: 10, y: 10 }]);
    const parallel = road("parallel", [{ x: -10, y: 20 }, { x: 10, y: 20 }]);
    const outside = road("outside", [{ x: 30, y: -10 }, { x: 30, y: 10 }]);

    expect(roadPolylineLength([])).toBe(0);
    expect(roadPolylineLength(horizontal.points)).toBe(20);
    expect(roadContainsPoint(horizontal, { x: 1, y: 4 })).toBe(true);
    expect(roadContainsPoint(horizontal, { x: 1, y: 10 })).toBe(false);
    expect(roadContainsPoint(road("point", [{ x: 1, y: 1 }, { x: 1, y: 1 }]), { x: 1, y: 1 })).toBe(true);
    expect(roadContainsPoint(road("ped", [{ x: 0, y: 0 }, { x: 10, y: 0 }], { category: "PEDESTRIAN" }), { x: 5, y: 3 })).toBe(true);

    const crossings = roadIntersections([horizontal, vertical, endpoint, parallel, outside]);
    expect(crossings.some((intersection) => intersection.point.x === 0 && intersection.point.y === 0 && intersection.degree === 4 && intersection.crosswalk)).toBe(true);
    expect(crossings.some((intersection) => intersection.point.x === 10 && intersection.point.y === 0 && intersection.degree === 2)).toBe(true);
    expect(roadIntersections([vertical, road("remote", [{ x: 20, y: -2 }, { x: 20, y: 2 }])])).toEqual([]);
    expect(roadIntersections([horizontal, parallel])).toEqual([]);
    expect(roadIntersections([horizontal, road("near-endpoint", [{ x: 10.0005, y: 0 }, { x: 10.0005, y: 5 }])])).toEqual([
      expect.objectContaining({ point: { x: 10, y: 0 }, degree: 2 }),
    ]);
    const selfCrossing = road("self-crossing", [{ x: -10, y: -10 }, { x: 10, y: 10 }, { x: -10, y: 10 }, { x: 10, y: -10 }]);
    const selfIntersection = roadIntersections([selfCrossing]);
    expect(selfIntersection).toEqual([expect.objectContaining({ point: { x: 0, y: 0 }, roadIds: ["self-crossing"], degree: 4 })]);
    expect(splitRoadsAtIntersections([selfCrossing])).toHaveLength(3);
    expect(roadIntersections([
      road("no-pedestrians", [{ x: -5, y: 0 }, { x: 5, y: 0 }], { sidewalkLeft: false, sidewalkRight: false }),
      road("right-sidewalk", [{ x: 0, y: -5 }, { x: 0, y: 5 }], { sidewalkLeft: false, sidewalkRight: true }),
    ])[0].crosswalk).toBe(true);
    const fragments = splitRoadsAtIntersections([horizontal, vertical]);
    expect(fragments).toHaveLength(4);
    expect(fragments.filter((fragment) => fragment.source.id === "horizontal").map((fragment) => roadPolylineLength(fragment.points))).toEqual([10, 10]);
    expect(splitRoadsAtIntersections([parallel])).toEqual([{ source: parallel, points: parallel.points }]);
    const empty = road("empty-road", []);
    expect(splitRoadsAtIntersections([empty])).toEqual([{ source: empty, points: [] }]);
    const degenerate = road("degenerate", [{ x: 1, y: 1 }, { x: 1, y: 1 }]);
    expect(splitRoadsAtIntersections([degenerate])).toEqual([{ source: degenerate, points: degenerate.points }]);
    const twiceCrossed = road("twice-crossed", [{ x: -10, y: 4 }, { x: 10, y: 4 }]);
    const leftCrossing = road("left-crossing", [{ x: -2, y: 0 }, { x: -2, y: 8 }]);
    const rightCrossing = road("right-crossing", [{ x: 2, y: 0 }, { x: 2, y: 8 }]);
    expect(splitRoadsAtIntersections([twiceCrossed, leftCrossing, rightCrossing]).filter((fragment) => fragment.source.id === "twice-crossed")).toHaveLength(3);

    const chainA = road("a", [{ x: -20, y: 0 }, { x: -10, y: 0 }]);
    const chainB = road("b", [{ x: -10, y: 0 }, { x: 0, y: 0 }]);
    const branch = road("branch", [{ x: -10, y: -10 }, { x: -10, y: 0 }]);
    expect(connectedRoadAxisIds([chainA, chainB], "a").sort()).toEqual(["a", "b"]);
    expect(connectedRoadAxisIds([chainA, chainB, branch], "a")).toEqual(["a"]);
    expect(connectedRoadAxisIds([chainA, chainB, { ...branch, speed: 30 }], "a")).toEqual(["a"]);
    expect(connectedRoadAxisIds([chainA, chainB, { ...branch, preset: custom({ id: "branch-type" }) }], "a")).toEqual(["a"]);
    expect(connectedRoadAxisIds([chainA, { ...chainB, speed: 30 }], "a")).toEqual(["a"]);
    expect(connectedRoadAxisIds([chainA, { ...chainB, preset: custom({ id: "another-type" }) }], "a")).toEqual(["a"]);
    expect(connectedRoadAxisIds([chainA], "missing")).toEqual(["missing"]);
    expect(connectedRoadAxisIds([road("empty", [])], "empty")).toEqual(["empty"]);

    expect(curvePoints({ x: 0, y: 0 }, { x: 0, y: 0 })).toHaveLength(2);
    const curved = curvePoints({ x: 0, y: 0 }, { x: 12, y: 12 });
    expect(curved.length).toBeGreaterThan(16);
    expect(curved[0]).toEqual({ x: 0, y: 0 });
    expect(curved.at(-1)).toEqual({ x: 12, y: 12 });
    const tangentCurve = curvePoints({ x: 0, y: 0 }, { x: 12, y: 12 }, { x: 10, y: 0 });
    expect(Math.abs(tangentCurve[1].y)).toBeLessThan(Math.abs(tangentCurve[1].x));
    expect(tangentCurve.every((point) => Math.abs(Math.hypot(point.x, point.y - 12) - 12) < 0.000001)).toBe(true);
    expect(curvePoints({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 0 }).length).toBeGreaterThan(16);
    expect(curvePoints({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 0 })).toEqual([{ x: 0, y: 0 }, { x: 10, y: 0 }]);
    expect(roadEndTangent(horizontal)).toEqual({ x: 10, y: 0 });
    const circularTangent = roadEndTangent(road("circular", tangentCurve));
    expect(Math.abs(circularTangent!.x)).toBeLessThan(0.000001);
    expect(circularTangent!.y).toBeGreaterThan(0);
    const reverseCurve = curvePoints({ x: 0, y: 0 }, { x: 12, y: -12 }, { x: 10, y: 0 });
    expect(roadEndTangent(road("reverse-circular", reverseCurve))!.y).toBeLessThan(0);
    expect(roadEndTangent(road("two-points", [{ x: 0, y: 0 }, { x: 4, y: 3 }]))).toEqual({ x: 4, y: 3 });
    expect(roadEndTangent(road("short", [{ x: 0, y: 0 }]))).toBeUndefined();
    expect(roadEndpointTangent(horizontal, { x: -10, y: 0 })).toEqual({ x: -10, y: 0 });
    expect(roadEndpointTangent(horizontal, { x: 10, y: 0 })).toEqual({ x: 10, y: 0 });
    expect(roadEndpointTangent(horizontal, { x: 0, y: 0 })).toBeUndefined();
    expect(roadEndpointTangent(road("short-endpoint", [{ x: 0, y: 0 }]), { x: 0, y: 0 })).toBeUndefined();
    const snapRoad = road("snap", [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }], { category: "PEDESTRIAN" });
    expect(nearestRoadSnap([snapRoad], { x: 2, y: 1 }, 5)).toEqual({ point: { x: 0, y: 0 }, roadId: "snap", endpoint: "START", lineOffset: 0, tangent: { x: 50, y: 0 } });
    expect(nearestRoadSnap([snapRoad, road("closer-endpoint", [{ x: 3, y: 0 }, { x: 20, y: 0 }])], { x: 2, y: 1 }, 5)?.roadId).toBe("closer-endpoint");
    expect(nearestRoadSnap([snapRoad], { x: 52, y: 4 }, 5)).toEqual({ point: { x: 52, y: 0 }, roadId: "snap", endpoint: null, lineOffset: 0, tangent: { x: 50, y: 0 } });
    expect(nearestRoadSnap([snapRoad], { x: 50, y: 20 }, 5)).toBeNull();
    expect(nearestRoadSnap([snapRoad], { x: 2, y: 1 }, 5, ["snap"])).toBeNull();
    expect(nearestRoadSnap([{ ...snapRoad, id: "empty-snap", points: [{ x: 0, y: 0 }] }], { x: 0, y: 0 }, 5)).toBeNull();
    expect(nearestRoadSnap([{ ...snapRoad, id: "degenerate-snap", points: [{ x: 0, y: 0 }, { x: 0, y: 0 }] }], { x: 1, y: 1 }, 5)?.roadId).toBe("degenerate-snap");
    const multiLane = road("multi-lane-snap", [{ x: 0, y: 0 }, { x: 100, y: 0 }], { lanesBackward: 2, lanesForward: 2, divided: true, medianWidth: 4 });
    const laneOffset = roadSnapOffsets(multiLane.preset).find((offset) => Math.abs(offset) > 1)!;
    expect(roadSnapOffsets(multiLane.preset).length).toBe(5);
    const laneSnap = nearestRoadSnap([multiLane], { x: 50, y: laneOffset + 0.1 }, 2);
    expect(laneSnap).toEqual({ point: { x: 50, y: laneOffset }, roadId: "multi-lane-snap", endpoint: null, lineOffset: laneOffset, tangent: { x: 100, y: 0 } });
    expect(centerInteriorRoadSnap(laneSnap)).toEqual({ point: { x: 50, y: 0 }, roadId: "multi-lane-snap", endpoint: null, lineOffset: 0, tangent: { x: 100, y: 0 } });
    expect(centerInteriorRoadSnap({ ...laneSnap!, endpoint: "END" })).toEqual({ ...laneSnap!, endpoint: "END" });
    expect(centerInteriorRoadSnap({ ...laneSnap!, lineOffset: 0 })).toEqual({ ...laneSnap!, lineOffset: 0 });
    expect(centerInteriorRoadSnap(null)).toBeNull();
    expect(roadSnapOffsets({ ...multiLane.preset, category: "PEDESTRIAN" })).toEqual([0]);
    expect(roadSnapOffsets(custom({ category: "RURAL", lanesBackward: 2, lanesForward: 2, divided: true, medianWidth: 4, cycleTrackLeft: true, motorway: true })).length).toBe(5);
    expect(roadSnapOffsets(custom({ category: "RURAL", lanesBackward: 0, lanesForward: 2, motorway: true })).length).toBe(3);
    expect(doubleTangentCurvePoints({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 0 })).toHaveLength(2);
    const doubleTangent = doubleTangentCurvePoints({ x: 0, y: 0 }, { x: 20, y: 20 }, { x: 10, y: 0 }, { x: -10, y: 0 });
    expect(doubleTangent).toHaveLength(33);
    expect(doubleTangent[0]).toEqual({ x: 0, y: 0 });
    expect(doubleTangent.at(-1)).toEqual({ x: 20, y: 20 });
    expect(Math.abs(doubleTangent[1].y)).toBeLessThan(Math.abs(doubleTangent[1].x));
    expect(doubleTangent.at(-1)!.x - doubleTangent.at(-2)!.x).toBeLessThan(0);
    expect(doubleTangentCurvePoints({ x: 0, y: 0 }, { x: 10, y: 5 }, { x: 0, y: 0 }, { x: 0, y: 0 })).toHaveLength(33);
    expect(smoothFreehandPoints([{ x: 0, y: 0 }, { x: 1, y: 1 }])).toHaveLength(2);
    const freehand = smoothFreehandPoints([{ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 10, y: 0 }]);
    expect(freehand[0]).toEqual({ x: 0, y: 0 });
    expect(freehand.at(-1)).toEqual({ x: 10, y: 0 });
    expect(freehand.length).toBeGreaterThan(3);
    const noisyFreehand = smoothFreehandPoints([
      { x: 0, y: 0 }, { x: 5, y: 6 }, { x: 10, y: -6 }, { x: 15, y: 6 }, { x: 20, y: -6 }, { x: 25, y: 0 },
    ]);
    expect(Math.max(...noisyFreehand.slice(1, -1).map((point) => Math.abs(point.y)))).toBeLessThan(2);
  });

  it("renders pedestrian crossings and optional pedestrian and vehicle debug axes", () => {
    const road = (id: string, preset: RoadPresetData, points = [{ x: -10, y: 0 }, { x: 10, y: 0 }]): RoadSegmentData => ({ id, name: id, description: "", preset, speed: 30, method: "STRAIGHT", points });
    const urban = road("urban", custom({ lanesForward: 2, lanesBackward: 1, sidewalkLeft: true, sidewalkRight: true }));
    const pedestrian = road("pedestrian", custom({ category: "PEDESTRIAN", lanesForward: 1, lanesBackward: 0 }), [{ x: 0, y: -10 }, { x: 0, y: 10 }]);
    const rural = road("rural", custom({ category: "RURAL", lanesForward: 1, lanesBackward: 1, divided: true, medianWidth: 2, cycleTrackLeft: true, motorway: true }), [{ x: -10, y: 5 }, { x: 10, y: 5 }]);
    const intersections = roadIntersections([urban, pedestrian]);
    const normal = renderToStaticMarkup(<RoadNetworkOverlay intersections={intersections} pedestrianDebug={false} roadDebug={false} roads={[urban, pedestrian]} />);
    expect(normal).toContain('data-road-crosswalk="true"');
    expect(normal).toContain('data-crosswalk-width="1.5"');
    expect(normal).toContain('data-road-crosswalk-junction="true"');
    expect(normal).toContain('opacity="var(--map-road-crosswalk-opacity, 1)"');
    expect(normal).toContain('data-road-crosswalk-stripe="true"');
    expect(normal).toContain('data-road-crosswalk-target="urban"');
    const crossingBackground = normal.slice(normal.indexOf('data-road-crosswalk-background="true"'), normal.indexOf('data-road-crosswalk-stripe="true"'));
    expect(crossingBackground).toContain('stroke="var(--map-road-urban-surface-paint, var(--map-road-surface, #374151))"');
    expect(crossingBackground).not.toContain('stroke="var(--map-road-pedestrian-surface-paint');
    expect(crossingBackground).toContain('stroke-width="1.5"');
    expect(crossingBackground).toContain('y1="-4.68" y2="4.68"');
    expect(normal).not.toContain('data-road-sidewalk-connection="true"');
    expect(normal.indexOf('data-road-crosswalk-background="true"')).toBeLessThan(normal.indexOf('data-road-crosswalk-stripe="true"'));
    expect(normal.slice(normal.indexOf('data-road-crosswalk-stripe="true"'))).toContain('stroke-linecap="butt"');
    expect(normal).toContain('data-road-intersection-surface="true"');
    expect(normal).toContain('<polygon data-road-intersection-surface="true"');
    expect(normal).toContain('data-road-intersection-curb-boundary="true"');
    expect(normal).toContain('data-road-intersection-outline-clearance="true"');
    expect(normal).toContain('stroke-width="var(--map-road-outline-width, 0px)"');
    expect(normal).toContain('data-road-feature="intersection-paving"');
    expect(normal).toContain('clipPathUnits="userSpaceOnUse"');
    expect(normal).not.toContain('data-road-debug="vehicle"');
    const debug = renderToStaticMarkup(<RoadNetworkOverlay intersections={intersections} pedestrianDebug roadDebug roads={[urban, pedestrian, rural]} />);
    expect(debug).toContain('data-road-debug="vehicle"');
    expect(debug).toContain('data-road-debug="pedestrian"');
    expect(debug).toContain('data-road-debug="pedestrian-crosswalk"');
    expect(debug).toContain('data-road-debug-direction="forward"');
    expect(debug).toContain('data-road-debug-direction="backward"');
    expect(debug).toContain('data-road-debug="vehicle-junction"');
    expect(debug).toContain('data-road-debug="vehicle-junction-arrow"');
    expect((debug.match(/data-road-debug="vehicle"/g) ?? []).length).toBeGreaterThan(3);
    expect(renderToStaticMarkup(<RoadNetworkOverlay intersections={[]} pedestrianDebug roadDebug roads={[road("single", custom({}), [{ x: 0, y: 0 }])]} />)).toContain('data-road-debug="vehicle"');
    const incomingOneWay = road("incoming-one-way", custom({ lanesForward: 1, lanesBackward: 0 }), [{ x: -20, y: 0 }, { x: 0, y: 0 }]);
    const outgoingOneWay = road("outgoing-one-way", custom({ lanesForward: 2, lanesBackward: 0 }), [{ x: 0, y: 0 }, { x: 20, y: -20 }]);
    const incompatibleIncoming = road("incompatible-incoming", custom({ lanesForward: 1, lanesBackward: 0 }), [{ x: 20, y: 20 }, { x: 0, y: 0 }]);
    const oneWayJunction = roadIntersections([incomingOneWay, outgoingOneWay, incompatibleIncoming]);
    const oneWayDebug = renderToStaticMarkup(<RoadNetworkOverlay intersections={oneWayJunction} pedestrianDebug={false} roadDebug roads={[incomingOneWay, outgoingOneWay, incompatibleIncoming]} />);
    expect(oneWayDebug).toContain('data-road-debug-source="incoming-one-way:forward:0"');
    expect(oneWayDebug).toContain('data-road-debug-target="outgoing-one-way:forward:0"');
    expect(oneWayDebug).toContain('data-road-debug-target="outgoing-one-way:forward:1"');
    expect(oneWayDebug).not.toContain('data-road-debug-target="incompatible-incoming:forward:0"');
    const degenerateDebug = renderToStaticMarkup(<RoadNetworkOverlay
      intersections={[{ point: { x: 0, y: 0 }, roadIds: ["degenerate", "away"], crosswalk: false, degree: 3 }]}
      pedestrianDebug={false}
      roadDebug
      roads={[
        road("degenerate", custom({}), [{ x: 0, y: 0 }, { x: 0, y: 0 }]),
        road("away", custom({}), [{ x: 10, y: 10 }, { x: 20, y: 20 }]),
      ]}
    />);
    expect(degenerateDebug).not.toContain('data-road-debug="vehicle-junction"');
    const ending = road("ending", custom({ sidewalkLeft: true, sidewalkRight: false }), [{ x: -10, y: 0 }, { x: 0, y: 0 }]);
    const starting = road("starting", custom({ sidewalkLeft: false, sidewalkRight: false }), [{ x: 0, y: 0 }, { x: 0, y: 10 }]);
    const endpointIntersection = [{ point: { x: 0, y: 0 }, roadIds: ["ending", "starting"], crosswalk: true, degree: 4 }];
    const sidewalkIntersection = renderToStaticMarkup(<RoadNetworkOverlay intersections={endpointIntersection} pedestrianDebug={false} roadDebug={false} roads={[ending, starting]} />);
    expect(sidewalkIntersection).toContain('data-crosswalk-width="1.8"');
    expect(sidewalkIntersection).not.toContain('data-road-sidewalk-connection="true"');
    expect(sidewalkIntersection).toContain('data-road-crosswalk-background="true"');
    const noSidewalk = road("no-sidewalk", custom({ sidewalkLeft: false, sidewalkRight: false }), [{ x: -10, y: 0 }, { x: 0, y: 0 }]);
    const otherNoSidewalk = road("other-no-sidewalk", custom({ sidewalkLeft: false, sidewalkRight: false }), [{ x: 0, y: 0 }, { x: 0, y: 10 }]);
    const forcedIntersection = [{ point: { x: 0, y: 0 }, roadIds: ["no-sidewalk", "other-no-sidewalk"], crosswalk: true, degree: 4 }];
    expect(renderToStaticMarkup(<RoadNetworkOverlay intersections={forcedIntersection} pedestrianDebug={false} roadDebug={false} roads={[noSidewalk, otherNoSidewalk]} />)).not.toContain('data-road-crosswalk="true"');
    expect(renderToStaticMarkup(<RoadNetworkOverlay intersections={[{ ...endpointIntersection[0], degree: 2 }]} pedestrianDebug roadDebug={false} roads={[ending, starting]} />)).not.toContain("data-road-intersection-surface");
    const dividedAtIntersection = road("divided-at-intersection", custom({ divided: true, medianWidth: 4, medianType: "GRASS" }), [{ x: -10, y: 0 }, { x: 0, y: 0 }]);
    const crossingDivided = road("crossing-divided", custom({ sidewalkLeft: false, sidewalkRight: false }), [{ x: 0, y: -10 }, { x: 0, y: 0 }]);
    const dividedSurface = renderToStaticMarkup(<RoadNetworkOverlay intersections={[{ point: { x: 0, y: 0 }, roadIds: ["divided-at-intersection", "crossing-divided"], crosswalk: false, degree: 4 }]} pedestrianDebug={false} roadDebug={false} roads={[dividedAtIntersection, crossingDivided]} />);
    expect(dividedSurface).not.toContain("#4d7c0f");
    expect(dividedSurface).toContain("#374151");
    const motorwayAtIntersection = { ...dividedAtIntersection, id: "motorway-at-intersection", preset: { ...dividedAtIntersection.preset, motorway: true } };
    const motorwaySurface = renderToStaticMarkup(<RoadNetworkOverlay intersections={[{ point: { x: 0, y: 0 }, roadIds: ["motorway-at-intersection", "crossing-divided"], crosswalk: false, degree: 4 }]} pedestrianDebug={false} roadDebug={false} roads={[motorwayAtIntersection, crossingDivided]} />);
    expect(motorwaySurface).not.toContain("var(--map-road-motorway-surface");
    expect(motorwaySurface).toContain("var(--map-road-urban-surface-paint");
    expect(motorwaySurface).toContain('opacity="var(--map-road-urban-paving-opacity, 0)"');
    const secondMotorway = { ...crossingDivided, id: "second-motorway", preset: { ...crossingDivided.preset, motorway: true } };
    const allMotorwaySurface = renderToStaticMarkup(<RoadNetworkOverlay intersections={[{ point: { x: 0, y: 0 }, roadIds: ["motorway-at-intersection", "second-motorway"], crosswalk: false, degree: 4 }]} pedestrianDebug={false} roadDebug={false} roads={[motorwayAtIntersection, secondMotorway]} />);
    expect(allMotorwaySurface).toContain("var(--map-road-motorway-surface");
    expect(allMotorwaySurface).toContain('opacity="0"');
    const mixedMultipleSurface = renderToStaticMarkup(<RoadNetworkOverlay intersections={[{ point: { x: 0, y: 0 }, roadIds: ["motorway-at-intersection", "second-motorway", "crossing-divided"], crosswalk: false, degree: 6 }]} pedestrianDebug={false} roadDebug={false} roads={[motorwayAtIntersection, secondMotorway, crossingDivided]} />);
    expect(mixedMultipleSurface).not.toContain("var(--map-road-motorway-surface");
    expect(mixedMultipleSurface).toContain("var(--map-road-urban-surface-paint");
    const almostParallel = road("almost-parallel", custom({ id: "almost-parallel", sidewalkLeft: false, sidewalkRight: false }), [{ x: -10, y: -0.5 }, { x: 10, y: 0.5 }]);
    const parallelContact = renderToStaticMarkup(<RoadNetworkOverlay intersections={[{ point: { x: 0, y: 0 }, roadIds: ["no-sidewalk", "almost-parallel"], crosswalk: false, degree: 4 }]} pedestrianDebug={false} roadDebug={false} roads={[noSidewalk, almostParallel]} />);
    expect(parallelContact).not.toContain('data-road-intersection-surface="true"');
    const mainStreet = road("main-street", custom({ sidewalkLeft: true, sidewalkRight: true }), [{ x: -20, y: 0 }, { x: 20, y: 0 }]);
    const endingStreet = road("ending-street", custom({ sidewalkLeft: true, sidewalkRight: true }), [{ x: 0, y: -20 }, { x: 0, y: 0 }]);
    const teeIntersections = roadIntersections([mainStreet, endingStreet]);
    const teeMarkup = renderToStaticMarkup(<RoadNetworkOverlay intersections={teeIntersections} pedestrianDebug roadDebug={false} roads={[mainStreet, endingStreet]} />);
    expect(teeMarkup).not.toContain('data-road-sidewalk-connection="true"');
    expect((teeMarkup.match(/data-road-crosswalk="true"/g) ?? [])).toHaveLength(3);
    expect((teeMarkup.match(/data-road-crosswalk-background="true"/g) ?? [])).toHaveLength(3);
    expect((teeMarkup.match(/data-road-debug="pedestrian-crosswalk"/g) ?? [])).toHaveLength(4);
    const skewMain = road("skew-main", custom({ sidewalkLeft: true, sidewalkRight: true }), [{ x: -30, y: 0 }, { x: 30, y: 0 }]);
    const skewCrossing = road("skew-crossing", custom({ sidewalkLeft: true, sidewalkRight: true }), [{ x: -30, y: -30 }, { x: 30, y: 30 }]);
    const skewMarkup = renderToStaticMarkup(<RoadNetworkOverlay intersections={roadIntersections([skewMain, skewCrossing])} pedestrianDebug={false} roadDebug={false} roads={[skewMain, skewCrossing]} />);
    const skewCenters = [...skewMarkup.matchAll(/data-crosswalk-center="([^,]+),([^"]+)"/g)].map((match) => Math.hypot(Number(match[1]), Number(match[2])));
    expect(skewCenters).toHaveLength(4);
    expect(Math.min(...skewCenters)).toBeGreaterThan(5);
    const skewCornerPaths = [...skewMarkup.matchAll(/<path d="([^"]+)" data-road-sidewalk-corner="tangent-curve"/g)].map((match) => match[1]);
    const skewCornerRadii = [...skewMarkup.matchAll(/data-road-sidewalk-corner-radius="([^"]+)"/g)].map((match) => Number(match[1]));
    expect(skewCornerPaths).toHaveLength(4);
    expect(skewCornerRadii.filter((radius) => radius > 1 && radius < 1.1)).toHaveLength(2);
    expect(skewCornerRadii.filter((radius) => radius > 6.1 && radius < 6.2)).toHaveLength(2);
    expect(skewCornerPaths.every((path) => path.match(/C/g)?.length === 1 && !path.includes("Q"))).toBe(true);
    expect(skewMarkup.match(/data-road-sidewalk-corner-profile="obtuse-bezier"/g)).toHaveLength(2);
    expect(skewMarkup.match(/data-road-sidewalk-corner-profile="circular-bezier"/g)).toHaveLength(2);
    const skewCornerTags = [...skewMarkup.matchAll(/<path [^>]*data-road-sidewalk-corner="tangent-curve"[^>]*>/g)].map((match) => match[0]);
    const obtuseCornerTags = skewCornerTags.filter((tag) => tag.includes('data-road-sidewalk-corner-profile="obtuse-bezier"'));
    const preservedCornerTags = skewCornerTags.filter((tag) => tag.includes('data-road-sidewalk-corner-profile="circular-bezier"'));
    expect(obtuseCornerTags.every((tag) => /data-road-sidewalk-corner-radius="6\.1\d+"/.test(tag))).toBe(true);
    expect(preservedCornerTags.every((tag) => /data-road-sidewalk-corner-radius="1\.0\d+"/.test(tag))).toBe(true);
    expect(skewCornerPaths.every((path) => path.match(/L/g)?.length === 1 && path.endsWith("Z"))).toBe(true);
    expect(skewCornerTags.every((tag) => tag.includes('data-road-sidewalk-corner-surface="true"') && tag.includes('fill="var(--map-road-urban-surface-paint'))).toBe(true);
    const obtuseCornerStrokeTags = [...skewMarkup.matchAll(/<path [^>]*data-road-sidewalk-corner-stroke="tangent-curve"[^>]*>/g)].map((match) => match[0]);
    expect(obtuseCornerStrokeTags).toHaveLength(2);
    expect(obtuseCornerStrokeTags.every((tag) => !tag.match(/d="([^"]+)"/)?.[1].includes("L") && tag.includes('fill="none"') && tag.includes('stroke="var(--map-road-sidewalk-surface-paint') && tag.includes('stroke-width="1.8"'))).toBe(true);
    expect(skewMarkup).not.toContain("data-road-sidewalk-corner-extended");
    expect(skewMarkup.match(/data-road-sidewalk-corner="tangent-curve"[^>]*fill="var\(--map-road-urban-surface-paint/g)).toHaveLength(4);
    const splitCenter = { x: 0, y: 0 };
    const splitMainPreset = custom({ id: "split-skew-main", lanesForward: 2, lanesBackward: 2, sidewalkLeft: true, sidewalkRight: true });
    const splitDiagonalPreset = custom({ id: "split-skew-diagonal", lanesForward: 2, lanesBackward: 0, sidewalkLeft: true, sidewalkRight: true });
    const splitSkewRoads = [
      road("split-diagonal-before", splitDiagonalPreset, [{ x: -66.843923, y: 66.620362 }, splitCenter]),
      road("split-diagonal-after", splitDiagonalPreset, [splitCenter, { x: 25.005284, y: -24.921653 }]),
      road("split-main-before", splitMainPreset, [{ x: -21.119092, y: -2.262753 }, splitCenter]),
      road("split-main-after", splitMainPreset, [{ x: 123.71341, y: -11.711491 }, splitCenter]),
    ];
    const splitSkewMarkup = renderToStaticMarkup(<RoadNetworkOverlay intersections={roadIntersections(splitSkewRoads)} pedestrianDebug={false} roadDebug={false} roads={splitSkewRoads} />);
    expect(splitSkewMarkup.match(/data-road-sidewalk-corner="tangent-curve"/g)).toHaveLength(4);
    expect(splitSkewMarkup.match(/data-road-sidewalk-corner-profile="obtuse-bezier"/g)).toHaveLength(2);
    expect(splitSkewMarkup.match(/data-road-sidewalk-corner-stroke="tangent-curve"[^>]*fill="none"[^>]*stroke="var\(--map-road-sidewalk-surface-paint[^>]*stroke-width="1\.8"/g)).toHaveLength(2);
    expect(splitSkewMarkup).not.toContain('data-road-sidewalk-connection="true"');
    expect(splitSkewMarkup.match(/data-road-crosswalk="true"/g)).toHaveLength(4);
    const squareHorizontal = road("square-horizontal", custom({ sidewalkLeft: true, sidewalkRight: true }), [{ x: -20, y: 0 }, { x: 20, y: 0 }]);
    const squareVertical = road("square-vertical", custom({ sidewalkLeft: true, sidewalkRight: true }), [{ x: 0, y: -20 }, { x: 0, y: 20 }]);
    const squareMarkup = renderToStaticMarkup(<RoadNetworkOverlay intersections={roadIntersections([squareHorizontal, squareVertical])} pedestrianDebug={false} roadDebug={false} roads={[squareHorizontal, squareVertical]} />);
    const curbPolygon = squareMarkup.match(/<polygon[^>]*data-road-intersection-curb-boundary="true"[^>]*points="([^"]+)"/)?.[1];
    const curbCoordinates = curbPolygon?.split(/[ ,]/).map(Number) ?? [];
    expect(Math.max(...curbCoordinates.map(Math.abs))).toBe(3);
    expect(squareMarkup.match(/data-road-sidewalk-corner="tangent-curve"/g)).toHaveLength(4);
    expect(squareMarkup).toContain('data-road-sidewalk-corner-radius="1.8"');
    const sidewalkCornerPath = squareMarkup.match(/<path d="([^"]+)" data-road-sidewalk-corner="tangent-curve"/)?.[1] ?? "";
    expect(sidewalkCornerPath.match(/C/g)).toHaveLength(1);
    expect(sidewalkCornerPath.match(/L/g)).toHaveLength(1);
    expect(sidewalkCornerPath).toBe("M-4.8 -3C-3.805887 -3 -3 -3.805887 -3 -4.8L0 0Z");
    expect(squareMarkup.indexOf('data-road-sidewalk-corner="tangent-curve"')).toBeGreaterThan(squareMarkup.indexOf('data-road-intersection-curb-boundary="true"'));
    expect(squareMarkup.indexOf('data-road-sidewalk-corner="tangent-curve"')).toBeLessThan(squareMarkup.indexOf('data-road-crosswalk-background="true"'));
    expect(squareMarkup.indexOf('data-road-sidewalk-corner="tangent-curve"')).toBeLessThan(squareMarkup.indexOf('data-road-crosswalk-stripe="true"'));
    const narrowTransitionRoad = road("narrow-transition", custom({ id: "narrow-transition", lanesBackward: 0, lanesForward: 1, sidewalkLeft: true, sidewalkRight: true }), [{ x: -40, y: 0 }, { x: 0, y: 0 }]);
    const wideTransitionRoad = road("wide-transition", custom({ id: "wide-transition", lanesBackward: 2, lanesForward: 2, divided: true, medianWidth: 4, sidewalkLeft: true, sidewalkRight: true }), [{ x: 0, y: 0 }, { x: 0, y: 50 }]);
    const transitionMarkup = renderToStaticMarkup(<RoadNetworkOverlay intersections={roadIntersections([narrowTransitionRoad, wideTransitionRoad])} pedestrianDebug={false} roadDebug={false} roads={[narrowTransitionRoad, wideTransitionRoad]} />);
    expect(transitionMarkup).toContain('data-road-transition="true"');
    expect(transitionMarkup).toContain('data-road-transition-outer="true"');
    expect(transitionMarkup).toContain('data-road-transition-surface="true"');
    const lateralTargetPreset = custom({ id: "lateral-target", lanesBackward: 2, lanesForward: 2, divided: true, medianWidth: 4, sidewalkLeft: true, sidewalkRight: true });
    const lateralOffset = roadSnapOffsets(lateralTargetPreset).find((offset) => offset > 1)!;
    const lateralTarget = road("lateral-target", lateralTargetPreset, [{ x: 0, y: 0 }, { x: 100, y: 0 }]);
    const lateralSource = road("lateral-source", custom({ id: "lateral-source", lanesBackward: 0, lanesForward: 1, sidewalkLeft: true, sidewalkRight: true }), [{ x: 50, y: lateralOffset + 30 }, { x: 50, y: lateralOffset }]);
    const lateralMarkup = renderToStaticMarkup(<RoadNetworkOverlay intersections={roadIntersections([lateralTarget, lateralSource])} pedestrianDebug={false} roadDebug={false} roads={[lateralTarget, lateralSource]} />);
    expect(lateralMarkup).toContain('data-road-lateral-transition="true"');
    const centeredSidewalkSource = road("centered-sidewalk-source", custom({ id: "centered-sidewalk-source", lanesBackward: 0, lanesForward: 1, sidewalkLeft: true, sidewalkRight: true }), [{ x: -30, y: 0 }, { x: 0, y: 0 }]);
    const centeredSidewalkTarget = road("centered-sidewalk-target", custom({ id: "centered-sidewalk-target", lanesBackward: 2, lanesForward: 2, sidewalkLeft: true, sidewalkRight: true }), [{ x: 0, y: 0 }, { x: 40, y: 0 }]);
    const centeredSidewalkMarkup = renderToStaticMarkup(<RoadNetworkOverlay intersections={[]} pedestrianDebug={false} roadDebug={false} roads={[centeredSidewalkSource, centeredSidewalkTarget]} />);
    expect(centeredSidewalkMarkup).toContain('data-road-lateral-transition="center"');
    expect(centeredSidewalkMarkup).toContain('fill="var(--map-road-sidewalk-surface-paint, var(--map-road-sidewalk, #EDE8D0))"');
    const bareLateralSource = road("bare-lateral-source", custom({ id: "bare-lateral-source", lanesBackward: 0, lanesForward: 1 }), [{ x: 70, y: lateralOffset + 25 }, { x: 70, y: lateralOffset }]);
    const reversedLateralSource = road("reversed-lateral-source", custom({ id: "reversed-lateral-source", lanesBackward: 0, lanesForward: 1 }), [{ x: 20, y: lateralOffset }, { x: 50, y: lateralOffset }]);
    const lateralVariants = renderToStaticMarkup(<RoadNetworkOverlay intersections={[]} pedestrianDebug={false} roadDebug={false} roads={[lateralTarget, bareLateralSource, reversedLateralSource]} />);
    expect((lateralVariants.match(/data-road-lateral-transition="true"/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(lateralVariants).toContain('fill="var(--map-road-urban-surface-paint, var(--map-road-surface, #374151))"');
    const nearMiss = road("near-miss", custom({ id: "near-miss" }), [{ x: 30, y: lateralOffset + 20 }, { x: 30, y: lateralOffset + 0.005 }]);
    const degenerateSource = road("degenerate-source", custom({ id: "degenerate-source" }), [{ x: 40, y: lateralOffset }, { x: 40, y: lateralOffset }]);
    const degenerateTarget = road("degenerate-target", custom({ id: "degenerate-target" }), [{ x: 60, y: lateralOffset }, { x: 60, y: lateralOffset }]);
    renderToStaticMarkup(<RoadNetworkOverlay intersections={[]} pedestrianDebug={false} roadDebug={false} roads={[lateralTarget, nearMiss, degenerateSource, degenerateTarget]} />);
    const pedestrianTransition = road("pedestrian-transition", custom({ id: "pedestrian-transition", category: "PEDESTRIAN" }), [{ x: -10, y: 0 }, { x: 0, y: 0 }]);
    const samePresetTransition = { ...narrowTransitionRoad, id: "same-preset-transition", points: [{ x: 0, y: 0 }, { x: 0, y: -10 }] };
    const bareNarrowTransition = road("bare-narrow-transition", custom({ id: "bare-narrow-transition", lanesBackward: 0, lanesForward: 1 }), [{ x: -30, y: 0 }, { x: 0, y: 0 }]);
    const bareWideTransition = road("bare-wide-transition", custom({ id: "bare-wide-transition", lanesBackward: 2, lanesForward: 2 }), [{ x: 0, y: 0 }, { x: 0, y: 40 }]);
    const malformedTransition = road("malformed-transition", custom({ id: "malformed-transition" }), [{ x: 0, y: 0 }, { x: 0, y: 0 }]);
    const manualTransition = (first: RoadSegmentData, second: RoadSegmentData) => renderToStaticMarkup(<RoadNetworkOverlay intersections={[{ point: { x: 0, y: 0 }, roadIds: [first.id, second.id], crosswalk: false, degree: 2 }]} pedestrianDebug={false} roadDebug={false} roads={[first, second]} />);
    expect(manualTransition(narrowTransitionRoad, pedestrianTransition)).not.toContain('data-road-transition="true"');
    expect(manualTransition(pedestrianTransition, narrowTransitionRoad)).not.toContain('data-road-transition="true"');
    expect(manualTransition(narrowTransitionRoad, samePresetTransition)).not.toContain('data-road-transition="true"');
    expect(manualTransition(narrowTransitionRoad, malformedTransition)).not.toContain('data-road-transition="true"');
    expect(manualTransition(bareNarrowTransition, bareWideTransition)).toContain('fill="var(--map-road-urban-surface-paint, var(--map-road-surface, #374151))"');
    const splitLeft = road("split-left", custom({ id: "split-left", sidewalkLeft: true, sidewalkRight: true }), [{ x: -20, y: 0 }, { x: 0, y: 0 }]);
    const splitRight = road("split-right", custom({ id: "split-right", sidewalkLeft: true, sidewalkRight: true }), [{ x: 0, y: 0 }, { x: 20, y: 0 }]);
    const splitBranch = road("split-branch", custom({ id: "split-branch", sidewalkLeft: true, sidewalkRight: true }), [{ x: 0, y: -20 }, { x: 0, y: 0 }]);
    const invalidDirection = road("invalid-direction", custom({ id: "invalid-direction" }), [{ x: 5, y: 5 }, { x: 5, y: 5 }, { x: 10, y: 10 }]);
    renderToStaticMarkup(<RoadNetworkOverlay intersections={[{ point: { x: 0, y: 0 }, roadIds: ["split-left", "split-right", "split-branch", "invalid-direction"], crosswalk: true, degree: 3 }]} pedestrianDebug={false} roadDebug={false} roads={[splitLeft, splitRight, splitBranch, invalidDirection]} />);
    const endpointLaneTarget = road("endpoint-lane-target", lateralTargetPreset, [{ x: 0, y: 0 }, { x: 100, y: 0 }]);
    const narrowEndpointSource = road("narrow-endpoint-source", custom({ id: "narrow-endpoint-source", lanesBackward: 0, lanesForward: 1 }), [{ x: 0, y: lateralOffset + 20 }, { x: 0, y: lateralOffset }]);
    renderToStaticMarkup(<RoadNetworkOverlay intersections={[]} pedestrianDebug={false} roadDebug={false} roads={[endpointLaneTarget, narrowEndpointSource]} />);
    const narrowEndpointTargetPreset = custom({ id: "narrow-endpoint-target", lanesBackward: 0, lanesForward: 1 });
    const narrowEndpointTarget = road("narrow-endpoint-target", narrowEndpointTargetPreset, [{ x: 0, y: 0 }, { x: 100, y: 0 }]);
    const wideEndpointSource = road("wide-endpoint-source", custom({ id: "wide-endpoint-source", lanesBackward: 2, lanesForward: 2 }), [{ x: 0, y: 20 }, { x: 0, y: 0 }]);
    const equalEndpointSource = road("z-equal-endpoint-source", custom({ id: "z-equal-endpoint-source", lanesBackward: 0, lanesForward: 1 }), [{ x: 0, y: 20 }, { x: 0, y: 0 }]);
    renderToStaticMarkup(<RoadNetworkOverlay intersections={[]} pedestrianDebug={false} roadDebug={false} roads={[narrowEndpointTarget, wideEndpointSource, equalEndpointSource]} />);
    const zeroTangentTarget = road("zero-tangent-target", custom({ id: "zero-tangent-target" }), [{ x: 0, y: 0 }, { x: 0, y: 0 }]);
    renderToStaticMarkup(<RoadNetworkOverlay intersections={[]} pedestrianDebug={false} roadDebug={false} roads={[bareNarrowTransition, zeroTangentTarget]} />);
  });

  it("merges consecutive placed segments into one visual road axis", () => {
    const preset = custom({ id: "continuous-road" });
    const first: RoadSegmentData = { id: "first", name: "Axe", description: "", preset, speed: 50, method: "STRAIGHT", points: [{ x: 0, y: 0 }, { x: 50, y: 0 }] };
    const second: RoadSegmentData = { id: "second", name: "Axe", description: "", preset, speed: 50, method: "CURVE", points: [{ x: 50, y: 0 }, { x: 100, y: 20 }] };
    const merged = mergeRoadContinuations([first, second]);
    expect(merged).toHaveLength(1);
    expect(merged[0].sourceIds).toEqual(["first", "second"]);
    expect(merged[0].points).toHaveLength(3);
    const markup = renderToStaticMarkup(<RoadSegmentLayer roads={[first, second]} />);
    expect(markup).toContain('data-road-segment-count="2"');
    expect(markup.match(/data-road-id=/g)).toHaveLength(1);
    const incompatible = { ...second, id: "incompatible", preset: custom({ id: "another-preset" }) };
    expect(mergeRoadContinuations([first, incompatible])).toHaveLength(2);
    expect(mergeRoadContinuations([first, { ...second, id: "another-speed", speed: 30 }])).toHaveLength(2);
    const premerged = { ...first, sourceIds: ["older"] };
    expect(mergeRoadContinuations([premerged, second])[0].sourceIds).toEqual(["older", "second"]);
    const empty = { ...first, id: "empty", points: [] };
    expect(mergeRoadContinuations([empty])).toHaveLength(1);
  });

  it("inspects separated carriageways as distinct parallel axes", () => {
    const preset = custom({ divided: true, medianWidth: 2, medianType: "NONE", lanesBackward: 1, lanesForward: 1 });
    const road: RoadSegmentData = { id: "separated", name: "Séparée", description: "", preset, speed: 90, method: "STRAIGHT", points: [{ x: 0, y: 0 }, { x: 100, y: 0 }] };
    expect(roadAxisAtPoint(road, { x: 50, y: 2.5 })).toBe("BACKWARD");
    expect(roadAxisAtPoint(road, { x: 50, y: -2.5 })).toBe("FORWARD");
    expect(roadAxisAtPoint(road, { x: 50, y: 30 })).toBeNull();
    expect(roadAxisAtPoint({ ...road, preset: custom({ divided: false }) }, { x: 50, y: 0 })).toBeNull();
    expect(roadAxisAtPoint({ ...road, preset: custom({ divided: true, lanesBackward: 0, lanesForward: 1 }) }, { x: 50, y: 0 })).toBeNull();
    expect(roadAxisAtPoint({ ...road, preset: custom({ divided: true, lanesBackward: 1, lanesForward: 0 }) }, { x: 50, y: 0 })).toBeNull();
    expect(roadAxisAtPoint({ ...road, points: [{ x: 0, y: 0 }, { x: 0, y: 0 }] }, { x: 0, y: 0 })).toBe("BACKWARD");
    const highlight = renderToStaticMarkup(<RoadAxisHighlight axis="FORWARD" roads={[road]} />);
    expect(highlight).toContain('data-road-axis-highlight="forward"');
    expect(renderToStaticMarkup(<RoadAxisHighlight axis="BACKWARD" roads={[{ ...road, preset: custom({ divided: true, lanesBackward: 0, lanesForward: 1 }) }]} />)).toBe("");
    const equipped = { ...road, id: "equipped", preset: custom({ category: "RURAL", divided: true, lanesBackward: 1, lanesForward: 1, medianWidth: 3, cycleTrackLeft: true, sidewalkLeft: true, motorway: true }), points: [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 80, y: 20 }] };
    expect(renderToStaticMarkup(<RoadAxisHighlight axis="BACKWARD" roads={[equipped]} />)).toContain('data-road-axis-highlight="backward"');
    expect(renderToStaticMarkup(<RoadAxisHighlight axis="FORWARD" roads={[{ ...equipped, preset: { ...equipped.preset, lanesBackward: 0 } }]} />)).toContain('data-road-axis-highlight="forward"');
    expect(renderToStaticMarkup(<RoadAxisHighlight axis="BACKWARD" roads={[{ ...equipped, preset: { ...equipped.preset, lanesForward: 0 } }]} />)).toContain('data-road-axis-highlight="backward"');
  });

  it("renders sampled curves piece by piece without stretching their arrows", () => {
    const road: RoadSegmentData = { id: "curve", name: "Courbe", description: "", preset: custom({ lanesForward: 1, lanesBackward: 0 }), speed: 30, method: "CURVE", points: curvePoints({ x: 0, y: 0 }, { x: 100, y: 50 }) };
    const markup = renderToStaticMarkup(<RoadSegmentGraphic road={road} />);
    expect(markup).toContain('data-road-continuous="true"');
    expect(markup).not.toContain('data-road-piece="true"');
    expect(markup.match(/data-road-feature="direction-arrow"/g)).toHaveLength(2);
    expect(markup).toContain('data-road-paving-row-parity=');
    expect(markup).toMatch(/d="[^"]*Q[^"]*" data-road-paving-seam="longitudinal"/);
    expect(markup).not.toMatch(/-?\d+\.\d{7,}/);
    const negativeZero = renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, id: "negative-zero", points: [{ x: -0, y: -0 }, { x: 10, y: 0 }] }} />);
    expect(negativeZero).toContain("translate(0 0)");
    const tightCorner = renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, id: "tight", preset: custom({ sidewalkLeft: true, sidewalkRight: true }), points: [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 40 }] }} />);
    expect(tightCorner).toContain('data-road-render-point-count="13"');
    expect(tightCorner).toContain('data-road-end-treatment="global-semicircle"');
    expect(tightCorner).toContain('stroke-linecap="butt"');
    expect(tightCorner).not.toContain('data-road-corner-foundation="true"');
    const tightWithoutCore = renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, id: "tight-separated", preset: custom({ lanesForward: 1, lanesBackward: 1, divided: true, medianType: "NONE", medianWidth: 2 }), points: [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 30 }] }} />);
    expect(tightWithoutCore).not.toContain('data-road-corner-foundation="true"');
    const tightEmpty = renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, id: "tight-empty", preset: custom({ lanesForward: 0, lanesBackward: 0 }), points: [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 30 }] }} />);
    expect(tightEmpty).toContain('data-road-render-point-count="13"');
    const tightPedestrian = renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, id: "tight-pedestrian", preset: custom({ category: "PEDESTRIAN", lanesForward: 1, lanesBackward: 0 }), points: [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 30 }] }} />);
    expect(tightPedestrian).toContain('stroke="var(--map-road-pedestrian-surface-paint, var(--map-road-pedestrian, #EDE8D0))"');
    const uTurn = renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, id: "u-turn", points: [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 0, y: 0 }] }} />);
    expect(uTurn).toContain('data-road-render-point-count=');
    expect(renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, id: "degenerate-corner", points: [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 }] }} />)).toContain('data-road-render-point-count="3"');
    expect(renderToStaticMarkup(<RoadSegmentGraphic road={{ ...road, id: "degenerate-end", points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 0 }] }} />)).toContain('data-road-end-treatment="global-semicircle"');
  });
});
