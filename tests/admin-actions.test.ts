import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  updateUser: vi.fn(),
  deleteUsers: vi.fn(),
  updateMaps: vi.fn(),
  deleteMaps: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/database", () => ({ getDatabase: () => ({ user: { update: mocks.updateUser, deleteMany: mocks.deleteUsers }, mapDocument: { updateMany: mocks.updateMaps, deleteMany: mocks.deleteMaps } }) }));

import { deleteAdminMapAction, deleteAdminUserAction, updateAdminMapVisibilityAction, updateAdminUserAction } from "@/app/actions/admin";

const state = { error: null, success: null };
const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
};

describe("admin actions", () => {
  beforeEach(() => {
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1" });
    mocks.updateUser.mockResolvedValue({});
    mocks.deleteUsers.mockResolvedValue({ count: 1 });
    mocks.updateMaps.mockResolvedValue({ count: 1 });
    mocks.deleteMaps.mockResolvedValue({ count: 1 });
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
});
