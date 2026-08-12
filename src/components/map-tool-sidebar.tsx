"use client";

import { useState } from "react";

import type { BrushShape } from "@/lib/water-areas";

export type MapToolMode =
  | "NAVIGATION"
  | "ERASER"
  | "WATER"
  | "RELIEF"
  | "FORESTS"
  | "ROAD"
  | "ROUTE";

function ModeButton({
  active,
  children,
  label,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      aria-pressed={active}
      className="flex h-10 min-w-0 items-center justify-center gap-1.5 overflow-hidden rounded-xl border px-2 text-[0.7rem] font-semibold text-muted transition hover:border-accent hover:text-accent aria-pressed:border-accent aria-pressed:bg-accent/15 aria-pressed:text-accent"
      onClick={onClick}
      title={label}
      type="button"
    >
      {children}
      <span className="min-w-0 truncate">{label}</span>
    </button>
  );
}

function ToolButton({
  active,
  children,
  label,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-muted transition hover:bg-canvas hover:text-ink aria-pressed:bg-canvas aria-pressed:text-ink"
      onClick={onClick}
      type="button"
    >
      {children}
      <span>{label}</span>
    </button>
  );
}

function TransportMenuItem({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted" data-tool-status="menu-only">
      {children}
      <span>{label}</span>
    </div>
  );
}

