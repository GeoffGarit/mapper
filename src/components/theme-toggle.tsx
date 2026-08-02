"use client";

import { useEffect, useTransition } from "react";

import { updateThemeAction } from "@/app/actions/theme";
import {
  isThemePreference,
  resolveTheme,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";

const STORAGE_KEY = "mapper-theme";

function applyTheme(theme: ResolvedTheme) {
  document.documentElement.dataset.theme = theme;
}

function animateTheme(theme: ResolvedTheme) {
  const viewTransitionDocument = document as Document & {
    startViewTransition?: (callback: () => void) => unknown;
  };

  if (viewTransitionDocument.startViewTransition) {
    viewTransitionDocument.startViewTransition(() => applyTheme(theme));
    return;
  }

  applyTheme(theme);
}

export function ThemeToggle({
  initialTheme,
  persist = false,
}: {
  initialTheme: ThemePreference;
  persist?: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const storedTheme = localStorage.getItem(STORAGE_KEY);
    const preference =
      initialTheme === "SYSTEM" && isThemePreference(storedTheme)
        ? storedTheme
        : initialTheme;
    const prefersDark = matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(resolveTheme(preference, prefersDark));
  }, [initialTheme]);

  function toggleTheme() {
    const nextTheme =
      document.documentElement.dataset.theme === "dark" ? "LIGHT" : "DARK";
    localStorage.setItem(STORAGE_KEY, nextTheme);
    animateTheme(nextTheme.toLowerCase() as ResolvedTheme);

    if (persist) {
      startTransition(async () => {
        await updateThemeAction(nextTheme);
      });
    }
  }

  return (
    <button
      aria-label="Changer de thème"
      className="grid size-11 place-items-center rounded-full border bg-surface/90 text-ink shadow-lg shadow-black/5 backdrop-blur transition hover:-translate-y-0.5 hover:border-accent disabled:opacity-60"
      disabled={isPending}
      onClick={toggleTheme}
      type="button"
    >
      <svg
        className="size-5 dark:hidden"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
          d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"
        />
      </svg>
      <svg
        className="hidden size-5 dark:block"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
          d="M12 3v2m0 14v2M3 12h2m14 0h2m-3.64-6.36-1.42 1.42M8.06 15.94l-1.42 1.42m0-11.72 1.42 1.42m7.88 8.88 1.42 1.42M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"
        />
      </svg>
    </button>
  );
}
