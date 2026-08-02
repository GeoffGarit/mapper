import { AdminMapThemeManager } from "@/components/admin-map-theme-manager";
import { listMapThemes } from "@/lib/map-themes";

export default async function AdminMapThemesPage() {
  const themes = await listMapThemes();
  return <AdminMapThemeManager initialThemes={themes} />;
}
