import Link from "next/link";

import { MapThemeManifestEditor } from "@/components/map-theme-manifest-editor";
import { BUILT_IN_MAP_THEMES } from "@mapper/map-renderer";

export default function SdkEditorPage() {
  return (
    <section className="py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Atelier SDK</p>
          <h1 className="mt-3 font-display text-4xl tracking-[-0.05em] sm:text-5xl">Éditeur de thème</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Composez un manifeste v1 avec aperçu en direct. Tout reste local dans votre navigateur jusqu’à l’import du JSON dans Mapper.</p>
        </div>
        <Link className="rounded-xl border bg-surface/80 px-4 py-2.5 text-xs font-semibold hover:border-accent hover:text-accent" href="/admin/map-themes">Importer dans l’administration</Link>
      </div>
      <MapThemeManifestEditor initialManifest={BUILT_IN_MAP_THEMES[0]} templates={BUILT_IN_MAP_THEMES} />
    </section>
  );
}
