/// <reference types="jest" />

import {
  createPedestrianRoutingGraph,
  createPedestrianRoutingPaths,
  findFastestPedestrianRoute,
  findFastestPedestrianRouteThrough,
  nearestPedestrianPathLocation,
  nearestPedestrianRouteLocation,
  type RoadPedestrianRouteLocation,
  type RoadRoutingPoint,
  type RoadRoutingPreset,
  type RoadRoutingRoad,
} from "@mapper/road-routing";

function roundaboutPoints(center: RoadRoutingPoint, innerRadius: number, roadWidth: number) {
  const radius = innerRadius + roadWidth / 2;
  const points = Array.from({ length: 97 }, (_, index) => {
    const angle = -Math.PI * 2 * index / 96;
    return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
  });
  points[96] = points[0];
  return points;
}

const vehiclePreset: RoadRoutingPreset = {
  category: "URBAN",
  cycleTrackLeft: false,
  cycleTrackRight: false,
  defaultSpeed: 50,
  divided: false,
  id: "vehicle",
  lanesBackward: 1,
  lanesForward: 1,
  medianWidth: 0,
  motorway: false,
  sidewalkLeft: false,
  sidewalkRight: false,
};

const pedestrianPreset: RoadRoutingPreset = {
  ...vehiclePreset,
  category: "PEDESTRIAN",
  defaultSpeed: 6,
  id: "pedestrian",
  lanesBackward: 0,
  lanesForward: 1,
};

const road = (id: string, points: { x: number; y: number }[], preset = vehiclePreset): RoadRoutingRoad => ({ id, points, preset, speed: preset.defaultSpeed });

