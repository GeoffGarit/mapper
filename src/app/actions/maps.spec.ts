/// <reference types="jest" />

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({
  create: jest.fn(),
  createWater: jest.fn(),
  deleteMany: jest.fn(),
  inviteUserToMap: jest.fn(),
  redirect: jest.fn(),
  revalidatePath: jest.fn(),
  requireUser: jest.fn(),
  getCurrentUser: jest.fn(),
  getMapAccess: jest.fn(),
  findMapTheme: jest.fn(),
  findWater: jest.fn(),
  updateWater: jest.fn(),
  deleteWater: jest.fn(),
  createForest: jest.fn(),
  findForest: jest.fn(),
  updateForest: jest.fn(),
  deleteForest: jest.fn(),
  createEraser: jest.fn(),
  deleteErasers: jest.fn(),
  createRelief: jest.fn(),
  findRelief: jest.fn(),
  updateRelief: jest.fn(),
  deleteRelief: jest.fn(),
  updateMany: jest.fn(),
  updateMapDocument: jest.fn(),
  upsertMapTheme: jest.fn(),
  deleteWaterOne: jest.fn(),
  deleteForestOne: jest.fn(),
  deleteReliefOne: jest.fn(),
  updateEraser: jest.fn(),
  findErasers: jest.fn(),
  createRoadPreset: jest.fn(),
  deleteRoadPreset: jest.fn(),
  deleteRoadPresetDefinition: jest.fn(),
  findMapRoadPreset: jest.fn(),
  createRoadSegment: jest.fn(),
  findRoadSegments: jest.fn(),
  updateRoadSegment: jest.fn(),
  updateRoadSegments: jest.fn(),
  deleteRoadSegments: jest.fn(),
});

jest.mock("next/navigation", () => ({ redirect: mockDeferred(() => mocks.redirect) }));
jest.mock("next/cache", () => ({ revalidatePath: mockDeferred(() => mocks.revalidatePath) }));
jest.mock("@/lib/auth", () => ({ requireUser: mockDeferred(() => mocks.requireUser), getCurrentUser: mockDeferred(() => mocks.getCurrentUser) }));
jest.mock("@/lib/database", () => ({
  getDatabase: () => {
    const database = {
      mapDocument: {
      create: mockDeferred(() => mocks.create),
      deleteMany: mockDeferred(() => mocks.deleteMany),
      update: mockDeferred(() => mocks.updateMapDocument),
      updateMany: mockDeferred(() => mocks.updateMany),
      },
      mapThemePreference: { upsert: mockDeferred(() => mocks.upsertMapTheme) },
      waterArea: { create: mockDeferred(() => mocks.createWater), findUnique: mockDeferred(() => mocks.findWater), update: mockDeferred(() => mocks.updateWater), deleteMany: mockDeferred(() => mocks.deleteWater), delete: mockDeferred(() => mocks.deleteWaterOne) },
      forestArea: { create: mockDeferred(() => mocks.createForest), findUnique: mockDeferred(() => mocks.findForest), update: mockDeferred(() => mocks.updateForest), deleteMany: mockDeferred(() => mocks.deleteForest), delete: mockDeferred(() => mocks.deleteForestOne) },
      eraserStroke: { create: mockDeferred(() => mocks.createEraser), deleteMany: mockDeferred(() => mocks.deleteErasers), findMany: mockDeferred(() => mocks.findErasers), update: mockDeferred(() => mocks.updateEraser) },
      reliefArea: { create: mockDeferred(() => mocks.createRelief), findUnique: mockDeferred(() => mocks.findRelief), update: mockDeferred(() => mocks.updateRelief), deleteMany: mockDeferred(() => mocks.deleteRelief), delete: mockDeferred(() => mocks.deleteReliefOne) },
      roadPreset: { create: mockDeferred(() => mocks.createRoadPreset), deleteMany: mockDeferred(() => mocks.deleteRoadPresetDefinition) },
      mapRoadPreset: { findFirst: mockDeferred(() => mocks.findMapRoadPreset), deleteMany: mockDeferred(() => mocks.deleteRoadPreset) },
      roadSegment: { create: mockDeferred(() => mocks.createRoadSegment), findMany: mockDeferred(() => mocks.findRoadSegments), update: mockDeferred(() => mocks.updateRoadSegment), updateMany: mockDeferred(() => mocks.updateRoadSegments), deleteMany: mockDeferred(() => mocks.deleteRoadSegments) },
    };
    return { ...database, $transaction: (callback: (transaction: typeof database) => unknown) => callback(database) };
  },
}));
jest.mock("@/lib/maps", () => {
  const actual = jest.requireActual<typeof import("@/lib/maps")>("@/lib/maps");
  return { ...actual, inviteUserToMap: mockDeferred(() => mocks.inviteUserToMap), getMapAccess: mockDeferred(() => mocks.getMapAccess) };
});
jest.mock("@/lib/map-themes", () => ({ findMapTheme: mockDeferred(() => mocks.findMapTheme) }));

