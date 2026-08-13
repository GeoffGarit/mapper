/// <reference types="jest" />

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({
  requireAdmin: jest.fn(),
  updateUser: jest.fn(),
  deleteUsers: jest.fn(),
  updateMaps: jest.fn(),
  deleteMaps: jest.fn(),
  createRoadPreset: jest.fn(),
  updateRoadPreset: jest.fn(),
  deleteRoadPresetDefinition: jest.fn(),
  findDefaultRoadPreset: jest.fn(),
  findDefaultRoadPresetDuplicate: jest.fn(),
  countRoadPresets: jest.fn(),
  deleteRoadPresets: jest.fn(),
  createMapTheme: jest.fn(),
  findMapTheme: jest.fn(),
  deleteMapTheme: jest.fn(),
  revalidatePath: jest.fn(),
});

jest.mock("next/cache", () => ({ revalidatePath: mockDeferred(() => mocks.revalidatePath) }));
jest.mock("@/lib/auth", () => ({ requireAdmin: mockDeferred(() => mocks.requireAdmin) }));
jest.mock("@/lib/database", () => ({ getDatabase: () => ({
  user: { update: mockDeferred(() => mocks.updateUser), deleteMany: mockDeferred(() => mocks.deleteUsers) },
  mapDocument: { updateMany: mockDeferred(() => mocks.updateMaps), deleteMany: mockDeferred(() => mocks.deleteMaps) },
  roadPreset: { create: mockDeferred(() => mocks.createRoadPreset), update: mockDeferred(() => mocks.updateRoadPreset), deleteMany: mockDeferred(() => mocks.deleteRoadPresetDefinition) },
  defaultRoadPreset: { findUnique: mockDeferred(() => mocks.findDefaultRoadPreset), findFirst: mockDeferred(() => mocks.findDefaultRoadPresetDuplicate), count: mockDeferred(() => mocks.countRoadPresets), deleteMany: mockDeferred(() => mocks.deleteRoadPresets) },
  mapThemeDefinition: { create: mockDeferred(() => mocks.createMapTheme), findUnique: mockDeferred(() => mocks.findMapTheme), delete: mockDeferred(() => mocks.deleteMapTheme) },
}) }));

import { createAdminRoadPresetAction, deleteAdminMapAction, deleteAdminMapThemeAction, deleteAdminRoadPresetAction, deleteAdminUserAction, importAdminMapThemeAction, updateAdminMapVisibilityAction, updateAdminRoadPresetAction, updateAdminUserAction } from "@/app/actions/admin";
import { BUILT_IN_MAP_THEMES } from "@mapper/map-renderer";
import type { RoadPresetInput } from "@/lib/road-presets";

const state = { error: null, success: null };
const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
};
const roadPreset: RoadPresetInput = {
  name: "Boulevard global",
  category: "URBAN",
  lanesForward: 2,
  lanesBackward: 2,
  divided: true,
  medianWidth: 3,
  medianType: "PLANTED",
  sidewalkLeft: true,
  sidewalkRight: true,
  cycleTrackLeft: false,
  cycleTrackRight: false,
  motorway: false,
  defaultSpeed: 50,
};

