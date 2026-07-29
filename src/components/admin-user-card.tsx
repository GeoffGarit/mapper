"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { deleteAdminUserAction, updateAdminUserAction, type AdminActionState } from "@/app/actions/admin";

const initialState: AdminActionState = { error: null, success: null };

function SaveButton() {
  const { pending } = useFormStatus();
  return <button className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-strong disabled:opacity-60" disabled={pending} type="submit">{pending ? "Enregistrement…" : "Enregistrer"}</button>;
}

export type AdminUserItem = {
  id: string;
  email: string;
  username: string;
  admin: boolean;
  createdAt: string;
  mapCount: number;
  sessionCount: number;
  current: boolean;
};

export function AdminUserCard({ user }: { user: AdminUserItem }) {
  const [state, updateAction] = useActionState(updateAdminUserAction.bind(null, user.id), initialState);
  const deleteAction = deleteAdminUserAction.bind(null, user.id);
  return <article className="grid gap-4 rounded-2xl border bg-canvas/45 p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h3 className="font-semibold">@{user.username}</h3><p className="mt-1 text-xs text-muted">Inscrit le {user.createdAt}</p></div>
      <div className="flex gap-2">{user.admin ? <span className="rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent">Admin</span> : null}<span className="rounded-full border px-2.5 py-1 text-xs text-muted">{user.mapCount} carte{user.mapCount === 1 ? "" : "s"}</span><span className="rounded-full border px-2.5 py-1 text-xs text-muted">{user.sessionCount} session{user.sessionCount === 1 ? "" : "s"}</span></div>
    </div>
    <form action={updateAction} className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-xs font-medium">Username<input className="h-10 min-w-0 rounded-xl border bg-surface px-3" defaultValue={user.username} maxLength={32} minLength={3} name="username" pattern="[a-zA-Z0-9_-]+" required /></label>
      <label className="grid gap-1 text-xs font-medium">E-mail<input className="h-10 min-w-0 rounded-xl border bg-surface px-3" defaultValue={user.email} maxLength={254} name="email" required type="email" /></label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><SaveButton />{state.error ? <span className="text-xs text-red-500" role="alert">{state.error}</span> : null}{state.success ? <span className="text-xs text-emerald-500" role="status">{state.success}</span> : null}</div>
    </form>
    {user.current ? <p className="text-xs text-muted">Votre propre compte ne peut pas être supprimé.</p> : <form action={deleteAction} onSubmit={(event) => { if (!window.confirm(`Supprimer définitivement le compte @${user.username} et toutes ses cartes ?`)) event.preventDefault(); }}><button className="rounded-xl border border-red-500/40 px-4 py-2 text-sm font-semibold text-red-500 transition hover:bg-red-500/10" type="submit">Supprimer le compte</button></form>}
  </article>;
}
