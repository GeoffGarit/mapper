"use client";

import { useState, useTransition } from "react";

import { updateMapThemeAction } from "@/app/actions/maps";
import type { MapTheme } from "@/lib/map-theme";

function applyMapTheme(scopeId: string, theme: MapTheme) {
  const scope = document.getElementById(scopeId);
  if (scope) {
    scope.dataset.mapTheme = theme;
  }
}

export function MapThemeToggle({
  canPersist = false,
  initialTheme,
  mapId,
}: {
  canPersist?: boolean;
  initialTheme: MapTheme;
  mapId: string;
}) {
  const [theme, setTheme] = useState(initialTheme);
  const [pending, startTransition] = useTransition();
  const scopeId = `map-theme-${mapId}`;

  function toggleTheme() {
    const previousTheme = theme;
    const nextTheme = theme === "DARK" ? "LIGHT" : "DARK";
    setTheme(nextTheme);
    applyMapTheme(scopeId, nextTheme);

    if (!canPersist) {
      return;
    }

    startTransition(async () => {
      const saved = await updateMapThemeAction(mapId, nextTheme);
      if (!saved) {
        setTheme(previousTheme);
        applyMapTheme(scopeId, previousTheme);
      }
    });
  }

  const nextThemeLabel = theme === "DARK" ? "clair" : "sombre";

  return (
    <button
      aria-label={`Passer la carte en thème ${nextThemeLabel}`}
      className="grid size-10 shrink-0 place-items-center rounded-xl border text-muted transition hover:border-accent hover:text-accent disabled:opacity-60"
      disabled={pending}
      onClick={toggleTheme}
      title={`Thème de la carte : ${theme === "DARK" ? "sombre" : "clair"}`}
      type="button"
    >
      {theme === "DARK" ? (
        <svg aria-hidden="true" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M12 3v2m0 14v2M3 12h2m14 0h2m-3.34-6.66-1.42 1.42M7.76 16.24l-1.42 1.42m0-12.32 1.42 1.42m8.48 9.48 1.42 1.42M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      ) : (
        <svg aria-hidden="true" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      )}
    </button>
  );
}
