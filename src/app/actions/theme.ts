"use server";

import { getDatabase } from "@/lib/database";
import { getCurrentUser } from "@/lib/auth";
import { isThemePreference, type ThemePreference } from "@/lib/theme";

export async function updateThemeAction(
  theme: ThemePreference,
): Promise<{ ok: boolean }> {
  if (!isThemePreference(theme)) {
    return { ok: false };
  }

  const user = await getCurrentUser();
  if (!user) {
    return { ok: false };
  }

  await getDatabase().user.update({
    where: { id: user.id },
    data: { theme },
  });

  return { ok: true };
}
