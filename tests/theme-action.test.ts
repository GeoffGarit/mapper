import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/database", () => ({
  getDatabase: () => ({ user: { update: mocks.update } }),
}));

import { updateThemeAction } from "@/app/actions/theme";

describe("updateThemeAction", () => {
  beforeEach(() => {
    mocks.getCurrentUser.mockResolvedValue({ id: "user-1" });
  });

  it("rejects invalid preferences", async () => {
    await expect(updateThemeAction("SEPIA" as "DARK")).resolves.toEqual({ ok: false });
  });

  it("rejects anonymous updates", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);
    await expect(updateThemeAction("LIGHT")).resolves.toEqual({ ok: false });
  });

  it("persists an authenticated preference", async () => {
    await expect(updateThemeAction("DARK")).resolves.toEqual({ ok: true });
    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { theme: "DARK" },
    });
  });
});
