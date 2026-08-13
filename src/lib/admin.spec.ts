/// <reference types="jest" />

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({ findUsers: jest.fn(), findMaps: jest.fn(), findRoadPresets: jest.fn() });
jest.mock("@/lib/database", () => ({ getDatabase: () => ({ user: { findMany: mockDeferred(() => mocks.findUsers) }, mapDocument: { findMany: mockDeferred(() => mocks.findMaps) }, defaultRoadPreset: { findMany: mockDeferred(() => mocks.findRoadPresets) } }) }));

import { listAdminMaps, listAdminUsers } from "@/lib/admin";
import { listDefaultRoadPresets } from "@/lib/default-road-presets";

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

  it("lists global road presets as non-custom catalogue entries", async () => {
    const preset = { id: "global", name: "Globale", category: "URBAN", lanesForward: 1, lanesBackward: 1, divided: false, medianWidth: 0, medianType: "NONE", sidewalkLeft: true, sidewalkRight: true, cycleTrackLeft: false, cycleTrackRight: false, motorway: false, defaultSpeed: 50 };
    mocks.findRoadPresets.mockResolvedValue([{ preset }]);
    await expect(listDefaultRoadPresets()).resolves.toEqual([{ ...preset, isCustom: false }]);
    expect(mocks.findRoadPresets).toHaveBeenCalledWith(expect.objectContaining({ orderBy: { createdAt: "asc" }, select: { preset: { select: expect.objectContaining({ id: true, motorway: true }) } } }));
  });
});
