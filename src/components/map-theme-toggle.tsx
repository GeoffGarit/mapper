"use client";

import { useState, useTransition } from "react";

import { updateMapThemeAction } from "@/app/actions/maps";
import { mapThemeStyle, type MapTheme } from "@/lib/map-theme";

function applyMapTheme(scopeId: string, theme: MapTheme) {
  const scope = document.getElementById(scopeId);
  if (!scope) {
    return;
  }
  scope.dataset.mapTheme = theme.id;
  scope.dataset.mapThemeMode = theme.mode;
  const style = mapThemeStyle(theme) as Record<string, string>;
  Object.entries(style).forEach(([property, value]) => {
    if (property.startsWith("--")) {
      scope.style.setProperty(property, value);
    }
  });
  scope.style.colorScheme = theme.mode === "DARK" ? "dark" : "light";
}

export function MapThemeToggle({
  canPersist = false,
  initialTheme,
  mapId,
  themes,
}: {
  canPersist?: boolean;
  initialTheme: MapTheme;
  mapId: string;
  themes: MapTheme[];
}) {
  const [theme, setTheme] = useState(initialTheme);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const scopeId = `map-theme-${mapId}`;

  function selectTheme(nextTheme: MapTheme) {
    const previousTheme = theme;
    setTheme(nextTheme);
    setOpen(false);
    applyMapTheme(scopeId, nextTheme);

    if (!canPersist) {
      return;
    }

    startTransition(async () => {
      const saved = await updateMapThemeAction(mapId, nextTheme.id);
      if (!saved) {
        setTheme(previousTheme);
        applyMapTheme(scopeId, previousTheme);
      }
    });
  }

  return (
    <div className="relative">
      <button
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Choisir le thème de la carte"
        className="grid size-10 shrink-0 place-items-center rounded-xl border text-muted transition hover:border-accent hover:text-accent disabled:opacity-60"
        disabled={pending}
        onClick={() => setOpen((current) => !current)}
        title={`Thème de la carte : ${theme.name}`}
        type="button"
      >
        <svg aria-hidden="true" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M12 3a9 9 0 1 0 0 18h1.2a1.8 1.8 0 0 0 0-3.6h-.7a1.4 1.4 0 0 1 0-2.8H15a6 6 0 0 0 0-12h-3Z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          <circle cx="7.5" cy="10" fill="currentColor" r="1" stroke="none" />
          <circle cx="10" cy="6.5" fill="currentColor" r="1" stroke="none" />
          <circle cx="15" cy="7" fill="currentColor" r="1" stroke="none" />
        </svg>
      </button>
      {open ? (
        <div
          aria-label="Thèmes de carte disponibles"
          className="absolute right-0 top-[calc(100%+.5rem)] z-50 grid max-h-80 w-64 gap-1 overflow-y-auto rounded-xl border bg-surface p-2 shadow-2xl"
          role="listbox"
        >
          {themes.map((availableTheme) => (
            <button
              aria-selected={theme.id === availableTheme.id}
              className="flex items-center gap-3 rounded-lg px-2 py-2 text-left text-xs text-muted transition hover:bg-canvas hover:text-ink aria-selected:bg-accent/15 aria-selected:text-accent"
              key={availableTheme.id}
              onClick={() => selectTheme(availableTheme)}
              role="option"
              type="button"
            >
              <span
                aria-hidden="true"
                className="size-7 shrink-0 rounded-md border"
                style={{
                  background: `linear-gradient(135deg, ${availableTheme.topography?.water ?? "#7dd3fc"} 0 48%, ${availableTheme.roads.motorwaySurface ?? availableTheme.roads.surface} 52% 100%)`,
                  borderColor: availableTheme.roads.outline,
                }}
              />
              <span className="min-w-0"><strong className="block truncate text-ink">{availableTheme.name}</strong><span>{availableTheme.mode === "DARK" ? "Sombre" : "Clair"}</span></span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
