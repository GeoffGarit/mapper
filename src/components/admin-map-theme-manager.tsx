"use client";

import { type ChangeEvent, useState } from "react";

import {
  deleteAdminMapThemeAction,
  importAdminMapThemeAction,
} from "@/app/actions/admin";
import { MapThemePreview } from "@/components/map-theme-preview";
import type { ManagedMapTheme } from "@/lib/map-themes";

export function AdminMapThemeManager({
  initialThemes,
}: {
  initialThemes: ManagedMapTheme[];
}) {
  const [themes, setThemes] = useState(initialThemes);
  const [manifest, setManifest] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      setManifest(await file.text());
      setError(null);
    }
  }

  async function importTheme() {
    setSaving(true);
    setError(null);
    const result = await importAdminMapThemeAction(manifest);
    setSaving(false);
    if (!result.theme) {
      setError(result.error);
      return;
    }
    setThemes((current) => [...current, { ...result.theme!, builtIn: false }]);
    setManifest("");
  }

  async function removeTheme(theme: ManagedMapTheme) {
    if (!window.confirm(`Supprimer le thème « ${theme.name} » ?`)) {
      return;
    }
    const result = await deleteAdminMapThemeAction(theme.id);
    if (result.error) {
      setError(result.error);
      return;
    }
    setThemes((current) => current.filter((item) => item.id !== theme.id));
  }

  return (
    <section className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Cartographie</p><h1 className="mt-2 font-display text-3xl tracking-[-0.04em]">Thèmes de carte</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Émulez la topographie et les infrastructures sur le socle Mapper clair ou sombre, puis importez des thèmes compatibles avec le SDK.</p></div>
        <div className="flex flex-wrap gap-2"><a className="rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-white" href="/sdk/editor">Éditeur graphique</a><a className="rounded-xl border px-3 py-2 text-xs font-semibold text-muted hover:text-accent" href="/sdk">SDK</a><a className="rounded-xl border px-3 py-2 text-xs font-semibold text-muted hover:text-accent" href="/map-theme.schema.json">Schéma JSON</a></div>
      </div>

      <div className="grid gap-4 rounded-2xl border bg-canvas/40 p-4 lg:grid-cols-[1fr_auto]">
        <div className="grid gap-3">
          <label className="grid gap-1 text-xs font-semibold">Manifeste JSON<textarea className="min-h-40 rounded-xl border bg-surface p-3 font-mono text-xs font-normal" onChange={(event) => setManifest(event.target.value)} placeholder='{"schemaVersion":1,…}' value={manifest} /></label>
          <label className="flex items-center gap-3 text-xs font-semibold">Ou choisir un fichier<input accept=".json,application/json" aria-label="Fichier de thème" className="text-xs font-normal" onChange={readFile} type="file" /></label>
          {error ? <p className="text-sm text-red-500" role="alert">{error}</p> : null}
        </div>
        <button className="self-end rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white disabled:opacity-50" disabled={saving || !manifest.trim()} onClick={importTheme} type="button">{saving ? "Import…" : "Importer le thème"}</button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {themes.map((theme) => (
          <article className="grid overflow-hidden rounded-2xl border bg-canvas/40" key={theme.id}>
            <MapThemePreview className="h-40 rounded-none border-0 border-b" theme={theme} />
            <div className="grid gap-2 p-4">
              <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{theme.name}</h2><p className="font-mono text-[0.65rem] text-muted">{theme.id}</p></div><span className="rounded-full border px-2 py-1 text-[0.6rem] font-semibold uppercase tracking-wider text-muted">{theme.mode === "DARK" ? "Sombre" : "Clair"}</span></div>
              <p className="text-xs leading-5 text-muted">{theme.description}</p>
              <div className="mt-1 flex items-center justify-between"><span className="text-[0.65rem] font-semibold text-muted">{theme.builtIn ? "Intégré · lecture seule" : `Tiers · ${theme.author ?? "auteur inconnu"}`}</span>{!theme.builtIn ? <button className="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-500" onClick={() => removeTheme(theme)} type="button">Supprimer</button> : null}</div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
