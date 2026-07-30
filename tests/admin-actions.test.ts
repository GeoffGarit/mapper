import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  updateUser: vi.fn(),
  deleteUsers: vi.fn(),
  updateMaps: vi.fn(),
  deleteMaps: vi.fn(),
  createRoadPreset: vi.fn(),
  updateRoadPreset: vi.fn(),
  deleteRoadPresetDefinition: vi.fn(),
  findDefaultRoadPreset: vi.fn(),
  findDefaultRoadPresetDuplicate: vi.fn(),
  countRoadPresets: vi.fn(),
  deleteRoadPresets: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/database", () => ({ getDatabase: () => ({
  user: { update: mocks.updateUser, deleteMany: mocks.deleteUsers },
  mapDocument: { updateMany: mocks.updateMaps, deleteMany: mocks.deleteMaps },
  roadPreset: { create: mocks.createRoadPreset, update: mocks.updateRoadPreset, deleteMany: mocks.deleteRoadPresetDefinition },
  defaultRoadPreset: { findUnique: mocks.findDefaultRoadPreset, findFirst: mocks.findDefaultRoadPresetDuplicate, count: mocks.countRoadPresets, deleteMany: mocks.deleteRoadPresets },
}) }));

import { createAdminRoadPresetAction, deleteAdminMapAction, deleteAdminRoadPresetAction, deleteAdminUserAction, updateAdminMapVisibilityAction, updateAdminRoadPresetAction, updateAdminUserAction } from "@/app/actions/admin";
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
});
