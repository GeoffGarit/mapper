"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { deleteAdminMapAction, updateAdminMapVisibilityAction, type AdminActionState } from "@/app/actions/admin";

const initialState: AdminActionState = { error: null, success: null };

function SaveButton() {
  const { pending } = useFormStatus();
  return <button className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-strong disabled:opacity-60" disabled={pending} type="submit">{pending ? "Modération…" : "Mettre à jour"}</button>;
}

export type AdminMapItem = { id: string; name: string; description: string; visibility: "PRIVATE" | "PUBLIC"; creatorUsername: string; creatorEmail: string; updatedAt: string; invitationCount: number };

export function AdminMapCard({ map }: { map: AdminMapItem }) {
  const [state, updateAction] = useActionState(updateAdminMapVisibilityAction.bind(null, map.id), initialState);
  const deleteAction = deleteAdminMapAction.bind(null, map.id);
  return <article className="grid gap-4 rounded-2xl border bg-canvas/45 p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-semibold">{map.name}</h3><p className="mt-1 text-xs text-muted">Par @{map.creatorUsername} · {map.creatorEmail}</p></div><a className="text-sm font-semibold text-accent hover:underline" href={`/maps/${map.id}`}>Ouvrir</a></div>
    <p className="text-sm text-muted">{map.description || "Aucune description."}</p>
    <p className="text-xs text-muted">Mise à jour le {map.updatedAt} · {map.invitationCount} invitation{map.invitationCount === 1 ? "" : "s"}</p>
    <form action={updateAction} className="flex flex-wrap items-end gap-3">
      <label className="grid min-w-52 flex-1 gap-1 text-xs font-medium">Statut de publication<select className="h-10 rounded-xl border bg-surface px-3" defaultValue={map.visibility} name="visibility"><option value="PRIVATE">Privée</option><option value="PUBLIC">Publique</option></select></label>
      <SaveButton />
      {state.error ? <span className="w-full text-xs text-red-500" role="alert">{state.error}</span> : null}{state.success ? <span className="w-full text-xs text-emerald-500" role="status">{state.success}</span> : null}
    </form>
    <form action={deleteAction} onSubmit={(event) => { if (!window.confirm(`Supprimer définitivement la carte « ${map.name} » ?`)) event.preventDefault(); }}><button className="rounded-xl border border-red-500/40 px-4 py-2 text-sm font-semibold text-red-500 transition hover:bg-red-500/10" type="submit">Supprimer la carte</button></form>
  </article>;
}