import {
  createMapAction,
  deleteMapAction,
  inviteMapAction,
  updateMapAction,
  updateMapThemeAction,
  createWaterAreaAction,
  updateWaterAreaAction,
  deleteAllMapObjectsAction,
  deleteMapAreasAction,
  createForestAreaAction,
  updateForestAreaAction,
  createEraserStrokeAction,
  createReliefAreaAction,
  updateReliefAreaAction,
  splitMapAreaAction,
  createRoadPresetAction,
  createRoadSegmentAction,
  updateRoadAxisAction,
  deleteRoadAxisAction,
  deleteRoadPresetAction,
} from "@/app/actions/maps";

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

const mapData = { name: "Eldoria", description: "Un monde ancien", visibility: "PRIVATE" };
const mapState = { error: null };
const editState = { error: null, success: null };
const inviteState = { error: null, success: null };

describe("map actions", () => {
  beforeEach(() => {
    mocks.requireUser.mockResolvedValue({ id: "owner-1", theme: "LIGHT" });
    mocks.create.mockResolvedValue({ id: "map-1" });
    mocks.deleteMany.mockResolvedValue({ count: 1 });
    mocks.inviteUserToMap.mockResolvedValue("INVITED");
    mocks.updateMany.mockResolvedValue({ count: 1 });
    mocks.getCurrentUser.mockResolvedValue({ id: "owner-1" });
    mocks.getMapAccess.mockResolvedValue({ canEdit: true, isOwner: false });
    mocks.findMapTheme.mockResolvedValue({ id: "mapper-light" });
    mocks.upsertMapTheme.mockResolvedValue({});
    mocks.updateMapDocument.mockResolvedValue({});
    mocks.createWater.mockResolvedValue({ id: "water-1" });
    mocks.findWater.mockResolvedValue({ id: "water-1", mapId: "map-1", name: "Lac", description: "Calme", brushShape: "ROUND", brushWidth: 20 });
    mocks.updateWater.mockResolvedValue({});
    mocks.deleteWater.mockResolvedValue({ count: 1 });
    mocks.createForest.mockResolvedValue({ id: "forest-1" });
    mocks.findForest.mockResolvedValue({ id: "forest-1", mapId: "map-1", name: "Bois", description: "Dense", brushShape: "ROUND", brushWidth: 30 });
    mocks.updateForest.mockResolvedValue({});
    mocks.deleteForest.mockResolvedValue({ count: 1 });
    mocks.createEraser.mockResolvedValue({ id: "eraser-1" });
    mocks.deleteErasers.mockResolvedValue({ count: 1 });
    mocks.createRelief.mockResolvedValue({ id: "relief-1" });
    mocks.findRelief.mockResolvedValue({ id: "relief-1", mapId: "map-1", name: "Mont", description: "Haut", brushShape: "ROUND", brushWidth: 25 });
    mocks.updateRelief.mockResolvedValue({});
    mocks.deleteRelief.mockResolvedValue({ count: 1 });
    mocks.deleteWaterOne.mockResolvedValue({});
    mocks.deleteForestOne.mockResolvedValue({});
    mocks.deleteReliefOne.mockResolvedValue({});
    mocks.updateEraser.mockResolvedValue({});
    mocks.findErasers.mockResolvedValue([]);
    mocks.createRoadPreset.mockResolvedValue({ id: "road-preset-1" });
    mocks.deleteRoadPreset.mockResolvedValue({ count: 1 });
    mocks.deleteRoadPresetDefinition.mockResolvedValue({ count: 1 });
    mocks.findMapRoadPreset.mockResolvedValue(null);
    mocks.createRoadSegment.mockResolvedValue({ id: "road-segment-1" });
    mocks.updateRoadSegment.mockResolvedValue({});
    mocks.findRoadSegments.mockResolvedValue([{ id: "road-segment-1", name: "Axe routier", description: "", preset: { category: "URBAN" }, speed: 40, method: "STRAIGHT", points: [{ x: 0, y: 0 }, { x: 100, y: 20 }] }]);
    mocks.updateRoadSegments.mockResolvedValue({ count: 2 });
    mocks.deleteRoadSegments.mockResolvedValue({ count: 1 });
  });

  it("validates map creation fields", async () => {
    await expect(createMapAction(mapState, form({ ...mapData, name: "A", visibility: "INVALID" }))).resolves.toEqual({
      error: "Vérifiez le nom, la description et la confidentialité.",
    });
  });

  it("accepts a missing description", async () => {
    const data = form({ name: "Eldoria", visibility: "PUBLIC" });
    await createMapAction(mapState, data);
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ description: "", visibility: "PUBLIC" }),
    }));
  });

  it("handles a map creation failure", async () => {
    mocks.create.mockRejectedValue(new Error("database"));
    await expect(createMapAction(mapState, form(mapData))).resolves.toEqual({ error: "La carte n’a pas pu être créée." });
  });

  it("creates a private map and redirects", async () => {
    await createMapAction(mapState, form(mapData));
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      data: {
        ...mapData,
        creatorId: "owner-1",
        defaultThemeId: "mapper-light",
        themePreferences: { create: { userId: "owner-1", themeId: "mapper-light" } },
      },
    }));
    expect(mocks.redirect).toHaveBeenCalledWith("/maps/map-1");
  });

  it("uses the creator's resolved theme when creating a map", async () => {
    mocks.requireUser.mockResolvedValueOnce({ id: "owner-1", theme: "DARK" });
    await createMapAction(mapState, form(mapData));
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ defaultThemeId: "mapper-dark" }),
    }));

    await createMapAction(mapState, form({ ...mapData, defaultThemeId: "interstate-light" }));
    expect(mocks.create).toHaveBeenLastCalledWith(expect.objectContaining({
      data: expect.objectContaining({ defaultThemeId: "interstate-light" }),
    }));

    mocks.findMapTheme.mockResolvedValueOnce(null);
    await createMapAction(mapState, form({ ...mapData, defaultThemeId: "missing-theme" }));
    expect(mocks.create).toHaveBeenLastCalledWith(expect.objectContaining({
      data: expect.objectContaining({ defaultThemeId: "mapper-light" }),
    }));
  });

  it("stores map themes only for editors and updates the owner's default", async () => {
    mocks.findMapTheme.mockResolvedValueOnce(null);
    await expect(updateMapThemeAction("map-1", "sepia")).resolves.toBe(false);
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(updateMapThemeAction("map-1", "mapper-dark")).resolves.toBe(false);
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false, isOwner: false });
    await expect(updateMapThemeAction("map-1", "mapper-dark")).resolves.toBe(false);

    await expect(updateMapThemeAction("map-1", "mapper-dark")).resolves.toBe(true);
    expect(mocks.upsertMapTheme).toHaveBeenCalledWith({
      where: { mapId_userId: { mapId: "map-1", userId: "owner-1" } },
      create: { mapId: "map-1", userId: "owner-1", themeId: "mapper-dark" },
      update: { themeId: "mapper-dark" },
    });
    expect(mocks.updateMapDocument).not.toHaveBeenCalled();

    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: true, isOwner: true });
    await expect(updateMapThemeAction("map-1", "mapper-light")).resolves.toBe(true);
    expect(mocks.updateMapDocument).toHaveBeenCalledWith({
      where: { id: "map-1" },
      data: { defaultThemeId: "mapper-light" },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/maps/map-1");
  });

  it("validates map updates", async () => {
    await expect(updateMapAction("map-1", editState, form({ ...mapData, name: "A" }))).resolves.toEqual({
      error: "Vérifiez le nom, la description et la confidentialité.",
      success: null,
    });
  });

  it("rejects updates to a map not owned by the user", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    await expect(updateMapAction("map-1", editState, form(mapData))).resolves.toEqual({
      error: "Cette carte ne peut pas être modifiée.", success: null,
    });
  });

  it("updates an owned map and revalidates it", async () => {
    await expect(updateMapAction("map-1", editState, form(mapData))).resolves.toEqual({
      error: null, success: "Carte mise à jour.",
    });
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "map-1", creatorId: "owner-1" },
      data: mapData,
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/maps/map-1");
  });

  it("accepts an omitted description when updating", async () => {
    await updateMapAction(
      "map-1",
      editState,
      form({ name: "Eldoria", visibility: "PUBLIC" }),
    );
    expect(mocks.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: { name: "Eldoria", description: "", visibility: "PUBLIC" },
    }));
  });

  it("ignores deletion attempts on maps not owned by the user", async () => {
    mocks.deleteMany.mockResolvedValue({ count: 0 });
    await expect(deleteMapAction("map-1")).resolves.toBeUndefined();
    expect(mocks.redirect).not.toHaveBeenCalledWith("/workspace");
  });

  it("deletes an owned map and redirects to the catalogue", async () => {
    await deleteMapAction("map-1");
    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: { id: "map-1", creatorId: "owner-1" },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/library");
    expect(mocks.redirect).toHaveBeenCalledWith("/workspace");
  });

  it("validates invitation fields", async () => {
    await expect(inviteMapAction("map-1", inviteState, form({ email: "bad", role: "OWNER" }))).resolves.toEqual({
      error: "Renseignez un e-mail et un rôle valides.", success: null,
    });
  });

  it.each([
    ["FORBIDDEN", "Seul le créateur peut gérer les invitations."],
    ["NOT_FOUND", "Aucun compte ne correspond à cet e-mail."],
    ["OWNER", "Le créateur possède déjà tous les droits."],
  ] as const)("handles the %s invitation result", async (result, error) => {
    mocks.inviteUserToMap.mockResolvedValue(result);
    await expect(inviteMapAction("map-1", inviteState, form({ email: "guest@example.com", role: "VIEWER" }))).resolves.toEqual({ error, success: null });
  });

  it("invites a user and revalidates both catalogues", async () => {
    await expect(inviteMapAction("map-1", inviteState, form({ email: "guest@example.com", role: "EDITOR" }))).resolves.toEqual({
      error: null, success: "Invitation enregistrée.",
    });
    expect(mocks.inviteUserToMap).toHaveBeenCalledWith({
      mapId: "map-1", inviterId: "owner-1", email: "guest@example.com", role: "EDITOR",
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/maps/map-1");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/workspace");
  });

  it("creates a valid water area", async () => {
    const input = { brushShape: "ROUND" as const, brushWidth: 20, points: [{ x: 1, y: 2 }] };
    await expect(createWaterAreaAction("map-1", input)).resolves.toEqual({ id: "water-1" });
    expect(mocks.createWater).toHaveBeenCalledWith(expect.objectContaining({ data: { mapId: "map-1", ...input } }));
  });

  it("rejects invalid, anonymous and forbidden water creation", async () => {
    await expect(createWaterAreaAction("map-1", { brushShape: "ROUND", brushWidth: 1, points: [] })).resolves.toBeNull();
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(createWaterAreaAction("map-1", { brushShape: "ROUND", brushWidth: 20, points: [{ x: 0, y: 0 }] })).resolves.toBeNull();
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false });
    await expect(createWaterAreaAction("map-1", { brushShape: "SQUARE", brushWidth: 20, points: [{ x: 0, y: 0 }] })).resolves.toBeNull();
  });

  it("updates water metadata after permission checks", async () => {
    await expect(updateWaterAreaAction("water-1", { name: "Lac", description: "Bleu" })).resolves.toBe(true);
    expect(mocks.updateWater).toHaveBeenCalled();
    await expect(updateWaterAreaAction("water-1", { name: "", description: "" })).resolves.toBe(false);
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(updateWaterAreaAction("water-1", { name: "Lac", description: "" })).resolves.toBe(false);
    mocks.findWater.mockResolvedValueOnce(null);
    await expect(updateWaterAreaAction("water-1", { name: "Lac", description: "" })).resolves.toBe(false);
    mocks.getMapAccess.mockResolvedValueOnce(null);
    await expect(updateWaterAreaAction("water-1", { name: "Lac", description: "" })).resolves.toBe(false);
  });

  it("deletes all objects after permission checks", async () => {
    await expect(deleteAllMapObjectsAction("map-1")).resolves.toBe(true);
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(deleteAllMapObjectsAction("map-1")).resolves.toBe(false);
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false });
    await expect(deleteAllMapObjectsAction("map-1")).resolves.toBe(false);
  });

  it("creates and updates a forest area", async () => {
    const input = { brushShape: "ROUND" as const, brushWidth: 30, points: [{ x: 2, y: 3 }] };
    await expect(createForestAreaAction("map-1", input)).resolves.toEqual({ id: "forest-1" });
    expect(mocks.createForest).toHaveBeenCalledWith(expect.objectContaining({ data: { mapId: "map-1", ...input } }));
    await expect(updateForestAreaAction("forest-1", { name: "Bois", description: "Dense" })).resolves.toBe(true);
    expect(mocks.updateForest).toHaveBeenCalled();
  });

  it("deletes selected map areas after validation and permission checks", async () => {
    await expect(deleteMapAreasAction("map-1", { waterIds: ["water-1"], forestIds: ["forest-1"], reliefIds: ["relief-1"] })).resolves.toBe(true);
    expect(mocks.deleteWater).toHaveBeenCalledWith({ where: { mapId: "map-1", id: { in: ["water-1"] } } });
    expect(mocks.deleteForest).toHaveBeenCalledWith({ where: { mapId: "map-1", id: { in: ["forest-1"] } } });
    expect(mocks.deleteRelief).toHaveBeenCalledWith({ where: { mapId: "map-1", id: { in: ["relief-1"] } } });
    await expect(deleteMapAreasAction("map-1", { waterIds: [""], forestIds: [], reliefIds: [] })).resolves.toBe(false);
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(deleteMapAreasAction("map-1", { waterIds: [], forestIds: [], reliefIds: [] })).resolves.toBe(false);
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false });
    await expect(deleteMapAreasAction("map-1", { waterIds: [], forestIds: [], reliefIds: [] })).resolves.toBe(false);
  });

  it("creates a persistent eraser stroke after permission checks", async () => {
    const input = { scope: "ALL" as const, brushShape: "ROUND" as const, brushWidth: 20, points: [{ x: 0, y: 0 }], waterAreaIds: ["water-1"], forestAreaIds: ["forest-1"], reliefAreaIds: ["relief-1"] };
    await expect(createEraserStrokeAction("map-1", input)).resolves.toEqual({ id: "eraser-1" });
    expect(mocks.createEraser).toHaveBeenCalledWith(expect.objectContaining({ data: { mapId: "map-1", ...input } }));
    await expect(createEraserStrokeAction("map-1", { ...input, scope: "BAD" as "ALL" })).resolves.toBeNull();
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(createEraserStrokeAction("map-1", input)).resolves.toBeNull();
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false });
    await expect(createEraserStrokeAction("map-1", input)).resolves.toBeNull();
  });

  it("creates and updates a relief area", async () => {
    const input = { brushShape: "ROUND" as const, brushWidth: 25, points: [{ x: 4, y: 5 }] };
    await expect(createReliefAreaAction("map-1", input)).resolves.toEqual({ id: "relief-1" });
    expect(mocks.createRelief).toHaveBeenCalledWith(expect.objectContaining({ data: { mapId: "map-1", ...input } }));
    await expect(updateReliefAreaAction("relief-1", { name: "Mont", description: "Haut" })).resolves.toBe(true);
    expect(mocks.updateRelief).toHaveBeenCalled();
  });

  it("rejects invalid, anonymous and forbidden relief creation", async () => {
    await expect(createReliefAreaAction("map-1", { brushShape: "ROUND", brushWidth: 1, points: [] })).resolves.toBeNull();
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(createReliefAreaAction("map-1", { brushShape: "ROUND", brushWidth: 20, points: [{ x: 0, y: 0 }] })).resolves.toBeNull();
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false });
    await expect(createReliefAreaAction("map-1", { brushShape: "SQUARE", brushWidth: 20, points: [{ x: 0, y: 0 }] })).resolves.toBeNull();
  });

  it("checks every relief metadata permission", async () => {
    await expect(updateReliefAreaAction("relief-1", { name: "", description: "" })).resolves.toBe(false);
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(updateReliefAreaAction("relief-1", { name: "Mont", description: "" })).resolves.toBe(false);
    mocks.findRelief.mockResolvedValueOnce(null);
    await expect(updateReliefAreaAction("relief-1", { name: "Mont", description: "" })).resolves.toBe(false);
    mocks.getMapAccess.mockResolvedValueOnce(null);
    await expect(updateReliefAreaAction("relief-1", { name: "Mont", description: "" })).resolves.toBe(false);
  });

  it("rejects invalid, anonymous and forbidden forest creation", async () => {
    await expect(createForestAreaAction("map-1", { brushShape: "ROUND", brushWidth: 1, points: [] })).resolves.toBeNull();
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(createForestAreaAction("map-1", { brushShape: "ROUND", brushWidth: 20, points: [{ x: 0, y: 0 }] })).resolves.toBeNull();
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false });
    await expect(createForestAreaAction("map-1", { brushShape: "SQUARE", brushWidth: 20, points: [{ x: 0, y: 0 }] })).resolves.toBeNull();
  });

  it("checks every forest metadata permission", async () => {
    await expect(updateForestAreaAction("forest-1", { name: "", description: "" })).resolves.toBe(false);
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(updateForestAreaAction("forest-1", { name: "Bois", description: "" })).resolves.toBe(false);
    mocks.findForest.mockResolvedValueOnce(null);
    await expect(updateForestAreaAction("forest-1", { name: "Bois", description: "" })).resolves.toBe(false);
    mocks.getMapAccess.mockResolvedValueOnce(null);
    await expect(updateForestAreaAction("forest-1", { name: "Bois", description: "" })).resolves.toBe(false);
  });

  it.each([
    ["WATER", mocks.createWater, mocks.deleteWaterOne, "waterAreaIds"],
    ["FORESTS", mocks.createForest, mocks.deleteForestOne, "forestAreaIds"],
    ["RELIEF", mocks.createRelief, mocks.deleteReliefOne, "reliefAreaIds"],
  ] as const)("splits a %s area into persistent fragments", async (kind, createArea, deleteArea, targetField) => {
    const sourceId = kind === "WATER" ? "water-1" : kind === "FORESTS" ? "forest-1" : "relief-1";
    mocks.findErasers.mockResolvedValueOnce([
      { id: "eraser-1", [targetField]: [sourceId] },
      { id: "older-eraser", [targetField]: ["kept-area", sourceId] },
    ]);
    createArea
      .mockResolvedValueOnce({ id: `${kind.toLowerCase()}-left` })
      .mockResolvedValueOnce({ id: `${kind.toLowerCase()}-right` });
    const fragments = [[{ x: -10, y: 0 }], [{ x: 10, y: 0 }]];
    await expect(splitMapAreaAction({ kind, areaId: `${kind.toLowerCase()}-1`, eraserId: "eraser-1", fragments }))
      .resolves.toEqual([{ id: `${kind.toLowerCase()}-left` }, { id: `${kind.toLowerCase()}-right` }]);
    expect(deleteArea).toHaveBeenCalled();
    expect(mocks.findErasers).toHaveBeenCalledWith({
      where: { mapId: "map-1", [targetField]: { has: sourceId } },
      select: { id: true, [targetField]: true },
    });
    expect(mocks.updateEraser).toHaveBeenNthCalledWith(1, {
      where: { id: "eraser-1" },
      data: { [targetField]: { set: [`${kind.toLowerCase()}-left`, `${kind.toLowerCase()}-right`] } },
    });
    expect(mocks.updateEraser).toHaveBeenNthCalledWith(2, {
      where: { id: "older-eraser" },
      data: { [targetField]: { set: ["kept-area", `${kind.toLowerCase()}-left`, `${kind.toLowerCase()}-right`] } },
    });
  });

  it("rejects invalid, anonymous, missing and forbidden splits", async () => {
    const valid = { kind: "WATER" as const, areaId: "water-1", eraserId: "eraser-1", fragments: [[{ x: 0, y: 0 }]] };
    await expect(splitMapAreaAction({ ...valid, fragments: [[]] })).resolves.toBeNull();
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(splitMapAreaAction(valid)).resolves.toBeNull();
    mocks.findWater.mockResolvedValueOnce(null);
    await expect(splitMapAreaAction(valid)).resolves.toBeNull();
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false });
    await expect(splitMapAreaAction(valid)).resolves.toBeNull();
  });

  it("returns null when the area to split no longer exists", async () => {
    mocks.findWater.mockReset().mockResolvedValueOnce(null);
    await expect(splitMapAreaAction({
      kind: "WATER",
      areaId: "missing",
      eraserId: "eraser-1",
      fragments: [[{ x: 0, y: 0 }]],
    })).resolves.toBeNull();
  });

  it("creates divided and undivided custom road presets", async () => {
    const input = { name: "Boulevard", category: "URBAN" as const, lanesForward: 2, lanesBackward: 1, divided: true, medianWidth: 4, medianType: "PLANTED" as const, sidewalkLeft: true, sidewalkRight: false, cycleTrackLeft: false, cycleTrackRight: true, motorway: false, defaultSpeed: 50 };
    await expect(createRoadPresetAction("map-1", input)).resolves.toEqual({ id: "road-preset-1" });
    expect(mocks.createRoadPreset).toHaveBeenLastCalledWith(expect.objectContaining({ data: { ...input, mapSelections: { create: { mapId: "map-1" } } } }));
    await createRoadPresetAction("map-1", { ...input, name: "Rue", divided: false, medianWidth: 12, medianType: "GRASS" });
    expect(mocks.createRoadPreset).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ divided: false, medianWidth: 0, medianType: "NONE" }) }));
    await createRoadPresetAction("map-1", { ...input, name: "Autoroute", category: "RURAL", divided: false, medianType: "PLANTED", motorway: true });
    expect(mocks.createRoadPreset).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ divided: true, medianType: "NONE", sidewalkLeft: false, sidewalkRight: false, cycleTrackLeft: false, cycleTrackRight: false, motorway: true }) }));
  });

  it("rejects invalid, anonymous, forbidden and duplicate road presets", async () => {
    const valid = { name: "Boulevard", category: "RURAL" as const, lanesForward: 1, lanesBackward: 1, divided: false, medianWidth: 0, medianType: "NONE" as const, sidewalkLeft: false, sidewalkRight: false, cycleTrackLeft: false, cycleTrackRight: false, motorway: false, defaultSpeed: 80 };
    await expect(createRoadPresetAction("map-1", { ...valid, lanesForward: 0, lanesBackward: 0 })).resolves.toBeNull();
    await expect(createRoadPresetAction("map-1", { ...valid, category: "URBAN", motorway: true })).resolves.toBeNull();
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(createRoadPresetAction("map-1", valid)).resolves.toBeNull();
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false });
    await expect(createRoadPresetAction("map-1", valid)).resolves.toBeNull();
    mocks.findMapRoadPreset.mockResolvedValueOnce({ presetId: "duplicate" });
    await expect(createRoadPresetAction("map-1", valid)).resolves.toBeNull();
    mocks.createRoadPreset.mockRejectedValueOnce(new Error("duplicate"));
    await expect(createRoadPresetAction("map-1", valid)).resolves.toBeNull();
  });

  it("deletes only editable custom road presets from their map", async () => {
    await expect(deleteRoadPresetAction("map-1", "preset-1")).resolves.toBe(true);
    expect(mocks.deleteRoadPreset).toHaveBeenCalledWith({ where: { mapId: "map-1", presetId: "preset-1" } });
    expect(mocks.deleteRoadPresetDefinition).toHaveBeenCalledWith({ where: { id: "preset-1", defaultSelection: null, mapSelections: { none: {} } } });
    mocks.deleteRoadPreset.mockResolvedValueOnce({ count: 0 });
    await expect(deleteRoadPresetAction("map-1", "missing")).resolves.toBe(false);
    await expect(deleteRoadPresetAction("map-1", "")).resolves.toBe(false);
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(deleteRoadPresetAction("map-1", "preset-1")).resolves.toBe(false);
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false });
    await expect(deleteRoadPresetAction("map-1", "preset-1")).resolves.toBe(false);
  });

  it("creates validated road segments with a preset snapshot", async () => {
    const preset = { id: "urban-one-way-1", name: "1 voie", category: "URBAN" as const, lanesForward: 1, lanesBackward: 0, divided: false, medianWidth: 0, medianType: "NONE" as const, sidewalkLeft: true, sidewalkRight: true, cycleTrackLeft: false, cycleTrackRight: false, motorway: false, defaultSpeed: 30, isCustom: false };
    const input = { preset, speed: 40, method: "STRAIGHT" as const, points: [{ x: 0, y: 0 }, { x: 100, y: 20 }] };
    await expect(createRoadSegmentAction("map-1", input)).resolves.toEqual([expect.objectContaining({ id: "road-segment-1", speed: 40 })]);
    expect(mocks.createRoadSegment).toHaveBeenCalledWith(expect.objectContaining({ data: { mapId: "map-1", ...input } }));
    await expect(createRoadSegmentAction("map-1", { ...input, points: [{ x: 0, y: 0 }] })).resolves.toBeNull();
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(createRoadSegmentAction("map-1", { ...input, method: "CURVE" })).resolves.toBeNull();
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false });
    await expect(createRoadSegmentAction("map-1", { ...input, method: "MIXED" })).resolves.toBeNull();
  });

  it("persistently splits roads at newly formed intersections", async () => {
    const preset = { id: "urban", name: "Rue", category: "URBAN" as const, lanesForward: 1, lanesBackward: 1, divided: false, medianWidth: 0, medianType: "NONE" as const, sidewalkLeft: true, sidewalkRight: true, cycleTrackLeft: false, cycleTrackRight: false, motorway: false, defaultSpeed: 50, isCustom: false };
    const stored = [
      { id: "horizontal", name: "Axe A", description: "", preset, speed: 50, method: "STRAIGHT", points: [{ x: -10, y: 0 }, { x: 10, y: 0 }] },
      { id: "vertical", name: "Axe B", description: "", preset, speed: 30, method: "STRAIGHT", points: [{ x: 0, y: -10 }, { x: 0, y: 10 }] },
    ];
    mocks.findRoadSegments.mockResolvedValueOnce([stored[0]]).mockResolvedValueOnce(stored).mockResolvedValueOnce(stored);
    await createRoadSegmentAction("map-1", { preset, speed: 30, method: "STRAIGHT", points: stored[1].points });
    expect(mocks.deleteRoadSegments).toHaveBeenCalledWith({ where: { mapId: "map-1", id: { in: ["horizontal", "vertical"] } } });
    expect(mocks.createRoadSegment).toHaveBeenCalledTimes(5);
    expect(mocks.createRoadSegment).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ mapId: "map-1", name: "Axe A", points: [{ x: -10, y: 0 }, { x: 0, y: 0 }] }) }));
  });

  it("merges a compatible continuation into one persistent road segment", async () => {
    const preset = { id: "urban", name: "Rue", category: "URBAN" as const, lanesForward: 1, lanesBackward: 1, divided: false, medianWidth: 0, medianType: "NONE" as const, sidewalkLeft: true, sidewalkRight: true, cycleTrackLeft: false, cycleTrackRight: false, motorway: false, defaultSpeed: 50, isCustom: false };
    const previous = { id: "previous", name: "Axe", description: "", preset, speed: 50, method: "STRAIGHT", points: [{ x: -10, y: 0 }, { x: 0, y: 0 }] };
    mocks.findRoadSegments.mockResolvedValue([previous]);
    await createRoadSegmentAction("map-1", { preset, speed: 50, method: "CURVE", points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] });
    expect(mocks.updateRoadSegment).toHaveBeenCalledWith({ where: { id: "previous" }, data: { preset, speed: 50, method: "MIXED", points: [{ x: -10, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 10 }] } });
    expect(mocks.createRoadSegment).not.toHaveBeenCalled();

    mocks.updateRoadSegment.mockClear();
    await createRoadSegmentAction("map-1", { preset, speed: 50, method: "STRAIGHT", points: [{ x: 0, y: 0 }, { x: 20, y: 0 }] });
    expect(mocks.updateRoadSegment).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ method: "STRAIGHT" }) }));

    mocks.updateRoadSegment.mockClear();
    await createRoadSegmentAction("map-1", { preset, speed: 50, method: "STRAIGHT", points: [{ x: -10, y: 0 }, { x: -20, y: 0 }] });
    expect(mocks.updateRoadSegment).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ points: [{ x: -20, y: 0 }, { x: -10, y: 0 }, { x: 0, y: 0 }] }) }));

    mocks.updateRoadSegment.mockClear();
    mocks.createRoadSegment.mockClear();
    const otherPreset = { ...preset, id: "other" };
    await createRoadSegmentAction("map-1", { preset: otherPreset, speed: 50, method: "STRAIGHT", points: [{ x: 0, y: 0 }, { x: 20, y: 0 }] });
    expect(mocks.updateRoadSegment).not.toHaveBeenCalled();
    expect(mocks.createRoadSegment).toHaveBeenCalled();

    mocks.createRoadSegment.mockClear();
    await createRoadSegmentAction("map-1", { preset, speed: 30, method: "STRAIGHT", points: [{ x: 0, y: 0 }, { x: 20, y: 0 }] });
    expect(mocks.updateRoadSegment).not.toHaveBeenCalled();
    expect(mocks.createRoadSegment).toHaveBeenCalled();

    mocks.createRoadSegment.mockClear();
    mocks.findRoadSegments.mockResolvedValue([{ ...previous, id: "first" }, { ...previous, id: "second" }, { ...previous, id: "empty", points: [] }]);
    await createRoadSegmentAction("map-1", { preset, speed: 50, method: "STRAIGHT", points: [{ x: 0, y: 0 }, { x: 20, y: 0 }] });
    expect(mocks.createRoadSegment).toHaveBeenCalled();
  });

  it("updates the metadata shared by every segment of a road axis", async () => {
    const preset = { id: "urban-two-way-2", name: "2 × 1 voie · double sens", category: "URBAN" as const, lanesForward: 1, lanesBackward: 1, divided: false, medianWidth: 0, medianType: "NONE" as const, sidewalkLeft: true, sidewalkRight: true, cycleTrackLeft: false, cycleTrackRight: false, motorway: false, defaultSpeed: 50, isCustom: false };
    const input = { segmentIds: ["road-1", "road-2"], name: "Boulevard central", description: "Axe structurant", preset, speed: 50 };
    await expect(updateRoadAxisAction("map-1", input)).resolves.toBe(true);
    expect(mocks.updateRoadSegments).toHaveBeenCalledWith({ where: { mapId: "map-1", id: { in: input.segmentIds } }, data: { name: input.name, description: input.description, preset, speed: 50 } });
    mocks.updateRoadSegments.mockResolvedValueOnce({ count: 1 });
    await expect(updateRoadAxisAction("map-1", input)).resolves.toBe(false);
    await expect(updateRoadAxisAction("map-1", { ...input, segmentIds: [] })).resolves.toBe(false);
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(updateRoadAxisAction("map-1", input)).resolves.toBe(false);
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false });
    await expect(updateRoadAxisAction("map-1", input)).resolves.toBe(false);
  });

  it("deletes every segment belonging to a selected road axis", async () => {
    mocks.deleteRoadSegments.mockResolvedValueOnce({ count: 2 });
    await expect(deleteRoadAxisAction("map-1", ["road-1", "road-2"])).resolves.toBe(true);
    expect(mocks.deleteRoadSegments).toHaveBeenCalledWith({ where: { mapId: "map-1", id: { in: ["road-1", "road-2"] } } });
    mocks.deleteRoadSegments.mockResolvedValueOnce({ count: 1 });
    await expect(deleteRoadAxisAction("map-1", ["road-1", "road-2"])).resolves.toBe(false);
    await expect(deleteRoadAxisAction("map-1", [])).resolves.toBe(false);
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    await expect(deleteRoadAxisAction("map-1", ["road-1"])).resolves.toBe(false);
    mocks.getMapAccess.mockResolvedValueOnce({ canEdit: false });
    await expect(deleteRoadAxisAction("map-1", ["road-1"])).resolves.toBe(false);
  });
});
