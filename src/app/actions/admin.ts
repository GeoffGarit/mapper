"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth";
import { getDatabase } from "@/lib/database";
import { asDefaultRoadPreset } from "@/lib/default-road-presets";
import { findBuiltInMapTheme } from "@mapper/map-renderer";
import { mapThemeManifestSchema, type MapThemeManifest } from "@mapper/map-theme-sdk";
import { ROAD_MEDIAN_TYPES, ROAD_PRESET_CATEGORIES, type RoadPresetData, type RoadPresetInput } from "@/lib/road-presets";

export type AdminActionState = { error: string | null; success: string | null };
export type AdminRoadPresetResult = { error: string | null; preset: RoadPresetData | null };
export type AdminMapThemeResult = { error: string | null; theme: MapThemeManifest | null };

const userSchema = z.object({
  email: z.string().trim().email().max(254),
  username: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9_-]+$/),
});
const visibilitySchema = z.enum(["PRIVATE", "PUBLIC"]);
const roadPresetSchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.enum(ROAD_PRESET_CATEGORIES),
  lanesForward: z.number().int().min(0).max(8),
  lanesBackward: z.number().int().min(0).max(8),
  divided: z.boolean(),
  medianWidth: z.number().min(0).max(100),
  medianType: z.enum(ROAD_MEDIAN_TYPES),
  sidewalkLeft: z.boolean(),
  sidewalkRight: z.boolean(),
  cycleTrackLeft: z.boolean(),
  cycleTrackRight: z.boolean(),
  motorway: z.boolean(),
  defaultSpeed: z.number().int().min(1).max(300),
})
  .refine((value) => value.lanesForward + value.lanesBackward > 0)
  .refine((value) => !value.motorway || [
    value.category === "RURAL",
    value.divided,
    value.medianType === "NONE",
    !value.sidewalkLeft,
    !value.sidewalkRight,
    !value.cycleTrackLeft,
    !value.cycleTrackRight,
  ].every(Boolean));

function revalidateRoadPresetPaths() {
  revalidatePath("/admin");
  revalidatePath("/admin/road-presets");
  revalidatePath("/maps/[mapId]", "page");
}

function revalidateMapThemePaths() {
  revalidatePath("/admin");
  revalidatePath("/admin/map-themes");
  revalidatePath("/maps/[mapId]", "page");
}

export async function importAdminMapThemeAction(rawManifest: string): Promise<AdminMapThemeResult> {
  await requireAdmin();
  let input: unknown;
  try {
    input = JSON.parse(rawManifest);
  } catch {
    return { error: "Le fichier n’est pas un JSON valide.", theme: null };
  }
  const result = mapThemeManifestSchema.safeParse(input);
  if (!result.success) {
    return { error: "Le manifeste ne respecte pas le SDK de thèmes v1.", theme: null };
  }
  if (findBuiltInMapTheme(result.data.id)) {
    return { error: "Cet identifiant est réservé à un thème intégré.", theme: null };
  }
  try {
    await getDatabase().mapThemeDefinition.create({
      data: {
        id: result.data.id,
        name: result.data.name,
        description: result.data.description,
        mode: result.data.mode,
        manifest: result.data,
        builtIn: false,
      },
    });
  } catch {
    return { error: "Un thème utilise déjà cet identifiant.", theme: null };
  }
  revalidateMapThemePaths();
  return { error: null, theme: result.data };
}

export async function deleteAdminMapThemeAction(id: string): Promise<{ error: string | null }> {
  await requireAdmin();
  const theme = await getDatabase().mapThemeDefinition.findUnique({
    where: { id },
    select: {
      builtIn: true,
      _count: { select: { defaultMaps: true, preferences: true } },
    },
  });
  if (!theme || theme.builtIn) {
    return { error: "Ce thème ne peut pas être supprimé." };
  }
  if (theme._count.defaultMaps > 0 || theme._count.preferences > 0) {
    return { error: "Ce thème est encore utilisé par une carte." };
  }
  await getDatabase().mapThemeDefinition.delete({ where: { id } });
  revalidateMapThemePaths();
  return { error: null };
}

