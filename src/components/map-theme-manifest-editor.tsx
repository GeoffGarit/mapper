"use client";

import { type ChangeEvent, useMemo, useState } from "react";

import { MapThemePreview } from "@/components/map-theme-preview";
import {
  mapThemeManifestSchema,
  parseMapThemeManifest,
  type MapThemeManifest,
} from "@mapper/map-theme-sdk";

type CanvasColorKey = keyof MapThemeManifest["canvas"];
type TopographyColorKey = keyof NonNullable<MapThemeManifest["topography"]>;
type RoadColorKey =
  | "surface"
  | "motorwaySurface"
  | "motorwayLaneMarking"
  | "motorwayCenterLine"
  | "motorwayDirectionArrow"
  | "motorwayOutline"
  | "pavingJoint"
  | "pedestrianSurface"
  | "sidewalk"
  | "cycleTrack"
  | "laneMarking"
  | "centerLine"
  | "directionArrow"
  | "outline"
  | "medianGrass"
  | "medianPlanted"
  | "medianPaved"
  | "barrierOuter"
  | "barrierInner"
  | "barrierStripe";
type RoadEffectKey =
  | "surfaceEffect"
  | "urbanSurfaceEffect"
  | "ruralSurfaceEffect"
  | "pedestrianSurfaceEffect"
  | "sidewalkSurfaceEffect"
  | "cycleTrackSurfaceEffect";
type RoadVisibilityKey =
  | "showLaneMarkings"
  | "showCenterLine"
  | "showMedians"
  | "showBarriers"
  | "showCrosswalks"
  | "showDividedDirectionArrows";

const canvasColors: ReadonlyArray<{ key: CanvasColorKey; label: string }> = [
  { key: "canvas", label: "Fond de carte" },
  { key: "surface", label: "Panneaux" },
  { key: "ink", label: "Texte" },
  { key: "muted", label: "Texte secondaire" },
  { key: "line", label: "Contours" },
  { key: "accent", label: "Accent" },
  { key: "accentStrong", label: "Accent fort" },
  { key: "grid", label: "Grille" },
];

const topographyColors: ReadonlyArray<{ key: TopographyColorKey; label: string }> = [
  { key: "forest", label: "Forêt" },
  { key: "forestOutline", label: "Contour de forêt" },
  { key: "water", label: "Eau" },
  { key: "waterOutline", label: "Contour de l’eau" },
  { key: "relief", label: "Relief" },
  { key: "reliefOutline", label: "Contour du relief" },
];

const roadColors: ReadonlyArray<{ key: RoadColorKey; label: string }> = [
  { key: "surface", label: "Chaussée" },
  { key: "motorwaySurface", label: "Chaussée autoroutière" },
  { key: "pedestrianSurface", label: "Voie piétonne" },
  { key: "sidewalk", label: "Trottoir" },
  { key: "cycleTrack", label: "Piste cyclable" },
  { key: "laneMarking", label: "Marquage de voie" },
  { key: "centerLine", label: "Ligne centrale" },
  { key: "directionArrow", label: "Flèche directionnelle" },
  { key: "motorwayLaneMarking", label: "Marquage autoroutier" },
  { key: "motorwayCenterLine", label: "Ligne centrale autoroutière" },
  { key: "motorwayDirectionArrow", label: "Flèche autoroutière" },
  { key: "outline", label: "Contour routier" },
  { key: "motorwayOutline", label: "Contour autoroutier" },
  { key: "pavingJoint", label: "Joints et gravillons" },
  { key: "medianGrass", label: "Terre-plein engazonné" },
  { key: "medianPlanted", label: "Terre-plein planté" },
  { key: "medianPaved", label: "Terre-plein pavé" },
  { key: "barrierOuter", label: "Glissière extérieure" },
  { key: "barrierInner", label: "Glissière intérieure" },
  { key: "barrierStripe", label: "Rayure de glissière" },
];

const roadEffects: ReadonlyArray<{ key: RoadEffectKey; label: string }> = [
  { key: "surfaceEffect", label: "Effet par défaut" },
  { key: "urbanSurfaceEffect", label: "Routes urbaines" },
  { key: "ruralSurfaceEffect", label: "Routes rurales" },
  { key: "pedestrianSurfaceEffect", label: "Voies piétonnes" },
  { key: "sidewalkSurfaceEffect", label: "Trottoirs" },
  { key: "cycleTrackSurfaceEffect", label: "Pistes cyclables" },
];

