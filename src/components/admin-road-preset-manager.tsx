"use client";

import { type FormEvent, useState } from "react";

import { createAdminRoadPresetAction, deleteAdminRoadPresetAction, updateAdminRoadPresetAction } from "@/app/actions/admin";
import { RoadPresetPreview } from "@/components/road-preset-preview";
import { ROAD_CATEGORY_LABELS, ROAD_MEDIAN_LABELS, roadPresetWidthMeters, type RoadMedianType, type RoadPresetCategory, type RoadPresetData, type RoadPresetInput } from "@/lib/road-presets";

const NEW_PRESET: RoadPresetInput = {
  name: "",
  category: "URBAN",
  lanesForward: 1,
  lanesBackward: 1,
  divided: false,
  medianWidth: 3,
  medianType: "PLANTED",
  sidewalkLeft: true,
  sidewalkRight: true,
  cycleTrackLeft: false,
  cycleTrackRight: false,
  motorway: false,
  defaultSpeed: 50,
};

function PresetEditor({ initial, onCancel, onSaved }: { initial: RoadPresetData | null; onCancel: () => void; onSaved: (preset: RoadPresetData) => void }) {
  const [draft, setDraft] = useState<RoadPresetInput>(initial ?? NEW_PRESET);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preview = { id: initial?.id ?? "admin-preview", isCustom: false, ...draft };

  function changeCategory(category: RoadPresetCategory) {
    setDraft((current) => ({
      ...current,
      category,
      motorway: false,
      medianType: category === "URBAN" ? "PLANTED" : "NONE",
      sidewalkLeft: category === "URBAN",
      sidewalkRight: category === "URBAN",
      cycleTrackLeft: false,
      cycleTrackRight: false,
      defaultSpeed: category === "PEDESTRIAN" ? 20 : category === "URBAN" ? 50 : 80,
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const result = initial
      ? await updateAdminRoadPresetAction(initial.id, draft)
      : await createAdminRoadPresetAction(draft);
    setSaving(false);
    if (!result.preset) {
      setError(result.error);
      return;
    }
    onSaved(result.preset);
  }

  return <div aria-label={initial ? `Modifier ${initial.name}` : "Créer un preset par défaut"} className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-sm" role="dialog">
    <form className="grid max-h-[calc(100vh-2rem)] w-[min(56rem,100%)] gap-5 overflow-y-auto rounded-2xl border bg-surface p-5 shadow-2xl md:grid-cols-[1fr_15rem]" onSubmit={submit}>
      <div className="grid gap-4">
        <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Catalogue global</p><h3 className="mt-1 text-xl font-semibold">{initial ? "Modifier le preset" : "Nouveau preset par défaut"}</h3></div><button aria-label="Fermer l’éditeur" className="grid size-9 place-items-center rounded-lg border text-muted" onClick={onCancel} type="button">×</button></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-semibold">Nom<input className="h-10 rounded-lg border bg-canvas px-3 font-normal" maxLength={80} minLength={2} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} required value={draft.name} /></label>
          <label className="grid gap-1 text-xs font-semibold">Catégorie<select className="h-10 rounded-lg border bg-canvas px-3 font-normal" onChange={(event) => changeCategory(event.target.value as RoadPresetCategory)} value={draft.category}><option value="PEDESTRIAN">{ROAD_CATEGORY_LABELS.PEDESTRIAN}</option><option value="URBAN">{ROAD_CATEGORY_LABELS.URBAN}</option><option value="RURAL">{ROAD_CATEGORY_LABELS.RURAL}</option></select></label>
          <label className="grid gap-1 text-xs font-semibold">Voies sens A<input className="h-10 rounded-lg border bg-canvas px-3 font-normal" max="8" min="0" onChange={(event) => setDraft((current) => ({ ...current, lanesForward: Number(event.target.value) }))} type="number" value={draft.lanesForward} /></label>
          <label className="grid gap-1 text-xs font-semibold">Voies sens B<input className="h-10 rounded-lg border bg-canvas px-3 font-normal" max="8" min="0" onChange={(event) => setDraft((current) => ({ ...current, lanesBackward: Number(event.target.value) }))} type="number" value={draft.lanesBackward} /></label>
          <label className="grid gap-1 text-xs font-semibold">Vitesse par défaut<input className="h-10 rounded-lg border bg-canvas px-3 font-normal" max="300" min="1" onChange={(event) => setDraft((current) => ({ ...current, defaultSpeed: Number(event.target.value) }))} type="number" value={draft.defaultSpeed} /></label>
          <label className="flex items-center gap-2 rounded-lg border px-3 text-xs font-semibold"><input checked={draft.divided} disabled={draft.motorway} onChange={(event) => setDraft((current) => ({ ...current, divided: event.target.checked }))} type="checkbox" />Chaussées séparées</label>
        </div>
        {draft.divided ? <div className="grid gap-3 rounded-xl border p-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-semibold">Distance entre chaussées (m)<input className="h-10 rounded-lg border bg-canvas px-3 font-normal" max="100" min="0" onChange={(event) => setDraft((current) => ({ ...current, medianWidth: Number(event.target.value) }))} step="0.5" type="number" value={draft.medianWidth} /></label>
          <label className="grid gap-1 text-xs font-semibold">Séparation<select className="h-10 rounded-lg border bg-canvas px-3 font-normal disabled:opacity-60" disabled={draft.motorway} onChange={(event) => setDraft((current) => ({ ...current, medianType: event.target.value as RoadMedianType }))} value={draft.medianType}>{Object.entries(ROAD_MEDIAN_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </div> : null}
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold sm:col-span-2"><input checked={draft.motorway} onChange={(event) => setDraft((current) => event.target.checked ? { ...current, category: "RURAL", divided: true, medianType: "NONE", sidewalkLeft: false, sidewalkRight: false, cycleTrackLeft: false, cycleTrackRight: false, motorway: true, defaultSpeed: 130 } : { ...current, motorway: false })} type="checkbox" />Configuration autoroutière</label>
          <label className="flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold"><input checked={draft.sidewalkLeft} disabled={draft.motorway} onChange={(event) => setDraft((current) => ({ ...current, sidewalkLeft: event.target.checked }))} type="checkbox" />Trottoir à gauche</label>
          <label className="flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold"><input checked={draft.sidewalkRight} disabled={draft.motorway} onChange={(event) => setDraft((current) => ({ ...current, sidewalkRight: event.target.checked }))} type="checkbox" />Trottoir à droite</label>
          <label className="flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold"><input checked={draft.cycleTrackLeft} disabled={draft.motorway} onChange={(event) => setDraft((current) => ({ ...current, cycleTrackLeft: event.target.checked }))} type="checkbox" />Piste cyclable à gauche</label>
          <label className="flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold"><input checked={draft.cycleTrackRight} disabled={draft.motorway} onChange={(event) => setDraft((current) => ({ ...current, cycleTrackRight: event.target.checked }))} type="checkbox" />Piste cyclable à droite</label>
        </div>
        {error ? <p className="text-sm text-red-500" role="alert">{error}</p> : null}
        <div className="flex justify-end gap-2"><button className="rounded-lg border px-4 py-2 text-sm font-semibold" onClick={onCancel} type="button">Annuler</button><button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" disabled={saving} type="submit">{saving ? "Enregistrement…" : initial ? "Enregistrer" : "Créer le preset"}</button></div>
      </div>
      <aside className="grid content-start justify-items-center gap-3 rounded-xl border bg-canvas/60 p-4"><span className="text-xs font-semibold text-muted">Aperçu</span><RoadPresetPreview className="h-64 w-48" preset={preview} /><strong className="rounded-full border bg-surface px-3 py-1.5 text-sm text-accent">{roadPresetWidthMeters(preview).toLocaleString("fr-FR")} m</strong></aside>
    </form>
  </div>;
}

export function AdminRoadPresetManager({ initialPresets }: { initialPresets: RoadPresetData[] }) {
  const [presets, setPresets] = useState(initialPresets);
  const [editor, setEditor] = useState<{ key: string; preset: RoadPresetData | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function remove(preset: RoadPresetData) {
    if (!window.confirm(`Supprimer le preset par défaut « ${preset.name} » ?`)) return;
    setError(null);
    const result = await deleteAdminRoadPresetAction(preset.id);
    if (result.error) {
      setError(result.error);
      return;
    }
    setPresets((current) => current.filter((candidate) => candidate.id !== preset.id));
  }

  function saved(preset: RoadPresetData) {
    setPresets((current) => current.some((candidate) => candidate.id === preset.id)
      ? current.map((candidate) => candidate.id === preset.id ? preset : candidate)
      : [...current, preset]);
    setEditor(null);
  }

  return <section>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Voiries</p><h1 className="mt-2 font-display text-3xl tracking-[-0.04em]">Presets routiers par défaut</h1><p className="mt-2 max-w-3xl text-sm text-muted">Ce catalogue est proposé sur toutes les cartes. Les axes déjà dessinés conservent leur configuration lorsqu’un preset est modifié ou supprimé.</p></div><div className="flex items-center gap-3"><span className="rounded-full border px-3 py-1 text-xs text-muted">{presets.length}</span><button className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white" onClick={() => setEditor({ key: "new", preset: null })} type="button">Ajouter un preset</button></div></div>
    {error ? <p className="mt-4 text-sm text-red-500" role="alert">{error}</p> : null}
    <div className="mt-5 grid gap-6">
      {(["PEDESTRIAN", "URBAN", "RURAL"] as const).map((category) => {
        const categoryPresets = presets.filter((preset) => preset.category === category);
        return <section className="grid gap-3" key={category}><div className="flex items-center gap-2"><h2 className="text-sm font-semibold">{ROAD_CATEGORY_LABELS[category]}</h2><span className="rounded-full border px-2 py-0.5 text-[0.65rem] text-muted">{categoryPresets.length}</span></div><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{categoryPresets.map((preset) => <article className="flex items-center gap-4 rounded-2xl border bg-canvas/45 p-4" key={preset.id}><RoadPresetPreview className="h-24 w-16 shrink-0" preset={preset} /><div className="min-w-0 flex-1"><h3 className="truncate font-semibold">{preset.name}</h3><p className="mt-1 text-xs text-muted">{preset.lanesForward} voie{preset.lanesForward === 1 ? "" : "s"} A · {preset.lanesBackward} voie{preset.lanesBackward === 1 ? "" : "s"} B · {preset.defaultSpeed} km/h</p><p className="mt-1 text-xs text-muted">{roadPresetWidthMeters(preset).toLocaleString("fr-FR")} m de large</p><div className="mt-3 flex gap-2"><button className="rounded-lg border px-3 py-1.5 text-xs font-semibold" onClick={() => setEditor({ key: preset.id, preset })} type="button">Modifier</button><button className="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-500" onClick={() => remove(preset)} type="button">Supprimer</button></div></div></article>)}</div></section>;
      })}
    </div>
    {editor ? <PresetEditor initial={editor.preset} key={editor.key} onCancel={() => setEditor(null)} onSaved={saved} /> : null}
  </section>;
}