export async function createAdminRoadPresetAction(input: RoadPresetInput): Promise<AdminRoadPresetResult> {
  await requireAdmin();
  const data = roadPresetSchema.safeParse(input);
  if (!data.success) return { error: "Vérifiez les paramètres du preset.", preset: null };
  const database = getDatabase();
  const duplicate = await database.defaultRoadPreset.findFirst({ where: { preset: { category: data.data.category, name: data.data.name } } });
  if (duplicate) return { error: "Un preset de cette catégorie utilise déjà ce nom.", preset: null };
  try {
    const created = await database.roadPreset.create({ data: { ...data.data, defaultSelection: { create: {} } } });
    revalidateRoadPresetPaths();
    return { error: null, preset: asDefaultRoadPreset(created) };
  } catch {
    return { error: "Un preset de cette catégorie utilise déjà ce nom.", preset: null };
  }
}

export async function updateAdminRoadPresetAction(id: string, input: RoadPresetInput): Promise<AdminRoadPresetResult> {
  await requireAdmin();
  const data = roadPresetSchema.safeParse(input);
  if (!id || !data.success) return { error: "Vérifiez les paramètres du preset.", preset: null };
  const database = getDatabase();
  const [selection, duplicate] = await Promise.all([
    database.defaultRoadPreset.findUnique({ where: { presetId: id } }),
    database.defaultRoadPreset.findFirst({ where: { presetId: { not: id }, preset: { category: data.data.category, name: data.data.name } } }),
  ]);
  if (!selection || duplicate) return { error: "Preset introuvable ou nom déjà utilisé dans cette catégorie.", preset: null };
  try {
    const updated = await database.roadPreset.update({ where: { id }, data: data.data });
    revalidateRoadPresetPaths();
    return { error: null, preset: asDefaultRoadPreset(updated) };
  } catch {
    return { error: "Preset introuvable ou nom déjà utilisé dans cette catégorie.", preset: null };
  }
}

export async function deleteAdminRoadPresetAction(id: string): Promise<{ error: string | null }> {
  await requireAdmin();
  const database = getDatabase();
  if (!id) return { error: "Preset introuvable." };
  if (await database.defaultRoadPreset.count() <= 1) return { error: "Le catalogue doit conserver au moins un preset." };
  const result = await database.defaultRoadPreset.deleteMany({ where: { presetId: id } });
  if (result.count !== 1) return { error: "Preset introuvable." };
  await database.roadPreset.deleteMany({ where: { id, defaultSelection: null, mapSelections: { none: {} } } });
  revalidateRoadPresetPaths();
  return { error: null };
}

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
  revalidatePath("/admin/users");
  if (userId === admin.id) revalidatePath("/workspace");
  return { error: null, success: "Compte mis à jour." };
}

export async function deleteAdminUserAction(userId: string): Promise<void> {
  const admin = await requireAdmin();
  if (userId === admin.id) return;
  await getDatabase().user.deleteMany({ where: { id: userId } });
  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/library");
}

export async function updateAdminMapVisibilityAction(mapId: string, _state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  await requireAdmin();
  const visibility = visibilitySchema.safeParse(formData.get("visibility"));
  if (!visibility.success) return { error: "Statut de publication invalide.", success: null };
  const result = await getDatabase().mapDocument.updateMany({ where: { id: mapId }, data: { visibility: visibility.data } });
  if (result.count !== 1) return { error: "Carte introuvable.", success: null };
  revalidatePath("/admin");
  revalidatePath("/admin/maps");
  revalidatePath("/library");
  revalidatePath(`/maps/${mapId}`);
  return { error: null, success: "Statut mis à jour." };
}

export async function deleteAdminMapAction(mapId: string): Promise<void> {
  await requireAdmin();
  await getDatabase().mapDocument.deleteMany({ where: { id: mapId } });
  revalidatePath("/admin");
  revalidatePath("/admin/maps");
  revalidatePath("/library");
}