export function MapToolSidebar({
  brushShape,
  brushWidth,
  canEdit,
  erasing,
  mode,
  onBrushShapeChange,
  onBrushWidthChange,
  onDeleteAll,
  onPedestrianDebugChange,
  onErasingChange,
  onModeChange,
  onRoadDebugChange,
  pedestrianDebug,
  roadDebug,
  themeControl,
}: {
  brushShape: BrushShape;
  brushWidth: number;
  canEdit: boolean;
  erasing: boolean;
  mode: MapToolMode;
  onBrushShapeChange: (shape: BrushShape) => void;
  onBrushWidthChange: (width: number) => void;
  onDeleteAll: () => void;
  onPedestrianDebugChange: (visible: boolean) => void;
  onErasingChange: (erasing: boolean) => void;
  onModeChange: (mode: MapToolMode) => void;
  onRoadDebugChange: (visible: boolean) => void;
  pedestrianDebug: boolean;
  roadDebug: boolean;
  themeControl?: React.ReactNode;
}) {
  const [openMenu, setOpenMenu] = useState<"TOPOGRAPHY" | "TRANSPORT" | "ZONING">(
    mode === "ROAD" || mode === "ROUTE" ? "TRANSPORT" : "TOPOGRAPHY",
  );
  const openOnly = (menu: typeof openMenu) => (event: React.MouseEvent<HTMLElement>) => {
    event.preventDefault();
    setOpenMenu(menu);
  };

  return (
    <aside
      aria-label="Outils cartographiques"
      className="map-tool-sidebar absolute left-4 top-4 z-10 max-h-[calc(100%-2rem)] w-64 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border bg-surface/95 p-3 shadow-2xl shadow-black/15 backdrop-blur-xl"
      onPointerDown={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <ModeButton active={mode === "NAVIGATION"} label="Navigation" onClick={() => onModeChange("NAVIGATION")}>
          <svg aria-hidden="true" className="size-4 shrink-0 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M8 11V6a2 2 0 1 1 4 0v4-2a2 2 0 1 1 4 0v3-1a2 2 0 1 1 4 0v5c0 4-2.5 7-7 7h-1c-2.5 0-4-1-5.5-3L3 14a2 2 0 0 1 3-2l2 2v-3Z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
            <circle cx="19" cy="5" fill="var(--surface)" r="3.5" /><path d="M19 4.5v2m0-4h.01" strokeLinecap="round" strokeWidth="1.4" />
          </svg>
        </ModeButton>
        {themeControl ? <div className="contents" data-map-theme-control-slot="true">{themeControl}</div> : null}
      </div>

      <div className="mt-2 grid gap-1">
        <details open={openMenu === "TOPOGRAPHY"}>
          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-sky-400 transition hover:bg-sky-400/10 [&::-webkit-details-marker]:hidden" onClick={openOnly("TOPOGRAPHY")}>
            <svg aria-hidden="true" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="m3 18 6-10 4 6 3-4 5 8H3Z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
            </svg>
            <span>Topographie</span>
          </summary>
          <div className="ml-3 grid gap-1 border-l border-sky-400/30 pl-2">
            <ToolButton active={mode === "WATER"} label="Étendues d’eau" onClick={() => canEdit && onModeChange("WATER")}>
              <svg aria-hidden="true" className="size-4 shrink-0 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M3 9c2 0 2 1.5 4 1.5S9 9 11 9s2 1.5 4 1.5S17 9 19 9s2 1.5 2 1.5M3 14c2 0 2 1.5 4 1.5S9 14 11 14s2 1.5 4 1.5S17 14 19 14s2 1.5 2 1.5" strokeLinecap="round" strokeWidth="1.7" />
              </svg>
            </ToolButton>
            {mode === "WATER" || mode === "FORESTS" || mode === "RELIEF" ? (
              <div className={`grid gap-3 rounded-xl border p-3 text-xs ${mode === "WATER" ? "border-cyan-400/30 bg-cyan-400/5" : mode === "FORESTS" ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-700/30 bg-amber-700/5"}`}>
                <label className="grid gap-1.5">
                  <span className="font-semibold text-ink">Forme de la brosse</span>
                  <select className="h-9 rounded-lg border bg-canvas px-2" onChange={(event) => onBrushShapeChange(event.target.value as BrushShape)} value={brushShape}>
                    <option value="ROUND">Ronde</option>
                    <option value="SQUARE">Carrée</option>
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button aria-pressed={!erasing} className="rounded-lg border px-2 py-2 font-semibold aria-pressed:border-accent aria-pressed:bg-accent/15" onClick={() => onErasingChange(false)} type="button">Brosse</button>
                  <button aria-pressed={erasing} className="rounded-lg border px-2 py-2 font-semibold aria-pressed:border-red-500 aria-pressed:bg-red-500/15 aria-pressed:text-red-500" onClick={() => onErasingChange(true)} type="button">Gomme</button>
                </div>
                <label className="grid gap-1.5">
                  <span className="flex justify-between font-semibold text-ink"><span>Largeur</span><output>{brushWidth}</output></span>
                  <input max="200" min="4" onChange={(event) => onBrushWidthChange(Number(event.target.value))} type="range" value={brushWidth} />
                </label>
              </div>
            ) : null}
            <ToolButton active={mode === "RELIEF"} label="Relief" onClick={() => onModeChange("RELIEF")}>
              <svg aria-hidden="true" className="size-4 shrink-0 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="m3 19 6-11 4 7 3-5 5 9H3Z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
              </svg>
            </ToolButton>
            <ToolButton active={mode === "FORESTS"} label="Forêts" onClick={() => onModeChange("FORESTS")}>
              <svg aria-hidden="true" className="size-4 shrink-0 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="m12 3-5 7h3l-4 6h5v5h2v-5h5l-4-6h3l-5-7Z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
              </svg>
            </ToolButton>
            {canEdit ? <ToolButton active={mode === "ERASER"} label="Gomme" onClick={() => onModeChange("ERASER")}>
              <svg aria-hidden="true" className="size-4 shrink-0 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="m4 15 8-10a2 2 0 0 1 3-.2l4.2 4.2a2 2 0 0 1 0 2.8L11 20H7l-3-3a1.5 1.5 0 0 1 0-2Z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" /><path d="m9 9 7 7M11 20h9" strokeLinecap="round" strokeWidth="1.7" />
              </svg>
            </ToolButton> : null}
          </div>
        </details>

        <details open={openMenu === "TRANSPORT"}>
          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-amber-400 transition hover:bg-amber-400/10 [&::-webkit-details-marker]:hidden" onClick={openOnly("TRANSPORT")}>
            <svg aria-hidden="true" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M4 18 9 6m6 12 5-12M7 13h10M5.5 17h13" strokeLinecap="round" strokeWidth="1.7" />
            </svg>
            <span>Réseaux de transports</span>
          </summary>
          <div className="ml-3 grid gap-1 border-l border-amber-400/30 pl-2">
            <ToolButton active={mode === "ROAD"} label="Routier" onClick={() => onModeChange("ROAD")}>
              <svg aria-hidden="true" className="size-4 shrink-0 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="m8 21 2-18h4l2 18M12 5v3m0 3v3m0 3v3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
              </svg>
            </ToolButton>
            <ToolButton active={mode === "ROUTE"} label="Itinéraire" onClick={() => onModeChange("ROUTE")}>
              <svg aria-hidden="true" className="size-4 shrink-0 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="6" r="2.5" /><path d="M8 17c5-1 2-8 8-10" strokeDasharray="2 2" strokeLinecap="round" strokeWidth="1.8" />
              </svg>
            </ToolButton>
            <TransportMenuItem label="Ferroviaire">
              <svg aria-hidden="true" className="size-4 shrink-0 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M7 16V6c0-2 2-3 5-3s5 1 5 3v10c0 1.7-1.3 3-3 3h-4c-1.7 0-3-1.3-3-3Zm0-5h10M9 22l2-3m4 3-2-3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" /><circle cx="10" cy="15" fill="currentColor" r=".8" stroke="none" /><circle cx="14" cy="15" fill="currentColor" r=".8" stroke="none" />
              </svg>
            </TransportMenuItem>
          </div>
        </details>

        <details open={openMenu === "ZONING"}>
          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-fuchsia-400 transition hover:bg-fuchsia-400/10 [&::-webkit-details-marker]:hidden" onClick={openOnly("ZONING")}>
            <svg aria-hidden="true" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M4 5h7v6H4V5Zm9 0h7v10h-7V5ZM4 13h7v6H4v-6Zm9 4h7v2h-7v-2Z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
            </svg>
            <span>Zonage</span>
          </summary>
          <p className="ml-10 px-3 py-2 text-xs italic text-muted">À venir…</p>
        </details>

        {canEdit ? (
          <button className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-500/10" onClick={onDeleteAll} type="button">
            <svg aria-hidden="true" className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" /></svg>
            Supprimer tout
          </button>
        ) : null}
        <details className="mt-2 border-t pt-2">
          <summary className="cursor-pointer px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted">Debug</summary>
          <div className="mt-1 grid gap-1 rounded-xl border bg-canvas/50 p-2">
            <button aria-pressed={pedestrianDebug} className="rounded-lg border px-2 py-2 text-left text-xs font-semibold text-muted aria-pressed:border-fuchsia-400 aria-pressed:bg-fuchsia-400/15 aria-pressed:text-fuchsia-300" onClick={() => onPedestrianDebugChange(!pedestrianDebug)} type="button">Debug piéton</button>
            <button aria-pressed={roadDebug} className="rounded-lg border px-2 py-2 text-left text-xs font-semibold text-muted aria-pressed:border-orange-400 aria-pressed:bg-orange-400/15 aria-pressed:text-orange-300" onClick={() => onRoadDebugChange(!roadDebug)} type="button">Debug routier</button>
          </div>
        </details>
      </div>
    </aside>
  );
}
