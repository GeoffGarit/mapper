import { AdminRoadPresetManager } from "@/components/admin-road-preset-manager";
import { listDefaultRoadPresets } from "@/lib/default-road-presets";

export default async function AdminRoadPresetsPage() {
  const roadPresets = await listDefaultRoadPresets();
  return <AdminRoadPresetManager initialPresets={roadPresets} />;
}