describe("admin actions", () => {
  beforeEach(() => {
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1" });
    mocks.updateUser.mockResolvedValue({});
    mocks.deleteUsers.mockResolvedValue({ count: 1 });
    mocks.updateMaps.mockResolvedValue({ count: 1 });
    mocks.deleteMaps.mockResolvedValue({ count: 1 });
    mocks.createRoadPreset.mockResolvedValue({ id: "preset-1", ...roadPreset });
    mocks.updateRoadPreset.mockResolvedValue({ id: "preset-1", ...roadPreset, name: "Boulevard modifié" });
    mocks.deleteRoadPresetDefinition.mockResolvedValue({ count: 1 });
    mocks.findDefaultRoadPreset.mockResolvedValue({ presetId: "preset-1" });
    mocks.findDefaultRoadPresetDuplicate.mockResolvedValue(null);
    mocks.countRoadPresets.mockResolvedValue(2);
    mocks.deleteRoadPresets.mockResolvedValue({ count: 1 });
    mocks.createMapTheme.mockResolvedValue({});
    mocks.findMapTheme.mockResolvedValue({ builtIn: false, _count: { defaultMaps: 0, preferences: 0 } });
    mocks.deleteMapTheme.mockResolvedValue({});
  });

  it("validates, normalizes and updates users", async () => {
    await expect(updateAdminUserAction("user-1", state, form({ email: "bad", username: "!" }))).resolves.toEqual({ error: "Vérifiez le username et l’e-mail.", success: null });
    await expect(updateAdminUserAction("user-1", state, form({ email: " ALICE@EXAMPLE.COM ", username: " Alice_Map " }))).resolves.toEqual({ error: null, success: "Compte mis à jour." });
    expect(mocks.updateUser).toHaveBeenCalledWith({ where: { id: "user-1" }, data: { email: "alice@example.com", username: "alice_map" } });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin");
    expect(mocks.revalidatePath).not.toHaveBeenCalledWith("/workspace");
    await updateAdminUserAction("admin-1", state, form({ email: "admin@example.com", username: "admin" }));
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/workspace");
  });

  it("reports conflicting or missing users", async () => {
    mocks.updateUser.mockRejectedValue(new Error("unique"));
    await expect(updateAdminUserAction("user-1", state, form({ email: "alice@example.com", username: "alice" }))).resolves.toEqual({ error: "Compte introuvable ou identifiants déjà utilisés.", success: null });
  });

  it("protects the current admin and deletes other users", async () => {
    await deleteAdminUserAction("admin-1");
    expect(mocks.deleteUsers).not.toHaveBeenCalled();
    await deleteAdminUserAction("user-1");
    expect(mocks.deleteUsers).toHaveBeenCalledWith({ where: { id: "user-1" } });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/library");
  });

  it("moderates map visibility with validation and missing-map feedback", async () => {
    await expect(updateAdminMapVisibilityAction("map-1", state, form({ visibility: "HIDDEN" }))).resolves.toEqual({ error: "Statut de publication invalide.", success: null });
    mocks.updateMaps.mockResolvedValueOnce({ count: 0 });
    await expect(updateAdminMapVisibilityAction("missing", state, form({ visibility: "PRIVATE" }))).resolves.toEqual({ error: "Carte introuvable.", success: null });
    await expect(updateAdminMapVisibilityAction("map-1", state, form({ visibility: "PUBLIC" }))).resolves.toEqual({ error: null, success: "Statut mis à jour." });
    expect(mocks.updateMaps).toHaveBeenLastCalledWith({ where: { id: "map-1" }, data: { visibility: "PUBLIC" } });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/maps/map-1");
  });

  it("deletes maps as a moderation action", async () => {
    await deleteAdminMapAction("map-1");
    expect(mocks.deleteMaps).toHaveBeenCalledWith({ where: { id: "map-1" } });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/library");
  });

  it("creates and updates valid default road presets", async () => {
    await expect(createAdminRoadPresetAction(roadPreset)).resolves.toEqual({ error: null, preset: { id: "preset-1", ...roadPreset, isCustom: false } });
    expect(mocks.createRoadPreset).toHaveBeenCalledWith({ data: { ...roadPreset, defaultSelection: { create: {} } } });
    const motorway = { ...roadPreset, category: "RURAL" as const, divided: true, medianType: "NONE" as const, sidewalkLeft: false, sidewalkRight: false, cycleTrackLeft: false, cycleTrackRight: false, motorway: true };
    mocks.createRoadPreset.mockResolvedValueOnce({ id: "motorway", ...motorway });
    await expect(createAdminRoadPresetAction(motorway)).resolves.toEqual({ error: null, preset: { id: "motorway", ...motorway, isCustom: false } });
    await expect(updateAdminRoadPresetAction("preset-1", { ...roadPreset, name: "Boulevard modifié" })).resolves.toEqual({
      error: null,
      preset: { id: "preset-1", ...roadPreset, name: "Boulevard modifié", isCustom: false },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/maps/[mapId]", "page");
  });

  it("validates default road presets and reports persistence conflicts", async () => {
    await expect(createAdminRoadPresetAction({ ...roadPreset, lanesForward: 0, lanesBackward: 0 })).resolves.toEqual({ error: "Vérifiez les paramètres du preset.", preset: null });
    await expect(createAdminRoadPresetAction({ ...roadPreset, motorway: true })).resolves.toEqual({ error: "Vérifiez les paramètres du preset.", preset: null });
    await expect(updateAdminRoadPresetAction("", roadPreset)).resolves.toEqual({ error: "Vérifiez les paramètres du preset.", preset: null });
    await expect(updateAdminRoadPresetAction("preset-1", { ...roadPreset, defaultSpeed: 0 })).resolves.toEqual({ error: "Vérifiez les paramètres du preset.", preset: null });
    mocks.createRoadPreset.mockRejectedValueOnce(new Error("unique"));
    await expect(createAdminRoadPresetAction(roadPreset)).resolves.toEqual({ error: "Un preset de cette catégorie utilise déjà ce nom.", preset: null });
    mocks.updateRoadPreset.mockRejectedValueOnce(new Error("missing"));
    await expect(updateAdminRoadPresetAction("preset-1", roadPreset)).resolves.toEqual({ error: "Preset introuvable ou nom déjà utilisé dans cette catégorie.", preset: null });
    mocks.findDefaultRoadPresetDuplicate.mockResolvedValueOnce({ presetId: "duplicate" });
    await expect(createAdminRoadPresetAction(roadPreset)).resolves.toEqual({ error: "Un preset de cette catégorie utilise déjà ce nom.", preset: null });
    mocks.findDefaultRoadPreset.mockResolvedValueOnce(null);
    await expect(updateAdminRoadPresetAction("missing", roadPreset)).resolves.toEqual({ error: "Preset introuvable ou nom déjà utilisé dans cette catégorie.", preset: null });
  });

  it("deletes default road presets while preserving a non-empty catalogue", async () => {
    await expect(deleteAdminRoadPresetAction("")).resolves.toEqual({ error: "Preset introuvable." });
    mocks.countRoadPresets.mockResolvedValueOnce(1);
    await expect(deleteAdminRoadPresetAction("last")).resolves.toEqual({ error: "Le catalogue doit conserver au moins un preset." });
    mocks.deleteRoadPresets.mockResolvedValueOnce({ count: 0 });
    await expect(deleteAdminRoadPresetAction("missing")).resolves.toEqual({ error: "Preset introuvable." });
    await expect(deleteAdminRoadPresetAction("preset-1")).resolves.toEqual({ error: null });
    expect(mocks.deleteRoadPresets).toHaveBeenLastCalledWith({ where: { presetId: "preset-1" } });
    expect(mocks.deleteRoadPresetDefinition).toHaveBeenCalledWith({ where: { id: "preset-1", defaultSelection: null, mapSelections: { none: {} } } });
  });

  it("validates and imports SDK map themes", async () => {
    const customTheme = { ...BUILT_IN_MAP_THEMES[0], id: "studio-light", name: "Studio clair" };
    await expect(importAdminMapThemeAction("{")).resolves.toEqual({ error: "Le fichier n’est pas un JSON valide.", theme: null });
    await expect(importAdminMapThemeAction("{}")).resolves.toEqual({ error: "Le manifeste ne respecte pas le SDK de thèmes v1.", theme: null });
    await expect(importAdminMapThemeAction(JSON.stringify(BUILT_IN_MAP_THEMES[0]))).resolves.toEqual({ error: "Cet identifiant est réservé à un thème intégré.", theme: null });
    await expect(importAdminMapThemeAction(JSON.stringify(customTheme))).resolves.toEqual({ error: null, theme: customTheme });
    expect(mocks.createMapTheme).toHaveBeenCalledWith({
      data: {
        id: "studio-light",
        name: "Studio clair",
        description: customTheme.description,
        mode: "LIGHT",
        manifest: customTheme,
        builtIn: false,
      },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/map-themes");

    mocks.createMapTheme.mockRejectedValueOnce(new Error("duplicate"));
    await expect(importAdminMapThemeAction(JSON.stringify(customTheme))).resolves.toEqual({ error: "Un thème utilise déjà cet identifiant.", theme: null });
  });

  it("protects integrated and used themes when deleting", async () => {
    mocks.findMapTheme.mockResolvedValueOnce(null);
    await expect(deleteAdminMapThemeAction("missing")).resolves.toEqual({ error: "Ce thème ne peut pas être supprimé." });
    mocks.findMapTheme.mockResolvedValueOnce({ builtIn: true, _count: { defaultMaps: 0, preferences: 0 } });
    await expect(deleteAdminMapThemeAction("mapper-light")).resolves.toEqual({ error: "Ce thème ne peut pas être supprimé." });
    mocks.findMapTheme.mockResolvedValueOnce({ builtIn: false, _count: { defaultMaps: 1, preferences: 0 } });
    await expect(deleteAdminMapThemeAction("used-default")).resolves.toEqual({ error: "Ce thème est encore utilisé par une carte." });
    mocks.findMapTheme.mockResolvedValueOnce({ builtIn: false, _count: { defaultMaps: 0, preferences: 1 } });
    await expect(deleteAdminMapThemeAction("used-preference")).resolves.toEqual({ error: "Ce thème est encore utilisé par une carte." });
    await expect(deleteAdminMapThemeAction("custom")).resolves.toEqual({ error: null });
    expect(mocks.deleteMapTheme).toHaveBeenCalledWith({ where: { id: "custom" } });
  });
});
