import { getDatabase } from "@/lib/database";

export const mapVisibilities = ["PRIVATE", "PUBLIC"] as const;
export const mapRoles = ["VIEWER", "EDITOR"] as const;

export type MapVisibility = (typeof mapVisibilities)[number];
export type MapRole = (typeof mapRoles)[number];
export type InvitationResult = "INVITED" | "FORBIDDEN" | "NOT_FOUND" | "OWNER";

export function isMapVisibility(value: unknown): value is MapVisibility {
  return mapVisibilities.includes(value as MapVisibility);
}

export function isMapRole(value: unknown): value is MapRole {
  return mapRoles.includes(value as MapRole);
}

export async function listUserMaps(userId: string) {
  return getDatabase().mapDocument.findMany({
    where: {
      OR: [{ creatorId: userId }, { invitations: { some: { userId } } }],
    },
    include: {
      creator: { select: { id: true, username: true } },
      invitations: {
        where: { userId },
        select: { role: true },
      },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function listPublicMaps() {
  return getDatabase().mapDocument.findMany({
    where: { visibility: "PUBLIC" },
    include: { creator: { select: { username: true } } },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getMapAccess(mapId: string, userId?: string, isAdmin = false) {
  const map = await getDatabase().mapDocument.findUnique({
    where: { id: mapId },
    include: {
      creator: { select: { id: true, username: true } },
      invitations: {
        where: { userId: userId ?? "__anonymous__" },
        select: { role: true },
      },
      themePreferences: {
        where: { userId: userId ?? "__anonymous__" },
        select: { themeId: true },
      },
      waterAreas: { orderBy: { createdAt: "asc" } },
      forestAreas: { orderBy: { createdAt: "asc" } },
      reliefAreas: { orderBy: { createdAt: "asc" } },
      eraserStrokes: { orderBy: { createdAt: "asc" } },
      roadPresets: { orderBy: { createdAt: "asc" }, include: { preset: true } },
      roadSegments: { orderBy: { createdAt: "asc" } },
      savedRoadRoutes: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!map) {
    return null;
  }

  const isOwner = map.creatorId === userId;
  const invitation = map.invitations[0];
  const canRead = map.visibility === "PUBLIC" || isOwner || Boolean(invitation) || isAdmin;
  const canEdit = isOwner || invitation?.role === "EDITOR";
  const mapThemeId = map.themePreferences[0]?.themeId ?? map.defaultThemeId;

  return { map, canRead, canEdit, isOwner, mapThemeId };
}

export async function inviteUserToMap(input: {
  mapId: string;
  inviterId: string;
  email: string;
  role: MapRole;
}): Promise<InvitationResult> {
  const database = getDatabase();
  const map = await database.mapDocument.findUnique({
    where: { id: input.mapId },
    select: { creatorId: true },
  });

  if (!map || map.creatorId !== input.inviterId) {
    return "FORBIDDEN";
  }

  const invitedUser = await database.user.findUnique({
    where: { email: input.email.trim().toLowerCase() },
    select: { id: true },
  });

  if (!invitedUser) {
    return "NOT_FOUND";
  }

  if (invitedUser.id === input.inviterId) {
    return "OWNER";
  }

  await database.mapInvitation.upsert({
    where: {
      mapId_userId: { mapId: input.mapId, userId: invitedUser.id },
    },
    create: {
      mapId: input.mapId,
      userId: invitedUser.id,
      invitedById: input.inviterId,
      role: input.role,
    },
    update: { role: input.role, invitedById: input.inviterId },
  });

  return "INVITED";
}
