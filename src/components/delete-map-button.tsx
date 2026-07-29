"use client";

import { deleteMapAction } from "@/app/actions/maps";

export function DeleteMapButton({
  mapId,
  mapName,
}: {
  mapId: string;
  mapName: string;
}) {
  const deleteAction = deleteMapAction.bind(null, mapId);

  function confirmDeletion(event: React.FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Supprimer définitivement « ${mapName} » ?`)) {
      event.preventDefault();
    }
  }

  return (
    <form action={deleteAction} className="min-w-0 w-full" onSubmit={confirmDeletion}>
      <button
        className="flex h-full w-full items-center justify-center gap-2 border-l px-4 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
        type="submit"
      >
        <svg aria-hidden="true" className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M4 7h16m-10 4v6m4-6v6M9 7l1-3h4l1 3m3 0-1 14H7L6 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
        Supprimer
      </button>
    </form>
  );
}
