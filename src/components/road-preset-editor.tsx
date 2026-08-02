"use client";

import { type FormEvent, useState } from "react";

import { createRoadPresetAction } from "@/app/actions/maps";
import { RoadPresetPreview } from "@/components/road-preset-preview";
import { ROAD_CATEGORY_LABELS, ROAD_MEDIAN_LABELS, roadPresetWidthMeters, type RoadMedianType, type RoadPresetCategory, type RoadPresetData } from "@/lib/road-presets";

type Draft = Omit<RoadPresetData, "id" | "isCustom">;

const INITIAL_DRAFT: Draft = {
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

export function RoadPresetEditor({ mapId, onClose, onCreated }: { mapId: string; onClose: () => void; onCreated: (preset: RoadPresetData) => void }) {
  const [draft, setDraft] = useState(INITIAL_DRAFT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preview: RoadPresetData = { id: "custom-preview", isCustom: true, ...draft };

  function changeCategory(category: RoadPresetCategory) {
    setDraft((current) => ({
      ...current,
      category,
      motorway: category === "RURAL" ? current.motorway : false,
      medianType: category === "URBAN" ? "PLANTED" : "NONE",
      sidewalkLeft: category === "URBAN",
      sidewalkRight: category === "URBAN",
      defaultSpeed: category === "PEDESTRIAN" ? 20 : category === "URBAN" ? 50 : 80,
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const created = await createRoadPresetAction(mapId, draft);
    setSaving(false);
    if (!created) {
      setError("Ce preset n’a pas pu être enregistré. Vérifiez son nom et ses paramètres.");
      return;
    }
    onCreated({ ...created, isCustom: true });
    onClose();
  }

  return <div aria-label="Éditeur de preset routier" className="absolute inset-0 z-40 grid place-items-center bg-black/45 p-4 backdrop-blur-sm" onPointerDown={(event) => event.stopPropagation()} onWheel={(event) => event.stopPropagation()} role="dialog">
    <form aria-label="Créer un preset routier" className="grid max-h-[calc(100vh-2rem)] w-[min(54rem,100%)] gap-4 overflow-y-auto rounded-2xl border bg-surface p-5 shadow-2xl md:grid-cols-[1fr_15rem]" onSubmit={submit}>
      <div className="grid gap-4">
        <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold">Nouveau preset routier</h2><p className="text-xs text-muted">Ce preset sera enregistré avec la carte.</p></div><button aria-label="Fermer l’éditeur" className="grid size-9 place-items-center rounded-lg border text-muted" onClick={onClose} type="button">×</button></div>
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
          <label className="flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold sm:col-span-2"><input checked={draft.motorway} onChange={(event) => setDraft((current) => event.target.checked ? { ...current, category: "RURAL", divided: true, medianType: "NONE", sidewalkLeft: false, sidewalkRight: false, cycleTrackLeft: false, cycleTrackRight: false, motorway: true, defaultSpeed: 130 } : { ...current, motorway: false })} type="checkbox" />Configuration autoroutière <span className="font-normal text-muted">— glissières et bandes d’arrêt d’urgence</span></label>
          {draft.motorway ? <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs font-medium text-amber-300 sm:col-span-2">Trottoirs et pistes cyclables indisponibles en configuration autoroutière.</p> : null}
          <label className={`flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold transition ${draft.motorway ? "cursor-not-allowed bg-black/15 text-muted opacity-35 grayscale" : "hover:border-accent/50"}`}><input checked={draft.sidewalkLeft} disabled={draft.motorway} onChange={(event) => setDraft((current) => ({ ...current, sidewalkLeft: event.target.checked }))} type="checkbox" />Trottoir à gauche</label>
          <label className={`flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold transition ${draft.motorway ? "cursor-not-allowed bg-black/15 text-muted opacity-35 grayscale" : "hover:border-accent/50"}`}><input checked={draft.sidewalkRight} disabled={draft.motorway} onChange={(event) => setDraft((current) => ({ ...current, sidewalkRight: event.target.checked }))} type="checkbox" />Trottoir à droite</label>
          <label className={`flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold transition ${draft.motorway ? "cursor-not-allowed bg-black/15 text-muted opacity-35 grayscale" : "hover:border-accent/50"}`}><input checked={draft.cycleTrackLeft} disabled={draft.motorway} onChange={(event) => setDraft((current) => ({ ...current, cycleTrackLeft: event.target.checked }))} type="checkbox" />Piste cyclable à gauche</label>
          <label className={`flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold transition ${draft.motorway ? "cursor-not-allowed bg-black/15 text-muted opacity-35 grayscale" : "hover:border-accent/50"}`}><input checked={draft.cycleTrackRight} disabled={draft.motorway} onChange={(event) => setDraft((current) => ({ ...current, cycleTrackRight: event.target.checked }))} type="checkbox" />Piste cyclable à droite</label>
        </div>
        {error ? <p className="text-sm text-red-500" role="alert">{error}</p> : null}
        <div className="flex justify-end gap-2"><button className="rounded-lg border px-4 py-2 text-sm font-semibold" onClick={onClose} type="button">Annuler</button><button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" disabled={saving} type="submit">{saving ? "Enregistrement…" : "Enregistrer le preset"}</button></div>
      </div>
      <aside className="grid content-start justify-items-center gap-3 rounded-xl border bg-canvas/60 p-4" data-theme-preview="current-map"><span className="text-xs font-semibold text-muted">Aperçu dans le thème courant</span><RoadPresetPreview className="h-64 w-48" preset={preview} /><strong className="rounded-full border bg-surface px-3 py-1.5 text-sm text-accent">Largeur totale : {roadPresetWidthMeters(preview).toLocaleString("fr-FR")} m</strong><div className="grid w-full gap-1 text-xs text-muted"><span><i className="mr-2 inline-block size-3 rounded-sm" style={{ background: "var(--map-road-cycle, #10ac84)" }} />Piste cyclable</span><span><i className="mr-2 inline-block size-3 rounded-sm border" style={{ background: "var(--map-road-sidewalk, #EDE8D0)" }} />Piéton / trottoir</span></div></aside>
    </form>
  </div>;
}