const roadVisibility: ReadonlyArray<{ key: RoadVisibilityKey; label: string }> = [
  { key: "showLaneMarkings", label: "Marquages de voie" },
  { key: "showCenterLine", label: "Lignes centrales" },
  { key: "showMedians", label: "Terre-pleins" },
  { key: "showBarriers", label: "Glissières" },
  { key: "showCrosswalks", label: "Passages piétons" },
  { key: "showDividedDirectionArrows", label: "Flèches des voies séparées" },
];

const effectOptions = ["NONE", "ASPHALT", "PAVED", "GRAVEL"] as const;

const defaultTopography: NonNullable<MapThemeManifest["topography"]> = {
  forest: "#166534",
  forestOutline: "#052e16",
  water: "#7dd3fc",
  waterOutline: "#0284c7",
  relief: "#a16207",
  reliefOutline: "#78350f",
};

function cloneManifest(manifest: MapThemeManifest): MapThemeManifest {
  return {
    ...manifest,
    canvas: { ...manifest.canvas },
    topography: manifest.topography ? { ...manifest.topography } : undefined,
    roads: { ...manifest.roads },
  };
}

function pickerColor(value: string): string {
  return /^#[0-9a-f]{6}/i.test(value) ? value.slice(0, 7) : "#000000";
}

function roadColor(manifest: MapThemeManifest, key: RoadColorKey): string {
  const value = manifest.roads[key];
  if (typeof value === "string") {
    return value;
  }
  if (key === "motorwaySurface") return manifest.roads.surface;
  if (key === "motorwayLaneMarking") return manifest.roads.laneMarking;
  if (key === "motorwayCenterLine") return manifest.roads.centerLine;
  if (key === "motorwayDirectionArrow") return manifest.roads.directionArrow;
  return manifest.roads.outline;
}

