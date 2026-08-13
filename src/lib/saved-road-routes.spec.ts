/// <reference types="jest" />

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({
  create: jest.fn(),
  deleteMany: jest.fn(),
  findUnique: jest.fn(),
  getMapAccess: jest.fn(),
  updateMany: jest.fn(),
});

jest.mock("@/lib/database", () => ({
  getDatabase: () => ({
    savedRoadRoute: {
      create: mockDeferred(() => mocks.create),
      deleteMany: mockDeferred(() => mocks.deleteMany),
      findUnique: mockDeferred(() => mocks.findUnique),
      updateMany: mockDeferred(() => mocks.updateMany),
    },
  }),
}));
jest.mock("@/lib/maps", () => ({ getMapAccess: mockDeferred(() => mocks.getMapAccess) }));

import {
  createMapSavedRoadRoute,
  deleteMapSavedRoadRoute,
  listMapSavedRoadRoutes,
  updateMapSavedRoadRoute,
  type MapSavedRoadRouteInput,
} from "@/lib/saved-road-routes";

const stops = [
  { id: "a", name: "Maison", location: { distanceAlongRoad: 0, point: { x: 0, y: 0 }, roadId: "road" } },
  { id: "b", name: "École", location: { distanceAlongRoad: 20, point: { x: 20, y: 0 }, roadId: "road" } },
];
const input: MapSavedRoadRouteInput = {
  color: "#123abc",
  name: "Trajet école",
  stops,
  travelMode: "VEHICLE",
  vehicleProfile: { accelerationMps2: 2, decelerationMps2: 3, maxSpeedKph: 30 },
};
const record = {
  color: "#123ABC",
  id: "route-1",
  name: "Trajet école",
  pedestrianProfile: null,
  stops,
  travelMode: "VEHICLE" as const,
  vehicleProfile: input.vehicleProfile,
};

describe("saved road route persistence", () => {
  beforeEach(() => {
    mocks.getMapAccess.mockResolvedValue({ canEdit: true, canRead: true, map: { savedRoadRoutes: [record] } });
    mocks.create.mockResolvedValue(record);
    mocks.updateMany.mockResolvedValue({ count: 1 });
    mocks.findUnique.mockResolvedValue(record);
    mocks.deleteMany.mockResolvedValue({ count: 1 });
  });

  it("lists all routes only when the map is readable", async () => {
    await expect(listMapSavedRoadRoutes("map-1", "user-1")).resolves.toEqual([expect.objectContaining({ id: "route-1", name: "Trajet école" })]);
    mocks.getMapAccess.mockResolvedValue({ canRead: false });
    await expect(listMapSavedRoadRoutes("map-1", "user-1")).resolves.toBeNull();
    mocks.getMapAccess.mockResolvedValue(null);
    await expect(listMapSavedRoadRoutes("map-1")).resolves.toBeNull();
  });

  it("creates a validated route for an editor", async () => {
    await expect(createMapSavedRoadRoute("map-1", "user-1", input)).resolves.toMatchObject({ id: "route-1", color: "#123ABC" });
    expect(mocks.create).toHaveBeenCalledWith({ data: expect.objectContaining({ mapId: "map-1", color: "#123ABC", travelMode: "VEHICLE" }) });

    await expect(createMapSavedRoadRoute("map-1", "user-1", { ...input, color: "blue" })).resolves.toBeNull();
    await expect(createMapSavedRoadRoute("map-1", "user-1", {
      ...input,
      travelMode: "PEDESTRIAN",
      pedestrianProfile: { walkingSpeedKph: 4 },
    })).resolves.toBeNull();
    mocks.getMapAccess.mockResolvedValue({ canEdit: false });
    await expect(createMapSavedRoadRoute("map-1", "user-1", input)).resolves.toBeNull();
  });

  it("persists a valid pedestrian route", async () => {
    const pedestrianStops = stops.map((stop, index) => ({
      ...stop,
      location: { distanceAlongPath: index * 20, pathId: `path-${index}`, pathKind: "DEDICATED" as const, point: stop.location.point, roadId: "footway" },
    }));
    const pedestrianInput: MapSavedRoadRouteInput = {
      color: "#abcdef",
      name: "À pied",
      pedestrianProfile: { walkingSpeedKph: 4.5 },
      stops: pedestrianStops,
      travelMode: "PEDESTRIAN",
    };
    mocks.create.mockResolvedValue({ ...record, color: "#ABCDEF", pedestrianProfile: pedestrianInput.pedestrianProfile, stops: pedestrianStops, travelMode: "PEDESTRIAN", vehicleProfile: null });

    await expect(createMapSavedRoadRoute("map-1", "user-1", pedestrianInput)).resolves.toMatchObject({ travelMode: "PEDESTRIAN", pedestrianProfile: { walkingSpeedKph: 4.5 } });
  });

  it("updates only a matching route on an editable map", async () => {
    await expect(updateMapSavedRoadRoute("map-1", "route-1", "user-1", input)).resolves.toMatchObject({ id: "route-1" });
    expect(mocks.updateMany).toHaveBeenCalledWith({ where: { id: "route-1", mapId: "map-1" }, data: expect.any(Object) });

    await expect(updateMapSavedRoadRoute("map-1", "route-1", "user-1", { ...input, stops: [] })).resolves.toBeNull();
    mocks.getMapAccess.mockResolvedValue({ canEdit: false });
    await expect(updateMapSavedRoadRoute("map-1", "route-1", "user-1", input)).resolves.toBeNull();
    mocks.getMapAccess.mockResolvedValue({ canEdit: true });
    mocks.updateMany.mockResolvedValue({ count: 0 });
    await expect(updateMapSavedRoadRoute("map-1", "missing", "user-1", input)).resolves.toBeNull();
    mocks.updateMany.mockResolvedValue({ count: 1 });
    mocks.findUnique.mockResolvedValue(null);
    await expect(updateMapSavedRoadRoute("map-1", "route-1", "user-1", input)).resolves.toBeNull();
  });

  it("deletes only a matching route on an editable map", async () => {
    await expect(deleteMapSavedRoadRoute("map-1", "route-1", "user-1")).resolves.toBe(true);
    expect(mocks.deleteMany).toHaveBeenCalledWith({ where: { id: "route-1", mapId: "map-1" } });
    mocks.deleteMany.mockResolvedValue({ count: 0 });
    await expect(deleteMapSavedRoadRoute("map-1", "missing", "user-1")).resolves.toBe(false);
    mocks.getMapAccess.mockResolvedValue({ canEdit: false });
    await expect(deleteMapSavedRoadRoute("map-1", "route-1", "user-1")).resolves.toBe(false);
  });
});
