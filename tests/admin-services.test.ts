import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findUsers: vi.fn(), findMaps: vi.fn() }));
vi.mock("@/lib/database", () => ({ getDatabase: () => ({ user: { findMany: mocks.findUsers }, mapDocument: { findMany: mocks.findMaps } }) }));

import { listAdminMaps, listAdminUsers } from "@/lib/admin";

describe("admin listings", () => {
  it("lists users with moderation counts", async () => {
    mocks.findUsers.mockResolvedValue([{ id: "user-1" }]);
    await expect(listAdminUsers()).resolves.toEqual([{ id: "user-1" }]);
    expect(mocks.findUsers).toHaveBeenCalledWith(expect.objectContaining({ orderBy: { createdAt: "desc" }, select: expect.objectContaining({ admin: true, _count: { select: { createdMaps: true, sessions: true } } }) }));
  });

  it("lists maps with creators and invitation counts", async () => {
    mocks.findMaps.mockResolvedValue([{ id: "map-1" }]);
    await expect(listAdminMaps()).resolves.toEqual([{ id: "map-1" }]);
    expect(mocks.findMaps).toHaveBeenCalledWith(expect.objectContaining({ orderBy: { updatedAt: "desc" }, include: expect.objectContaining({ creator: { select: { username: true, email: true } }, _count: { select: { invitations: true } } }) }));
  });
});
