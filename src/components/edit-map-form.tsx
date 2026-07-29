"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import {
  type EditMapFormState,
  updateMapAction,
} from "@/app/actions/maps";
import type { MapVisibility } from "@/lib/maps";

const initialState: EditMapFormState = { error: null, success: null };

type EditableMap = {
  id: string;
  name: string;
  description: string;
  visibility: MapVisibility;
};

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button className="h-12 rounded-xl bg-accent px-5 text-sm font-semibold text-white shadow-lg shadow-accent/20 transition hover:bg-accent-strong disabled:opacity-60" disabled={pending} type="submit">
      {pending ? "Enregistrement…" : "Enregistrer"}
    </button>
  );
}

export function EditMapForm({ map }: { map: EditableMap }) {
  const updateAction = updateMapAction.bind(null, map.id);
  const [state, formAction] = useActionState(updateAction, initialState);

  return (
    <div id="map-form">
      <form action={formAction} className="grid gap-5 rounded-3xl border bg-canvas/50 p-5 sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Modifier la carte</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">{map.name}</h2>
        </div>
        <label className="grid gap-2 text-sm font-medium">
          Nom
          <input className="h-12 min-w-0 w-full rounded-xl border bg-surface px-4 outline-none focus:border-accent focus:ring-4 focus:ring-accent/10" defaultValue={map.name} maxLength={80} name="name" required />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Description
          <textarea className="min-h-28 min-w-0 w-full resize-y rounded-xl border bg-surface p-4 outline-none focus:border-accent focus:ring-4 focus:ring-accent/10" defaultValue={map.description} maxLength={500} name="description" />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Confidentialité
          <select className="h-12 min-w-0 w-full rounded-xl border bg-surface px-3 outline-none focus:border-accent" defaultValue={map.visibility} name="visibility">
            <option value="PRIVATE">Privée — créateur et invités uniquement</option>
            <option value="PUBLIC">Publique — visible dans la bibliothèque</option>
          </select>
        </label>
        {state.error ? <p className="text-sm text-red-600 dark:text-red-400" role="alert">{state.error}</p> : null}
        {state.success ? <p className="text-sm text-green-700 dark:text-green-400" role="status">{state.success}</p> : null}
        <SaveButton />
      </form>
    </div>
  );
}
