"use client";

import { useActionState } from "react";

import { inviteMapAction, type InviteFormState } from "@/app/actions/maps";

const initialState: InviteFormState = { error: null, success: null };

export function InviteMapForm({ mapId }: { mapId: string }) {
  const action = inviteMapAction.bind(null, mapId);
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="grid min-w-0 gap-3 rounded-2xl border bg-canvas/60 p-4">
      <input aria-label="E-mail de l’invité" className="h-11 min-w-0 w-full rounded-xl border bg-surface px-4 text-sm outline-none focus:border-accent" name="email" placeholder="invite@example.com" required type="email" />
      <select aria-label="Droit accordé" className="h-11 min-w-0 w-full rounded-xl border bg-surface px-3 text-sm" defaultValue="VIEWER" name="role">
        <option value="VIEWER">Lecture</option>
        <option value="EDITOR">Édition</option>
      </select>
      <button className="h-11 w-full rounded-xl bg-accent px-5 text-sm font-semibold text-white shadow-md shadow-accent/20 transition hover:bg-accent-strong disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Invitation…" : "Inviter"}
      </button>
      {state.error ? <p className="text-sm text-red-600" role="alert">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-green-700 dark:text-green-400" role="status">{state.success}</p> : null}
    </form>
  );
}
