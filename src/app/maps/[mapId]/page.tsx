import Link from "next/link";
import { notFound } from "next/navigation";

import { InviteMapForm } from "@/components/invite-map-form";
import { InteractiveMapCanvas } from "@/components/interactive-map-canvas";
import { MapGridToggle } from "@/components/map-grid-toggle";
import { MapThemeToggle } from "@/components/map-theme-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentUser } from "@/lib/auth";
import { listDefaultRoadPresets } from "@/lib/default-road-presets";
import { getMapAccess } from "@/lib/maps";
import { BUILT_IN_MAP_THEMES, mapThemeStyle } from "@/lib/map-theme";
import { listMapThemes } from "@/lib/map-themes";
import type { Point } from "@/lib/map-viewport";
import type { RoadPresetData } from "@/lib/road-presets";

export default async function MapPage({ params }: { params: Promise<{ mapId: string }> }) {
  const { mapId } = await params;
  const user = await getCurrentUser();
  const access = await getMapAccess(mapId, user?.id, user?.admin);

  if (!access?.canRead) {
    notFound();
  }

  const { map, canEdit, isOwner } = access;
  const [defaultRoadPresets, mapThemes] = await Promise.all([
    listDefaultRoadPresets(),
    listMapThemes(),
  ]);
  const mapThemeId = access.mapThemeId ?? map.defaultThemeId ?? "mapper-light";
  const mapTheme = mapThemes.find((theme) => theme.id === mapThemeId)
    ?? BUILT_IN_MAP_THEMES[0];

  return (
    <main
      className="map-theme-scope flex h-screen min-h-0 flex-col overflow-hidden bg-canvas text-ink"
      data-map-theme={mapTheme.id}
      data-map-theme-mode={mapTheme.mode}
      id={`map-theme-${map.id}`}
      style={mapThemeStyle(mapTheme)}
    >
      <header className="map-header relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b bg-surface/95 px-4 py-3 shadow-lg shadow-black/5 backdrop-blur-xl sm:px-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <Link
            aria-label={user?.admin ? "Retour à l’administration" : user ? "Retour à mon espace" : "Retour à la bibliothèque"}
            className="grid size-10 shrink-0 place-items-center rounded-xl border text-muted transition hover:border-accent hover:text-accent"
            href={user?.admin ? "/admin" : user ? "/workspace" : "/library"}
          >
            <svg aria-hidden="true" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-semibold sm:text-lg">{map.name}</h1>
              <span className="hidden rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wider text-muted sm:inline-flex">
                {map.visibility === "PRIVATE" ? "Privée" : "Publique"}
              </span>
            </div>
            <p className="map-header-description truncate text-xs text-muted">@{map.creator.username} · {map.description || "Cette carte n’a pas encore de description."}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden rounded-xl border px-3 py-2 text-xs font-semibold sm:inline-flex">
            {canEdit ? "Édition autorisée" : "Lecture seule"}
          </span>
          <MapGridToggle />
          {isOwner ? (
            <details className="group relative hidden sm:block">
              <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-xl border px-3 text-sm font-semibold text-muted transition hover:border-accent hover:text-accent [&::-webkit-details-marker]:hidden">
                <svg aria-hidden="true" className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm10-3v6m3-3h-6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                </svg>
                <span className="hidden sm:inline">Inviter</span>
              </summary>
              <div className="absolute right-0 top-[calc(100%+0.75rem)] w-[min(22rem,calc(100vw-2rem))] rounded-2xl border bg-surface p-4 shadow-2xl shadow-black/20">
                <h2 className="text-sm font-semibold">Inviter un utilisateur</h2>
                <p className="mb-3 mt-1 text-xs leading-5 text-muted">Accordez un accès en lecture ou en édition.</p>
                <InviteMapForm mapId={map.id} />
              </div>
            </details>
          ) : null}
          <ThemeToggle initialTheme={user?.theme ?? "SYSTEM"} persist={Boolean(user)} />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <InteractiveMapCanvas
          canEdit={canEdit}
          initialDefaultRoadPresets={defaultRoadPresets}
          initialForestAreas={(map.forestAreas ?? []).map((area) => ({ ...area, points: area.points as unknown as Point[] }))}
          initialReliefAreas={(map.reliefAreas ?? []).map((area) => ({ ...area, points: area.points as unknown as Point[] }))}
          initialEraserStrokes={(map.eraserStrokes ?? []).map((stroke) => ({ ...stroke, points: stroke.points as unknown as Point[] }))}
          initialWaterAreas={(map.waterAreas ?? []).map((area) => ({ ...area, points: area.points as unknown as Point[] }))}
          initialRoadPresets={(map.roadPresets ?? []).map(({ preset }) => ({ ...preset, isCustom: true }))}
          initialRoadSegments={(map.roadSegments ?? []).map((road) => ({ ...road, preset: road.preset as unknown as RoadPresetData, points: road.points as unknown as Point[] }))}
          label={`Canevas de la carte ${map.name}`}
          mapId={map.id}
          mapThemeControl={(
            <MapThemeToggle
              canPersist={canEdit && Boolean(user)}
              initialTheme={mapTheme}
              key="map-theme-toggle"
              mapId={map.id}
              themes={mapThemes}
            />
          )}
        >
          <div aria-hidden="true" />
        </InteractiveMapCanvas>
      </div>
    </main>
  );
}
