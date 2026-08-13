/// <reference types="jest" />

import {
  createRoadRoutingGraph,
  findFastestRoadRoute,
  findFastestRoadRouteThrough,
  nearestRoadRouteLocation,
  ROAD_ROUTING_CONTRACT_VERSION,
  type RoadRouteLocation,
  type RoadRoutingPoint,
  type RoadRoutingPreset,
  type RoadRoutingRoad,
} from "@mapper/road-routing";

type Point = RoadRoutingPoint;

const twoWayPreset: RoadRoutingPreset = {
  id: "test-two-way",
  category: "URBAN",
  lanesForward: 1,
  lanesBackward: 1,
  divided: false,
  medianWidth: 0,
  sidewalkLeft: false,
  sidewalkRight: false,
  cycleTrackLeft: false,
  cycleTrackRight: false,
  motorway: false,
  defaultSpeed: 50,
};

function road(id: string, points: Point[], speed = 50, preset = twoWayPreset): RoadRoutingRoad {
  return { id, points, preset, speed };
}

function roundaboutPoints(center: Point, innerRadius: number, roadWidth: number) {
  const radius = innerRadius + roadWidth / 2;
  const points = Array.from({ length: 97 }, (_, index) => {
    const angle = -Math.PI * 2 * index / 96;
    return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
  });
  points[96] = points[0];
  return points;
}

function location(roadId: string, point: Point, distanceAlongRoad: number): RoadRouteLocation {
  return { distanceAlongRoad, point, roadId };
}

