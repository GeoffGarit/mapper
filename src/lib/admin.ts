import { getDatabase } from "@/lib/database";

export async function listAdminUsers() {
  return getDatabase().user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      username: true,
      admin: true,
      createdAt: true,
      _count: { select: { createdMaps: true, sessions: true } },
    },
  });
}

export async function listAdminMaps() {
  return getDatabase().mapDocument.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      creator: { select: { username: true, email: true } },
      _count: { select: { invitations: true } },
    },
  });
}
