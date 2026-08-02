import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const database = {
    mapDocument: { findMany: vi.fn(), findUnique: vi.fn() },
    mapInvitation: { upsert: vi.fn() },
    user: { findUnique: vi.fn() },
  };
  return { database, getDatabase: vi.fn(() => database) };
});

vi.mock("@/lib/database", () => ({ getDatabase: mocks.getDatabase }));

import {
  getMapAccess,
  inviteUserToMap,
  isMapRole,
  isMapVisibility,
  listPublicMaps,
  listUserMaps,
} from "@/lib/maps";

const baseMap = {
  id: "map-1",
  creatorId: "owner-1",
  visibility: "PRIVATE",
  creator: { id: "owner-1", username: "alice" },
  invitations: [],
  defaultThemeId: "mapper-dark",
  themePreferences: [],
};

describe("map services", () => {
  beforeEach(() => {
    mocks.database.mapDocument.findMany.mockResolvedValue([]);
    mocks.database.mapDocument.findUnique.mockResolvedValue(baseMap);
    mocks.database.user.findUnique.mockResolvedValue({ id: "guest-1" });
  });

  it("validates visibility and invitation roles", () => {
    expect(isMapVisibility("PRIVATE")).toBe(true);
    expect(isMapVisibility("PUBLIC")).toBe(true);
    expect(isMapVisibility("SECRET")).toBe(false);
    expect(isMapRole("VIEWER")).toBe(true);
    expect(isMapRole("EDITOR")).toBe(true);
    expect(isMapRole("OWNER")).toBe(false);
  });

  it("lists a user catalogue and the public library", async () => {
    await expect(listUserMaps("user-1")).resolves.toEqual([]);
    expect(mocks.database.mapDocument.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { OR: [{ creatorId: "user-1" }, { invitations: { some: { userId: "user-1" } } }] },
    }));
    await expect(listPublicMaps()).resolves.toEqual([]);
    expect(mocks.database.mapDocument.findMany).toHaveBeenLastCalledWith(expect.objectContaining({
      where: { visibility: "PUBLIC" },
    }));
  });

  it("returns no access for a missing map", async () => {
    mocks.database.mapDocument.findUnique.mockResolvedValue(null);
    await expect(getMapAccess("missing")).resolves.toBeNull();
  });

  it("allows anyone to read a public map without editing", async () => {
    mocks.database.mapDocument.findUnique.mockResolvedValue({ ...baseMap, visibility: "PUBLIC" });
    await expect(getMapAccess("map-1")).resolves.toMatchObject({ canRead: true, canEdit: false, isOwner: false });
  });

  it("allows owners to read and edit private maps", async () => {
    await expect(getMapAccess("map-1", "owner-1")).resolves.toMatchObject({ canRead: true, canEdit: true, isOwner: true, mapThemeId: "mapper-dark" });
  });

  it("applies viewer and editor invitations", async () => {
    mocks.database.mapDocument.findUnique.mockResolvedValue({ ...baseMap, invitations: [{ role: "VIEWER" }], themePreferences: [{ themeId: "interstate-light" }] });
    await expect(getMapAccess("map-1", "guest-1")).resolves.toMatchObject({ canRead: true, canEdit: false, mapThemeId: "interstate-light" });
    mocks.database.mapDocument.findUnique.mockResolvedValue({ ...baseMap, invitations: [{ role: "EDITOR" }] });
    await expect(getMapAccess("map-1", "guest-1")).resolves.toMatchObject({ canRead: true, canEdit: true });
  });

  it("denies anonymous access to a private map", async () => {
    await expect(getMapAccess("map-1")).resolves.toMatchObject({ canRead: false, canEdit: false });
    await expect(getMapAccess("map-1", "admin-1", true)).resolves.toMatchObject({ canRead: true, canEdit: false, isOwner: false });
  });

  it("only lets the creator invite", async () => {
    mocks.database.mapDocument.findUnique.mockResolvedValue(null);
    await expect(inviteUserToMap({ mapId: "map-1", inviterId: "owner-1", email: "a@b.com", role: "VIEWER" })).resolves.toBe("FORBIDDEN");
    mocks.database.mapDocument.findUnique.mockResolvedValue({ creatorId: "other" });
    await expect(inviteUserToMap({ mapId: "map-1", inviterId: "owner-1", email: "a@b.com", role: "VIEWER" })).resolves.toBe("FORBIDDEN");
  });

  it("handles unknown users and the owner", async () => {
    mocks.database.mapDocument.findUnique.mockResolvedValue({ creatorId: "owner-1" });
    mocks.database.user.findUnique.mockResolvedValue(null);
    await expect(inviteUserToMap({ mapId: "map-1", inviterId: "owner-1", email: "none@b.com", role: "VIEWER" })).resolves.toBe("NOT_FOUND");
    mocks.database.user.findUnique.mockResolvedValue({ id: "owner-1" });
    await expect(inviteUserToMap({ mapId: "map-1", inviterId: "owner-1", email: "owner@b.com", role: "VIEWER" })).resolves.toBe("OWNER");
  });

  it("creates or updates an invitation", async () => {
    mocks.database.mapDocument.findUnique.mockResolvedValue({ creatorId: "owner-1" });
    await expect(inviteUserToMap({ mapId: "map-1", inviterId: "owner-1", email: " Guest@Example.com ", role: "EDITOR" })).resolves.toBe("INVITED");
    expect(mocks.database.mapInvitation.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({ userId: "guest-1", role: "EDITOR" }),
      update: { role: "EDITOR", invitedById: "owner-1" },
    }));
  });
});