describe("road routing", () => {
  it("exposes a versioned standalone package contract", () => {
    const standaloneRoad: RoadRoutingRoad = {
      id: "standalone",
      points: [{ x: 0, y: 0 }, { x: 20, y: 0 }],
      preset: {
        category: "URBAN",
        cycleTrackLeft: false,
        cycleTrackRight: false,
        defaultSpeed: 30,
        divided: false,
        id: "standalone-preset",
        lanesBackward: 0,
        lanesForward: 1,
        medianWidth: 0,
        motorway: false,
        sidewalkLeft: false,
        sidewalkRight: false,
      },
      speed: 30,
    };

    expect(ROAD_ROUTING_CONTRACT_VERSION).toBe(1);
    expect(createRoadRoutingGraph([standaloneRoad]).edges).toHaveLength(1);
  });

  it("builds a directed graph split at every intersection", () => {
    const horizontal = road("horizontal", [{ x: -10, y: 0 }, { x: 10, y: 0 }]);
    const vertical = road("vertical", [{ x: 0, y: -10 }, { x: 0, y: 10 }]);
    const graph = createRoadRoutingGraph([horizontal, vertical]);

    expect(graph.nodes.size).toBe(5);
    expect(graph.edges).toHaveLength(8);
    expect(graph.edges.filter((edge) => edge.from === "0,0")).toHaveLength(4);
    expect(graph.edges.every((edge) => edge.distanceMeters === 10)).toBe(true);
  });

  it("chooses the fastest route rather than the geometrically shortest one", () => {
    const roads = [
      road("slow-direct", [{ x: 0, y: 0 }, { x: 100, y: 0 }], 10),
      road("fast-up", [{ x: 0, y: 0 }, { x: 0, y: 20 }], 100),
      road("fast-across", [{ x: 0, y: 20 }, { x: 100, y: 20 }], 100),
      road("fast-down", [{ x: 100, y: 20 }, { x: 100, y: 0 }], 100),
    ];
    const route = findFastestRoadRoute(roads, location("slow-direct", { x: 0, y: 0 }, 0), location("slow-direct", { x: 100, y: 0 }, 100));

    expect(route?.roadIds).toEqual(["fast-up", "fast-across", "fast-down"]);
    expect(route?.distanceMeters).toBe(140);
    expect(route?.freeFlowDurationSeconds).toBeCloseTo(5.04);
    expect(route!.durationSeconds).toBeGreaterThan(route!.freeFlowDurationSeconds);
    expect(route?.points[0]).toEqual({ x: 0, y: 0 });
    expect(route?.points.at(-1)).toEqual({ x: 100, y: 0 });
  });

  it("respects one-way roads in both routing directions", () => {
    const oneWay = road("one-way", [{ x: 0, y: 0 }, { x: 100, y: 0 }], 50, { ...twoWayPreset, lanesBackward: 0 });
    const forward = findFastestRoadRoute([oneWay], location(oneWay.id, { x: 10, y: 0 }, 10), location(oneWay.id, { x: 90, y: 0 }, 90));
    const backward = findFastestRoadRoute([oneWay], location(oneWay.id, { x: 90, y: 0 }, 90), location(oneWay.id, { x: 10, y: 0 }, 10));

    expect(forward?.distanceMeters).toBe(80);
    expect(forward?.edges.every((edge) => edge.direction === "FORWARD")).toBe(true);
    expect(backward).toBeNull();
  });

  it("routes in the backward lane when that is the compatible direction", () => {
    const backwardOnly = road("backward-only", [{ x: 0, y: 0 }, { x: 100, y: 0 }], 40, { ...twoWayPreset, lanesForward: 0 });
    const route = findFastestRoadRoute([backwardOnly], location(backwardOnly.id, { x: 90, y: 0 }, 90), location(backwardOnly.id, { x: 10, y: 0 }, 10));
    expect(route?.edges[0].direction).toBe("BACKWARD");
    expect(route?.points).toEqual([{ x: 90, y: 0 }, { x: 10, y: 0 }]);
  });

  it("snaps route points only to vehicle infrastructure", () => {
    const pedestrian = road("walk", [{ x: 0, y: 0 }, { x: 100, y: 0 }], 6, { ...twoWayPreset, category: "PEDESTRIAN" });
    const vehicle = road("vehicle", [{ x: 0, y: 10 }, { x: 100, y: 10 }]);

    expect(nearestRoadRouteLocation([pedestrian, vehicle], { x: 20, y: 1 }, 2)).toBeNull();
    expect(nearestRoadRouteLocation([pedestrian, vehicle], { x: 20, y: 9 }, 2)).toEqual({ distanceAlongRoad: 20, point: { x: 20, y: 10 }, roadId: "vehicle" });
    const closer = road("closer", [{ x: 0, y: 8 }, { x: 100, y: 8 }]);
    expect(nearestRoadRouteLocation([vehicle, closer], { x: 20, y: 8.5 }, 3)?.roadId).toBe("closer");
    expect(nearestRoadRouteLocation([closer, vehicle], { x: 20, y: 8.5 }, 3)?.roadId).toBe("closer");
  });

  it("handles identical locations, disconnected networks and polyline projections", () => {
    const curved = road("curved", [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]);
    const disconnected = road("elsewhere", [{ x: 50, y: 50 }, { x: 60, y: 50 }]);
    const start = nearestRoadRouteLocation([curved], { x: 10.4, y: 4 }, 1)!;
    expect(start.distanceAlongRoad).toBe(14);
    expect(findFastestRoadRoute([curved], start, start)).toMatchObject({ distanceMeters: 0, durationSeconds: 0, edges: [], points: [{ x: 10, y: 4 }], roadIds: [], legCount: 1 });
    expect(findFastestRoadRoute([curved, disconnected], start, location("elsewhere", { x: 55, y: 50 }, 5))).toBeNull();
  });

  it("routes through any number of ordered points", () => {
    const network = [
      road("first", [{ x: 0, y: 0 }, { x: 100, y: 0 }]),
      road("second", [{ x: 100, y: 0 }, { x: 200, y: 0 }]),
    ];
    const locations = [
      location("first", { x: 10, y: 0 }, 10),
      location("first", { x: 90, y: 0 }, 90),
      location("second", { x: 190, y: 0 }, 90),
    ];
    const route = findFastestRoadRouteThrough(network, locations)!;
    expect(route.legCount).toBe(2);
    expect(route.locations).toEqual(locations);
    expect(route.distanceMeters).toBe(180);
    expect(route.points[0]).toEqual(locations[0].point);
    expect(route.points.at(-1)).toEqual(locations[2].point);
    expect(findFastestRoadRouteThrough(network, [locations[0]])).toBeNull();
  });

  it("prefers the right lane and changes left only when a left turn requires it", () => {
    const multiLane = { ...twoWayPreset, lanesForward: 3, lanesBackward: 0 };
    const incoming = road("incoming", [{ x: -100, y: 0 }, { x: 0, y: 0 }], 50, multiLane);
    const left = road("left", [{ x: 0, y: 0 }, { x: 0, y: -100 }], 50, multiLane);
    const right = road("right", [{ x: 0, y: 0 }, { x: 0, y: 100 }], 50, multiLane);
    const start = location(incoming.id, { x: -90, y: 0 }, 10);
    const leftRoute = findFastestRoadRoute([incoming, left, right], start, location(left.id, { x: 0, y: -90 }, 90))!;
    const rightRoute = findFastestRoadRoute([incoming, left, right], start, location(right.id, { x: 0, y: 90 }, 90))!;
    expect(leftRoute.laneSteps[0]).toMatchObject({ laneCount: 3, laneFromRight: 3, changeRequired: true, turnAtEnd: "LEFT" });
    expect(leftRoute.laneSteps[1]).toMatchObject({ laneFromRight: 1, changeRequired: false });
    expect(leftRoute.laneChanges).toBe(1);
    expect(leftRoute.lanePoints).not.toEqual(leftRoute.points);
    expect(leftRoute.lanePoints.length).toBeGreaterThan(leftRoute.edges.flatMap((edge) => edge.points).length);
    expect(rightRoute.laneSteps[0]).toMatchObject({ laneFromRight: 1, changeRequired: false, turnAtEnd: "RIGHT" });
    expect(rightRoute.lanePoints.length).toBeGreaterThan(rightRoute.edges.flatMap((edge) => edge.points).length);

    const directionChanges = (points: Point[]) => points.slice(2).map((point, index) => {
      const first = { x: points[index + 1].x - points[index].x, y: points[index + 1].y - points[index].y };
      const second = { x: point.x - points[index + 1].x, y: point.y - points[index + 1].y };
      return (first.x * second.x + first.y * second.y) / (Math.hypot(first.x, first.y) * Math.hypot(second.x, second.y));
    });
    expect(Math.min(...directionChanges(leftRoute.lanePoints))).toBeGreaterThan(0.8);
    expect(Math.min(...directionChanges(rightRoute.lanePoints))).toBeGreaterThan(0.8);

    const twoWayMultiLane = { ...multiLane, lanesBackward: 3 };
    const reverseIncoming = road("reverse-incoming", incoming.points, 50, twoWayMultiLane);
    const reverseLeft = road("reverse-left", left.points, 50, twoWayMultiLane);
    const reverseRoute = findFastestRoadRoute(
      [reverseIncoming, reverseLeft],
      location(reverseLeft.id, { x: 0, y: -90 }, 90),
      location(reverseIncoming.id, { x: -90, y: 0 }, 10),
    )!;
    expect(reverseRoute.lanePoints.length).toBeGreaterThan(reverseRoute.edges.flatMap((edge) => edge.points).length);
    expect(Math.min(...directionChanges(reverseRoute.lanePoints))).toBeGreaterThan(0.8);
  });

  it("estimates acceleration, braking, intersections and the vehicle speed limit", () => {
    const fastRoad = road("fast-road", [{ x: 0, y: 0 }, { x: 1000, y: 0 }], 130);
    const start = location(fastRoad.id, { x: 0, y: 0 }, 0);
    const end = location(fastRoad.id, { x: 1000, y: 0 }, 1000);
    const unlimited = findFastestRoadRoute([fastRoad], start, end)!;
    const limited = findFastestRoadRoute([fastRoad], start, end, { maxSpeedKph: 50 })!;
    expect(unlimited.durationSeconds).toBeGreaterThan(unlimited.freeFlowDurationSeconds);
    expect(limited.freeFlowDurationSeconds).toBeCloseTo(72);
    expect(limited.durationSeconds).toBeGreaterThan(limited.freeFlowDurationSeconds);
    expect(limited.durationSeconds).toBeGreaterThan(unlimited.durationSeconds);

    const horizontal = road("horizontal-junction", [{ x: -100, y: 0 }, { x: 100, y: 0 }], 90);
    const crossing = road("crossing-junction", [{ x: 0, y: -100 }, { x: 0, y: 100 }], 90);
    const junctionRoute = findFastestRoadRoute([horizontal, crossing], location(horizontal.id, { x: -90, y: 0 }, 10), location(horizontal.id, { x: 90, y: 0 }, 190))!;
    expect(junctionRoute.intersectionCount).toBe(1);
    expect(junctionRoute.durationSeconds).toBeGreaterThan(junctionRoute.freeFlowDurationSeconds);
    expect(findFastestRoadRoute([fastRoad], start, end, { accelerationMps2: 0, decelerationMps2: 0, maxSpeedKph: -1 })?.durationSeconds).toBeCloseTo(unlimited.durationSeconds);
  });

  it("models roundabout slowdowns, U-turns and complex right-lane offsets", () => {
    const roundaboutPreset = { ...twoWayPreset, id: "test-roundabout", lanesBackward: 0 };
    const roundabout = road("roundabout", [{ x: -100, y: 0 }, { x: 100, y: 0 }], 50, roundaboutPreset);
    const exit = road("roundabout-exit", [{ x: 0, y: -100 }, { x: 0, y: 100 }]);
    const roundaboutRoute = findFastestRoadRoute([roundabout, exit], location(roundabout.id, { x: -90, y: 0 }, 10), location(exit.id, { x: 0, y: 90 }, 190))!;
    expect(roundaboutRoute.intersectionCount).toBe(1);
    expect(roundaboutRoute.durationSeconds).toBeGreaterThan(roundaboutRoute.freeFlowDurationSeconds);

    const horizontal = road("u-turn-road", [{ x: 0, y: 0 }, { x: 100, y: 0 }]);
    const crossing = road("u-turn-crossing", [{ x: 90, y: -20 }, { x: 90, y: 20 }]);
    const uTurn = findFastestRoadRouteThrough([horizontal, crossing], [
      location(horizontal.id, { x: 10, y: 0 }, 10),
      location(horizontal.id, { x: 90, y: 0 }, 90),
      location(horizontal.id, { x: 20, y: 0 }, 20),
    ])!;
    expect(uTurn.laneSteps.some((step) => step.turnAtEnd === "U_TURN")).toBe(true);

    const motorwayPreset = {
      ...twoWayPreset,
      id: "rural-complex",
      category: "RURAL" as const,
      cycleTrackLeft: true,
      divided: true,
      lanesForward: 2,
      lanesBackward: 2,
      medianWidth: 5,
      motorway: true,
    };
    const motorway = road("complex-motorway", [{ x: 0, y: 0 }, { x: 100, y: 0 }], 130, motorwayPreset);
    const motorwayRoute = findFastestRoadRoute([motorway], location(motorway.id, { x: 10, y: 0 }, 10), location(motorway.id, { x: 90, y: 0 }, 90))!;
    expect(motorwayRoute.laneSteps[0]).toMatchObject({ laneCount: 2, laneFromRight: 1 });
    expect(motorwayRoute.lanePoints).not.toEqual(motorwayRoute.points);
  });

  it("follows a closed roundabout, ignores its masked chord and connects tangent approaches", () => {
    const roundaboutPreset = { ...twoWayPreset, id: "urban-two-way-roundabout", lanesForward: 2, lanesBackward: 0 };
    const ringPoints = roundaboutPoints({ x: 0, y: 0 }, 8, 10);
    const ring = road("ring", ringPoints, 30, roundaboutPreset);
    const radialPoint = (point: Point, extra: number) => {
      const radius = Math.hypot(point.x, point.y);
      return { x: point.x / radius * (radius + extra), y: point.y / radius * (radius + extra) };
    };
    const entry = road("entry", [radialPoint(ringPoints[64], 80), ringPoints[64]]);
    const chord = road("masked-chord", [ringPoints[64], ringPoints[24]]);
    const almostTouchingExit = radialPoint(ringPoints[8], 0.0005);
    const exit = road("exit", [almostTouchingExit, radialPoint(ringPoints[8], 80)]);
    const start = nearestRoadRouteLocation([entry], entry.points[0], 1)!;
    const end = nearestRoadRouteLocation([exit], exit.points.at(-1)!, 1)!;
    const graph = createRoadRoutingGraph([ring, entry, chord, exit], [start, end]);
    const route = findFastestRoadRoute([ring, entry, chord, exit], start, end)!;

    expect(createRoadRoutingGraph([road("open-ring-fragment", ringPoints.slice(0, 4), 30, roundaboutPreset)]).edges).toHaveLength(1);
    expect(graph.edges.some((edge) => edge.roadId === chord.id)).toBe(false);
    expect(route.roadIds).toEqual([entry.id, ring.id, exit.id]);
    expect(route.edges.filter((edge) => edge.roadId === ring.id).flatMap((edge) => edge.points).every((point) => Math.abs(Math.hypot(point.x, point.y) - 13) < 0.01)).toBe(true);
  });

  it("uses preset speed fallbacks and safely ignores malformed or unknown locations", () => {
    const duplicated = road("duplicated", [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 }], 0);
    const empty = road("empty", [], 0);
    const graph = createRoadRoutingGraph([duplicated, empty]);
    const crossing = road("crossing-duplicate", [{ x: 0, y: -10 }, { x: 0, y: 10 }]);
    expect(graph.edges).toHaveLength(2);
    expect(createRoadRoutingGraph([duplicated, crossing]).edges).toHaveLength(6);
    expect(graph.edges[0].durationSeconds).toBeCloseTo(0.72);
    expect(graph.edges[0].points).toEqual([{ x: 0, y: 0 }, { x: 10, y: 0 }]);
    expect(findFastestRoadRoute([duplicated], location("missing", { x: 100, y: 100 }, 0), location("duplicated", { x: 10, y: 0 }, 10))).toBeNull();
    expect(nearestRoadRouteLocation([duplicated], { x: 0, y: 0 }, 1)?.point).toEqual({ x: 0, y: 0 });

    const fast = road("parallel-fast", [{ x: 0, y: 0 }, { x: 10, y: 0 }], 100);
    const slow = road("parallel-slow", [{ x: 0, y: 0 }, { x: 10, y: 0 }], 10);
    expect(findFastestRoadRoute([fast, slow], location(fast.id, { x: 0, y: 0 }, 0), location(fast.id, { x: 10, y: 0 }, 10))?.roadIds).toEqual([fast.id]);
  });
});
