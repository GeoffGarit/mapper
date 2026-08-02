"use client";

import { useActionState, type FormEvent } from "react";
import { useFormStatus } from "react-dom";

import { createMapAction, type MapFormState } from "@/app/actions/maps";

const initialState: MapFormState = { error: null };

function CreateButton() {
  const { pending } = useFormStatus();
  return (
    <button className="h-12 rounded-xl bg-accent px-5 text-sm font-semibold text-white shadow-lg shadow-accent/20 transition hover:bg-accent-strong disabled:opacity-60" disabled={pending} type="submit">
      {pending ? "Création…" : "Créer la carte"}
    </button>
  );
}

export function CreateMapForm() {
  const [state, action] = useActionState(createMapAction, initialState);

  function captureDefaultTheme(event: FormEvent<HTMLFormElement>) {
    const input = event.currentTarget.elements.namedItem("defaultThemeId") as HTMLInputElement;
    input.value = document.documentElement.dataset.theme === "dark" ? "mapper-dark" : "mapper-light";
  }

  return (
    <form action={action} className="grid gap-5 rounded-3xl border bg-canvas/50 p-5 sm:p-6" id="map-form" onSubmit={captureDefaultTheme}>
      <input defaultValue="mapper-light" name="defaultThemeId" type="hidden" />
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Nouvelle carte</p>
        <h2 className="mt-2 font-display text-2xl tracking-[-0.03em]">Commencer un nouveau monde</h2>
      </div>
      <label className="grid gap-2 text-sm font-medium">
        Nom
        <input className="h-12 min-w-0 w-full rounded-xl border bg-surface px-4 outline-none focus:border-accent focus:ring-4 focus:ring-accent/10" maxLength={80} name="name" required />
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Description
        <textarea className="min-h-28 min-w-0 w-full resize-y rounded-xl border bg-surface p-4 outline-none focus:border-accent focus:ring-4 focus:ring-accent/10" maxLength={500} name="description" />
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Confidentialité
        <select className="h-12 min-w-0 w-full rounded-xl border bg-surface px-3 outline-none focus:border-accent" defaultValue="PRIVATE" name="visibility">
          <option value="PRIVATE">Privée — créateur et invités uniquement</option>
          <option value="PUBLIC">Publique — visible dans la bibliothèque</option>
        </select>
      </label>
      {state.error ? <p className="text-sm text-red-600 dark:text-red-400" role="alert">{state.error}</p> : null}
      <CreateButton />
    </form>
  );
}
