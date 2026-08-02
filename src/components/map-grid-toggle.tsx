"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "mapper-map-grid-visible";
const CHANGE_EVENT = "mapper-map-grid-change";

function getSnapshot() {
  return localStorage.getItem(STORAGE_KEY) !== "false";
}

function getServerSnapshot() {
  return true;
}

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function setGridVisibility(visible: boolean) {
  localStorage.setItem(STORAGE_KEY, String(visible));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useGridVisibility() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function MapGridToggle() {
  const visible = useGridVisibility();

  return (
    <button
      aria-label={visible ? "Masquer la grille" : "Afficher la grille"}
      aria-pressed={!visible}
      className="grid size-10 place-items-center rounded-xl border text-muted transition hover:border-accent hover:text-accent"
      onClick={() => setGridVisibility(!visible)}
      title={visible ? "Masquer la grille" : "Afficher la grille"}
      type="button"
    >
      <svg
        aria-hidden="true"
        className="size-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          d="M4 4h16v16H4V4Zm0 5.33h16M4 14.67h16M9.33 4v16M14.67 4v16"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
      </svg>
    </button>
  );
}