function ColorField({
  group,
  label,
  value,
  onChange,
}: {
  group: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const accessibleLabel = `${group} · ${label}`;
  return (
    <div className="grid grid-cols-[2.75rem_1fr] gap-2 rounded-xl border bg-canvas/50 p-2">
      <input
        aria-label={`Sélecteur ${accessibleLabel}`}
        className="h-10 w-11 cursor-pointer rounded-lg border bg-transparent p-1"
        onChange={(event) => onChange(event.target.value)}
        type="color"
        value={pickerColor(value)}
      />
      <label className="grid gap-0.5 text-[0.65rem] font-semibold text-muted">
        {label}
        <input
          aria-label={accessibleLabel}
          className="min-w-0 bg-transparent font-mono text-xs font-normal text-ink outline-none"
          onChange={(event) => onChange(event.target.value)}
          spellCheck={false}
          value={value}
        />
      </label>
    </div>
  );
}

export function MapThemeManifestEditor({
  initialManifest,
  templates,
}: {
  initialManifest: MapThemeManifest;
  templates: MapThemeManifest[];
}) {
  const [draft, setDraft] = useState(() => cloneManifest(initialManifest));
  const [templateId, setTemplateId] = useState(initialManifest.id);
  const [feedback, setFeedback] = useState<string | null>(null);
  const validation = useMemo(() => mapThemeManifestSchema.safeParse(draft), [draft]);
  const manifestJson = useMemo(() => JSON.stringify(draft, null, 2), [draft]);
  const downloadHref = useMemo(
    () => `data:application/json;charset=utf-8,${encodeURIComponent(manifestJson)}`,
    [manifestJson],
  );
  const topographyFallback = templates[0]?.topography ?? initialManifest.topography ?? defaultTopography;

  function selectTemplate(id: string) {
    const template = templates.find((item) => item.id === id);
    if (!template) return;
    setTemplateId(id);
    setDraft(cloneManifest(template));
    setFeedback(`Modèle « ${template.name} » chargé.`);
  }

  function updateCanvas(key: CanvasColorKey, value: string) {
    setDraft((current) => ({ ...current, canvas: { ...current.canvas, [key]: value } }));
  }

  function updateTopography(key: TopographyColorKey, value: string) {
    setDraft((current) => ({
      ...current,
      topography: {
        ...topographyFallback,
        ...current.topography,
        [key]: value,
      },
    }));
  }

  function updateRoadColor(key: RoadColorKey, value: string) {
    setDraft((current) => ({ ...current, roads: { ...current.roads, [key]: value } }));
  }

  function updateRoadEffect(key: RoadEffectKey, value: (typeof effectOptions)[number]) {
    setDraft((current) => ({ ...current, roads: { ...current.roads, [key]: value } }));
  }

  function updateRoadVisibility(key: RoadVisibilityKey, value: boolean) {
    setDraft((current) => ({ ...current, roads: { ...current.roads, [key]: value } }));
  }

  async function importManifest(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const imported = parseMapThemeManifest(JSON.parse(await file.text()));
      setDraft(cloneManifest(imported));
      setTemplateId(templates.some((item) => item.id === imported.id) ? imported.id : "custom");
      setFeedback(`Manifeste « ${imported.name} » importé dans l’éditeur.`);
    } catch {
      setFeedback("Le fichier ne contient pas un manifeste SDK v1 valide.");
    }
    event.target.value = "";
  }

  async function copyManifest() {
    try {
      await navigator.clipboard.writeText(manifestJson);
      setFeedback("Manifeste copié dans le presse-papiers.");
    } catch {
      setFeedback("Copie impossible : sélectionnez le JSON ci-dessous.");
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.08fr)_minmax(22rem,.92fr)]">
      <section className="grid min-w-0 gap-4">
        <div className="grid gap-3 rounded-2xl border bg-surface/90 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="grid gap-1 text-xs font-semibold">
            Modèle de départ
            <select
              className="rounded-xl border bg-canvas px-3 py-2.5 text-sm"
              onChange={(event) => selectTemplate(event.target.value)}
              value={templateId}
            >
              {templateId === "custom" ? <option value="custom">Manifeste importé</option> : null}
              {templates.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
            </select>
          </label>
          <label className="cursor-pointer rounded-xl border px-4 py-2.5 text-center text-xs font-semibold hover:border-accent hover:text-accent">
            Importer un JSON
            <input accept=".json,application/json" className="sr-only" onChange={importManifest} type="file" />
          </label>
        </div>

        <details className="rounded-2xl border bg-surface/90 p-4" open>
          <summary className="cursor-pointer font-display text-lg">Identité du thème</summary>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-semibold">Identifiant
              <input className="rounded-xl border bg-canvas px-3 py-2.5 font-mono text-sm font-normal" maxLength={64} onChange={(event) => setDraft((current) => ({ ...current, id: event.target.value }))} value={draft.id} />
            </label>
            <label className="grid gap-1 text-xs font-semibold">Nom
              <input className="rounded-xl border bg-canvas px-3 py-2.5 text-sm font-normal" maxLength={80} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} value={draft.name} />
            </label>
            <label className="grid gap-1 text-xs font-semibold sm:col-span-2">Description
              <textarea className="min-h-20 rounded-xl border bg-canvas px-3 py-2.5 text-sm font-normal" maxLength={300} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} value={draft.description} />
            </label>
            <label className="grid gap-1 text-xs font-semibold">Auteur
              <input className="rounded-xl border bg-canvas px-3 py-2.5 text-sm font-normal" maxLength={80} onChange={(event) => setDraft((current) => ({ ...current, author: event.target.value || undefined }))} value={draft.author ?? ""} />
            </label>
            <label className="grid gap-1 text-xs font-semibold">Licence
              <input className="rounded-xl border bg-canvas px-3 py-2.5 text-sm font-normal" maxLength={80} onChange={(event) => setDraft((current) => ({ ...current, license: event.target.value || undefined }))} value={draft.license ?? ""} />
            </label>
            <label className="grid gap-1 text-xs font-semibold">Socle Mapper
              <select className="rounded-xl border bg-canvas px-3 py-2.5 text-sm font-normal" onChange={(event) => setDraft((current) => ({ ...current, mode: event.target.value as MapThemeManifest["mode"] }))} value={draft.mode}>
                <option value="LIGHT">Clair</option>
                <option value="DARK">Sombre</option>
              </select>
            </label>
          </div>
        </details>

        <details className="rounded-2xl border bg-surface/90 p-4">
          <summary className="cursor-pointer font-display text-lg">Palette du canevas</summary>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {canvasColors.map(({ key, label }) => <ColorField group="Canevas" key={key} label={label} onChange={(value) => updateCanvas(key, value)} value={draft.canvas[key]} />)}
          </div>
        </details>

        <details className="rounded-2xl border bg-surface/90 p-4">
          <summary className="cursor-pointer font-display text-lg">Topographie</summary>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {topographyColors.map(({ key, label }) => <ColorField group="Topographie" key={key} label={label} onChange={(value) => updateTopography(key, value)} value={draft.topography?.[key] ?? topographyFallback[key]} />)}
          </div>
        </details>

        <details className="rounded-2xl border bg-surface/90 p-4">
          <summary className="cursor-pointer font-display text-lg">Voirie</summary>
          <div className="mt-4 grid gap-5">
            <div className="grid gap-2 sm:grid-cols-2">
              {roadColors.map(({ key, label }) => <ColorField group="Voirie" key={key} label={label} onChange={(value) => updateRoadColor(key, value)} value={roadColor(draft, key)} />)}
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Textures</h3>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {roadEffects.map(({ key, label }) => (
                  <label className="grid gap-1 text-xs font-semibold" key={key}>{label}
                    <select className="rounded-xl border bg-canvas px-3 py-2 text-sm font-normal" onChange={(event) => updateRoadEffect(key, event.target.value as (typeof effectOptions)[number])} value={draft.roads[key] ?? "NONE"}>
                      {effectOptions.map((effect) => <option key={effect} value={effect}>{effect}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Éléments visibles</h3>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {roadVisibility.map(({ key, label }) => (
                  <label className="flex items-center gap-2 rounded-xl border bg-canvas/50 px-3 py-2 text-xs font-semibold" key={key}>
                    <input checked={draft.roads[key] !== false} onChange={(event) => updateRoadVisibility(key, event.target.checked)} type="checkbox" />
                    {label}
                  </label>
                ))}
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <label className="grid gap-1 text-xs font-semibold">Tirets de voies
                <input className="rounded-xl border bg-canvas px-3 py-2 font-mono text-sm font-normal" onChange={(event) => setDraft((current) => ({ ...current, roads: { ...current.roads, laneDash: event.target.value } }))} value={draft.roads.laneDash} />
              </label>
              <label className="grid gap-1 text-xs font-semibold">Tirets centraux
                <input className="rounded-xl border bg-canvas px-3 py-2 font-mono text-sm font-normal" onChange={(event) => setDraft((current) => ({ ...current, roads: { ...current.roads, centerDash: event.target.value } }))} value={draft.roads.centerDash} />
              </label>
              <label className="grid gap-1 text-xs font-semibold">Épaisseur du contour
                <input className="rounded-xl border bg-canvas px-3 py-2 text-sm font-normal" max="3" min="0" onChange={(event) => setDraft((current) => ({ ...current, roads: { ...current.roads, outlineWidth: Number(event.target.value) } }))} step="0.1" type="number" value={draft.roads.outlineWidth ?? 0} />
              </label>
            </div>
          </div>
        </details>
      </section>

      <aside className="min-w-0 xl:sticky xl:top-6 xl:self-start">
        <div className="grid gap-4 rounded-2xl border bg-surface/95 p-4 shadow-xl shadow-black/5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Aperçu instantané</p>
              <h2 className="mt-1 font-display text-xl">{draft.name || "Thème sans nom"}</h2>
            </div>
            <span className={`rounded-full border px-2 py-1 text-[0.65rem] font-semibold ${validation.success ? "map-status-success" : "map-status-error"}`} role="status">
              {validation.success ? "Manifeste valide" : "À corriger"}
            </span>
          </div>
          <MapThemePreview className="h-72" theme={draft} />
          {!validation.success ? (
            <p className="text-xs leading-5 map-status-error" role="alert">
              {validation.error.issues[0].path.join(".")} : {validation.error.issues[0].message}
            </p>
          ) : null}
          {feedback ? <p className="text-xs text-muted" role="status">{feedback}</p> : null}
          <div className="grid gap-2 sm:grid-cols-2">
            <button className="rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50" disabled={!validation.success} onClick={copyManifest} type="button">Copier le JSON</button>
            <a className={`rounded-xl border px-4 py-2.5 text-center text-xs font-semibold ${validation.success ? "hover:border-accent hover:text-accent" : "pointer-events-none opacity-50"}`} download={`${draft.id || "map-theme"}.json`} href={downloadHref}>Télécharger</a>
          </div>
          <label className="grid gap-1 text-xs font-semibold">Manifeste JSON généré
            <textarea className="min-h-80 resize-y rounded-xl border bg-canvas p-3 font-mono text-[0.65rem] font-normal leading-5" readOnly value={manifestJson} />
          </label>
        </div>
      </aside>
    </div>
  );
}