describe("pedestrian road routing", () => {
  it("walks bidirectionally on dedicated infrastructure and crosses a road only on the inferred crosswalk", () => {
    const vehicle = road("vehicle", [{ x: -100, y: 0 }, { x: 100, y: 0 }]);
    const footway = road("footway", [{ x: 0, y: -50 }, { x: 0, y: 50 }], pedestrianPreset);
    const roads = [vehicle, footway];
    const start = nearestPedestrianRouteLocation(roads, { x: 0, y: -40 }, 1)!;
    const end = nearestPedestrianRouteLocation(roads, { x: 0, y: 40 }, 1)!;
    const route = findFastestPedestrianRoute(roads, start, end)!;
    const reverse = findFastestPedestrianRoute(roads, end, start)!;

    expect(start.pathKind).toBe("DEDICATED");
    expect(route.crossingCount).toBe(1);
    expect(route.edges.some((edge) => edge.pathKind === "CROSSWALK" && edge.crossingRoadId === vehicle.id)).toBe(true);
    expect(route.distanceMeters).toBeCloseTo(80);
    expect(route.durationSeconds).toBeCloseTo(57.6);
    expect(reverse.distanceMeters).toBeCloseTo(route.distanceMeters);
    expect(createPedestrianRoutingGraph(roads, [start, end]).nodes.has("0,0")).toBe(false);
  });

  it("uses sidewalks but cannot cross a carriageway away from a crosswalk", () => {
    const street = road("street", [{ x: -50, y: 0 }, { x: 50, y: 0 }], { ...vehiclePreset, sidewalkLeft: true, sidewalkRight: true });
    const roads = [street];
    const left = nearestPedestrianRouteLocation(roads, { x: -20, y: -3.9 }, 0.1)!;
    const right = nearestPedestrianRouteLocation(roads, { x: -20, y: 3.9 }, 0.1)!;

    expect(left.pathKind).toBe("SIDEWALK_LEFT");
    expect(right.pathKind).toBe("SIDEWALK_RIGHT");
    expect(findFastestPedestrianRoute(roads, left, right)).toBeNull();
    expect(nearestPedestrianRouteLocation(roads, { x: -20, y: 0 }, 1)).toBeNull();
  });

  it("connects opposite sidewalks through a dedicated marked crossing", () => {
    const street = road("street", [{ x: -50, y: 0 }, { x: 50, y: 0 }], { ...vehiclePreset, sidewalkLeft: true, sidewalkRight: true });
    const crossing = road("crossing", [{ x: 0, y: -20 }, { x: 0, y: 20 }], pedestrianPreset);
    const roads = [street, crossing];
    const paths = createPedestrianRoutingPaths(roads);
    const start = nearestPedestrianRouteLocation(roads, { x: 0, y: -3.9 }, 0.1)!;
    const end = nearestPedestrianRouteLocation(roads, { x: 0, y: 3.9 }, 0.1)!;
    const route = findFastestPedestrianRoute(roads, start, end, { walkingSpeedKph: 4 })!;

    expect(paths.filter((path) => path.kind === "CROSSWALK")).toHaveLength(1);
    expect(route.crossingCount).toBe(1);
    expect(route.distanceMeters).toBeCloseTo(7.8);
    expect(route.durationSeconds).toBeCloseTo(7.02);
  });

  it("supports ordered pedestrian stops and safe profile defaults", () => {
    const footway = road("footway", [{ x: 0, y: 0 }, { x: 100, y: 0 }], pedestrianPreset);
    const points = [10, 80, 20].map((x) => nearestPedestrianRouteLocation([footway], { x, y: 0 }, 1)!);
    const route = findFastestPedestrianRouteThrough([footway], points, { walkingSpeedKph: 0 })!;

    expect(route.legCount).toBe(2);
    expect(route.distanceMeters).toBe(130);
    expect(route.durationSeconds).toBeCloseTo(93.6);
    expect(route.locations).toEqual(points);
    expect(findFastestPedestrianRouteThrough([footway], [points[0]])).toBeNull();
    const same = findFastestPedestrianRoute([footway], points[0], points[0]);
    expect(same).toMatchObject({ crossingCount: 0, distanceMeters: 0, durationSeconds: 0, edges: [] });
  });

  it("rejects disconnected and unknown pedestrian locations", () => {
    const first = road("first", [{ x: 0, y: 0 }, { x: 10, y: 0 }], pedestrianPreset);
    const second = road("second", [{ x: 100, y: 0 }, { x: 110, y: 0 }], pedestrianPreset);
    const start = nearestPedestrianRouteLocation([first, second], { x: 5, y: 0 }, 1)!;
    const end = nearestPedestrianRouteLocation([first, second], { x: 105, y: 0 }, 1)!;
    const missing: RoadPedestrianRouteLocation = { ...end, pathId: "missing" };

    expect(findFastestPedestrianRoute([first, second], start, end)).toBeNull();
    expect(findFastestPedestrianRoute([first], start, missing)).toBeNull();
    expect(nearestPedestrianRouteLocation([road("empty", [], pedestrianPreset)], { x: 0, y: 0 }, 2)).toBeNull();
  });

  it("handles endpoint crossings, overlapping crossing roads and degenerate path pieces", () => {
    const footway = road("complex-footway", [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }], pedestrianPreset);
    const atStart = road("start-road", [{ x: 0, y: -20 }, { x: 0, y: 20 }]);
    const middle = road("middle-road", [{ x: 40, y: -20 }, { x: 40, y: 20 }]);
    const middleDuplicate = road("middle-road-copy", [{ x: 40, y: -20 }, { x: 40, y: 20 }]);
    const atEnd = road("end-road", [{ x: 100, y: -20 }, { x: 100, y: 20 }]);
    const farFootway = road("far-footway", [{ x: -20, y: 200 }, { x: -20, y: 200 }, { x: 120, y: 200 }], pedestrianPreset);
    const corner = road("corner", [{ x: 100, y: 0 }, { x: 100, y: 30 }], pedestrianPreset);
    const paths = createPedestrianRoutingPaths([footway, atStart, middle, middleDuplicate, atEnd, farFootway, corner]);

    expect(paths.filter((path) => path.kind === "CROSSWALK")).toHaveLength(3);
    expect(paths.some((path) => path.points.some((point) => point.x < 0))).toBe(true);
    expect(paths.some((path) => path.points.some((point) => point.x > 100))).toBe(true);
    expect(createPedestrianRoutingGraph([footway, atStart, middle, middleDuplicate, atEnd, farFootway, corner]).edges.length).toBeGreaterThan(0);
    expect(nearestPedestrianRouteLocation([farFootway], { x: -20, y: 200 }, 1)?.point).toEqual({ x: -20, y: 200 });

    const endpointFootway = road("endpoint-footway", [{ x: 0, y: 300 }, { x: 10, y: 300 }], pedestrianPreset);
    const endpointRoad = road("endpoint-road", [{ x: 0, y: 300 }, { x: 0, y: 310 }]);
    expect(createPedestrianRoutingPaths([endpointFootway, endpointRoad]).some((path) => path.kind === "CROSSWALK")).toBe(false);
  });

  it("chooses the shorter branch in a cyclic pedestrian network", () => {
    const network = [
      road("upper-in", [{ x: 0, y: 0 }, { x: 40, y: -10 }], pedestrianPreset),
      road("upper-out", [{ x: 40, y: -10 }, { x: 80, y: 0 }], pedestrianPreset),
      road("lower-in", [{ x: 0, y: 0 }, { x: 40, y: 30 }], pedestrianPreset),
      road("lower-out", [{ x: 40, y: 30 }, { x: 80, y: 0 }], pedestrianPreset),
      road("after-merge", [{ x: 80, y: 0 }, { x: 120, y: 0 }], pedestrianPreset),
    ];
    const start = nearestPedestrianRouteLocation(network, { x: 0, y: 0 }, 1)!;
    const end = nearestPedestrianRouteLocation(network, { x: 119, y: 0 }, 1)!;
    const route = findFastestPedestrianRoute(network, start, end)!;

    expect(route.roadIds).toEqual(["upper-in", "upper-out", "after-merge"]);
  });

  it("keeps the outer pedestrian ring connected between roundabout approaches", () => {
    const approachPreset = { ...vehiclePreset, sidewalkLeft: true, sidewalkRight: true };
    const roundaboutPreset = { ...approachPreset, id: "vehicle-roundabout", lanesBackward: 0, lanesForward: 1, sidewalkRight: false };
    const ringPoints = roundaboutPoints({ x: 0, y: 0 }, 12, 4.8);
    const radialPoint = (point: { x: number; y: number }, extra: number) => {
      const radius = Math.hypot(point.x, point.y);
      return { x: point.x / radius * (radius + extra), y: point.y / radius * (radius + extra) };
    };
    const ring = road("ring", ringPoints, roundaboutPreset);
    const first = road("first-approach", [radialPoint(ringPoints[8], 80), ringPoints[8]], approachPreset);
    const second = road("second-approach", [ringPoints[40], radialPoint(ringPoints[40], 80)], approachPreset);
    const third = road("third-approach", [ringPoints[80], radialPoint(ringPoints[80], 80)], approachPreset);
    const roads = [ring, first, second, third];
    const start = nearestPedestrianRouteLocation(roads, first.points[0], 10)!;
    const end = nearestPedestrianRouteLocation(roads, second.points.at(-1)!, 10)!;
    const route = findFastestPedestrianRoute(roads, start, end);
    const paths = createPedestrianRoutingPaths(roads);
    const ringPath = paths.find((path) => path.roadId === ring.id && path.kind === "SIDEWALK_LEFT")!;
    const ringAxisRadius = Math.hypot(ring.points[0].x, ring.points[0].y);
    const ringPathRadius = Math.hypot(ringPath.points[0].x, ringPath.points[0].y);
    const reversedRing = road("reversed-ring", [...ringPoints].reverse(), { ...roundaboutPreset, sidewalkRight: true });
    const reversedPaths = createPedestrianRoutingPaths([reversedRing]);
    const reversedApproachPaths = createPedestrianRoutingPaths([reversedRing, first]);
    const reversedOuter = reversedPaths.find((path) => path.kind === "SIDEWALK_LEFT")!;
    const reversedInner = reversedPaths.find((path) => path.kind === "SIDEWALK_RIGHT")!;
    const noSidewalkApproach = road("no-sidewalk-approach", [radialPoint(ringPoints[24], 80), ringPoints[24]], vehiclePreset);
    const pathsWithNoSidewalkApproach = createPedestrianRoutingPaths([...roads, noSidewalkApproach]);
    const seamApproach = road("seam-approach", [radialPoint(ringPoints[0], 80), ringPoints[0]], vehiclePreset);
    const seamCrosswalk = createPedestrianRoutingPaths([ring, seamApproach]).find((path) => path.kind === "CROSSWALK" && path.crossingRoadId === seamApproach.id)!;
    const bareRoundabout = road("bare-ring", ringPoints, { ...roundaboutPreset, sidewalkLeft: false });
    const secondLeft = paths.find((path) => path.roadId === second.id && path.kind === "SIDEWALK_LEFT")!;
    const secondConnection = paths.find((path) => path.kind === "SIDEWALK_CONNECTION"
      && Math.min(...path.points.map((point) => Math.hypot(point.x - secondLeft.points[0].x, point.y - secondLeft.points[0].y))) < 0.001)!;
    const localStart = nearestPedestrianPathLocation(paths, secondConnection.points[0], 0.01)!;
    const localEnd = nearestPedestrianPathLocation(paths, secondLeft.points.at(-1)!, 0.01)!;
    const localRoute = findFastestPedestrianRoute(roads, localStart, localEnd)!;

    expect(paths.filter((path) => path.roadId === ring.id && path.kind === "SIDEWALK_LEFT").length).toBeGreaterThan(1);
    expect(paths.filter((path) => path.kind === "SIDEWALK_CONNECTION")).toHaveLength(6);
    expect(ringPathRadius).toBeGreaterThan(ringAxisRadius);
    expect(Math.hypot(reversedOuter.points[0].x, reversedOuter.points[0].y)).toBeGreaterThan(ringAxisRadius);
    expect(Math.hypot(reversedInner.points[0].x, reversedInner.points[0].y)).toBeLessThan(ringAxisRadius);
    expect(reversedApproachPaths.filter((path) => path.kind === "SIDEWALK_CONNECTION")).toHaveLength(2);
    expect(pathsWithNoSidewalkApproach.some((path) => path.roadId === noSidewalkApproach.id)).toBe(false);
    expect(pathsWithNoSidewalkApproach.filter((path) => path.kind === "SIDEWALK_CONNECTION")).toHaveLength(6);
    expect(pathsWithNoSidewalkApproach.filter((path) => path.kind === "CROSSWALK" && path.crossingRoadId === noSidewalkApproach.id)).toHaveLength(1);
    expect(pathsWithNoSidewalkApproach.find((path) => path.kind === "CROSSWALK" && path.crossingRoadId === noSidewalkApproach.id)?.points.every((point) => Math.abs(Math.hypot(point.x, point.y) - ringPathRadius) < 0.01)).toBe(true);
    expect(seamCrosswalk.points.length).toBeGreaterThan(2);
    expect(Math.min(...seamCrosswalk.points.map((point) => Math.hypot(point.x - ringPath.points[0].x, point.y - ringPath.points[0].y)))).toBeLessThan(0.001);
    expect(createPedestrianRoutingPaths([bareRoundabout, first])).toEqual(expect.any(Array));
    expect(createPedestrianRoutingPaths(roads).filter((path) => path.kind === "CROSSWALK" && path.crossingRoadId === ring.id)).toHaveLength(0);
    expect(route).not.toBeNull();
    expect(route?.roadIds).toContain(ring.id);
    expect(createPedestrianRoutingGraph(roads).edges.filter((edge) => edge.pathKind === "CROSSWALK").every((edge) => edge.points.length > 2)).toBe(true);
    expect(paths.filter((path) => path.kind === "CROSSWALK").every((path) => path.points.length > 2 && path.points.every((point) => Math.abs(Math.hypot(point.x, point.y) - ringPathRadius) < 0.01))).toBe(true);
    expect(paths.filter((path) => path.kind === "CROSSWALK").every((crosswalk) => [crosswalk.points[0], crosswalk.points.at(-1)!].every((endpoint) => paths.some((path) => path.kind === "SIDEWALK_CONNECTION" && path.points.some((point) => Math.hypot(point.x - endpoint.x, point.y - endpoint.y) < 0.001))))).toBe(true);
    expect(localRoute.crossingCount).toBe(0);
    expect(localRoute.edges.some((edge) => edge.pathKind === "SIDEWALK_CONNECTION")).toBe(true);
  });
});
