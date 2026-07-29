"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth";
import { getDatabase } from "@/lib/database";

export type AdminActionState = { error: string | null; success: string | null };

const userSchema = z.object({
  email: z.string().trim().email().max(254),
  username: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9_-]+$/),
});
const visibilitySchema = z.enum(["PRIVATE", "PUBLIC"]);

export async function updateAdminUserAction(userId: string, _state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const data = userSchema.safeParse({ email: formData.get("email"), username: formData.get("username") });
  if (!data.success) return { error: "Vérifiez le username et l’e-mail.", success: null };
  try {
    await getDatabase().user.update({
      where: { id: userId },
      data: { email: data.data.email.toLowerCase(), username: data.data.username.toLowerCase() },
    });
  } catch {
    return { error: "Compte introuvable ou identifiants déjà utilisés.", success: null };
  }
  revalidatePath("/admin");
  if (userId === admin.id) revalidatePath("/workspace");
  return { error: null, success: "Compte mis à jour." };
}

export async function deleteAdminUserAction(userId: string): Promise<void> {
  const admin = await requireAdmin();
  if (userId === admin.id) return;
  await getDatabase().user.deleteMany({ where: { id: userId } });
  revalidatePath("/admin");
  revalidatePath("/library");
}

export async function updateAdminMapVisibilityAction(mapId: string, _state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  await requireAdmin();
  const visibility = visibilitySchema.safeParse(formData.get("visibility"));
  if (!visibility.success) return { error: "Statut de publication invalide.", success: null };
  const result = await getDatabase().mapDocument.updateMany({ where: { id: mapId }, data: { visibility: visibility.data } });
  if (result.count !== 1) return { error: "Carte introuvable.", success: null };
  revalidatePath("/admin");
  revalidatePath("/library");
  revalidatePath(`/maps/${mapId}`);
  return { error: null, success: "Statut mis à jour." };
}

export async function deleteAdminMapAction(mapId: string): Promise<void> {
  await requireAdmin();
  await getDatabase().mapDocument.deleteMany({ where: { id: mapId } });
  revalidatePath("/admin");
  revalidatePath("/library");
}
