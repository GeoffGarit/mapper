import { describe, expect, it } from "vitest";

import {
  createSavedRoadRoute,
  createSavedRoadRouteCollection,
  DEFAULT_SAVED_ROAD_ROUTE_COLOR,
  isSavedRoadRouteColor,
  removeSavedRoadRoute,
  SAVED_ROAD_ROUTE_SCHEMA_VERSION,
  upsertSavedRoadRoute,
  type SavedRoadRouteInput,
} from "@mapper/road-routing";

const input: SavedRoadRouteInput = {
  id: "morning-loop",
  name: "  Boucle du matin  ",
  stops: [
    { id: "home", name: "  Maison  ", location: { distanceAlongRoad: 10, point: { x: 10, y: 0 }, roadId: "street" } },
    { id: "school", name: "École", location: { distanceAlongRoad: 80, point: { x: 80, y: 0 }, roadId: "street" } },
  ],
  travelMode: "VEHICLE",
  vehicleProfile: { maxSpeedKph: 30 },
};

describe("saved road routes", () => {
  it("creates serializable named routes with named stops and a default color", () => {
    const route = createSavedRoadRoute(input);
    expect(route).toMatchObject({
      color: DEFAULT_SAVED_ROAD_ROUTE_COLOR,
      name: "Boucle du matin",
      schemaVersion: SAVED_ROAD_ROUTE_SCHEMA_VERSION,
      stops: [{ name: "Maison" }, { name: "École" }],
    });
    expect(JSON.parse(JSON.stringify(route))).toEqual(route);
  });

  it("stores several routes and immutably updates or removes one", () => {
    const first = createSavedRoadRoute(input);
    const second = createSavedRoadRoute({ ...input, color: "#3366aa", id: "walk", name: "À pied", travelMode: "PEDESTRIAN", pedestrianProfile: { walkingSpeedKph: 4.5 } });
    const collection = upsertSavedRoadRoute(upsertSavedRoadRoute(createSavedRoadRouteCollection(), first), second);
    const renamed = createSavedRoadRoute({ ...input, id: first.id, name: "Nouvelle boucle" });
    const updated = upsertSavedRoadRoute(collection, renamed);

    expect(collection.routes).toHaveLength(2);
    expect(second.color).toBe("#3366AA");
    expect(updated.routes.map((route) => route.name)).toEqual(["Nouvelle boucle", "À pied"]);
    expect(removeSavedRoadRoute(updated, second.id).routes).toEqual([renamed]);
    expect(createSavedRoadRouteCollection([first]).routes).toEqual([first]);
  });

  it("validates colors, route identity and named stops", () => {
    expect(isSavedRoadRouteColor("#aBc123")).toBe(true);
    expect(isSavedRoadRouteColor("red")).toBe(false);
    expect(() => createSavedRoadRoute({ ...input, color: "red" })).toThrow(/color/);
    expect(() => createSavedRoadRoute({ ...input, id: " " })).toThrow(/id and a name/);
    expect(() => createSavedRoadRoute({ ...input, name: " " })).toThrow(/id and a name/);
    expect(() => createSavedRoadRoute({ ...input, stops: input.stops.slice(0, 1) })).toThrow(/two named stops/);
    expect(() => createSavedRoadRoute({ ...input, stops: [{ ...input.stops[0], name: "" }, input.stops[1]] })).toThrow(/two named stops/);
  });
});
