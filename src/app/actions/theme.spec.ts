/// <reference types="jest" />
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({
  getCurrentUser: jest.fn(),
  update: jest.fn(),
});

jest.mock("@/lib/auth", () => ({ getCurrentUser: mockDeferred(() => mocks.getCurrentUser) }));
jest.mock("@/lib/database", () => ({
  getDatabase: () => ({ user: { update: mockDeferred(() => mocks.update) } }),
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
