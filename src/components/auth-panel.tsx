"use client";

import { type FocusEvent, useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import {
  loginAction,
  registerAction,
  type AuthState,
} from "@/app/actions/auth";

type Mode = "login" | "register";
type Availability = "idle" | "checking" | "available" | "taken";
const initialAuthState: AuthState = { error: null };

function SubmitButton({ mode }: { mode: Mode }) {
  const { pending } = useFormStatus();

  return (
    <button
      className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-white shadow-lg shadow-accent/20 transition hover:bg-accent-strong disabled:cursor-wait disabled:opacity-60"
      disabled={pending}
      type="submit"
    >
      {pending ? "Patientez…" : mode === "login" ? "Se connecter" : "Créer mon espace"}
    </button>
  );
}

function Field({
  autoComplete,
  label,
  name,
  type = "text",
}: {
  autoComplete: string;
  label: string;
  name: string;
  type?: string;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <input
        autoComplete={autoComplete}
        className="h-12 min-w-0 w-full rounded-xl border bg-canvas/60 px-4 text-ink outline-none transition placeholder:text-muted/60 focus:border-accent focus:ring-4 focus:ring-accent/10"
        name={name}
        required
        type={type}
      />
    </label>
  );
}

function AvailabilityField({
  kind,
  label,
  type = "text",
}: {
  kind: "email" | "username";
  label: string;
  type?: string;
}) {
  const [availability, setAvailability] = useState<Availability>("idle");

  async function checkAvailability(event: FocusEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const value = input.value.trim();
    const isValid =
      kind === "username"
        ? /^[a-zA-Z0-9_-]{3,32}$/.test(value)
        : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    if (!isValid) {
      setAvailability("idle");
      return;
    }

    setAvailability("checking");
    try {
      const params = new URLSearchParams({ [kind]: value });
      const response = await fetch(`/api/auth/availability?${params}`);
      if (!response.ok) {
        throw new Error("Availability check failed");
      }
      const result = (await response.json()) as {
        emailAvailable: boolean | null;
        usernameAvailable: boolean | null;
      };
      const available = kind === "email" ? result.emailAvailable : result.usernameAvailable;
      setAvailability(available ? "available" : "taken");
      input.setCustomValidity(available ? "" : `${label} déjà utilisé`);
    } catch {
      setAvailability("idle");
    }
  }

  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <input
        autoComplete={kind}
        className="h-12 min-w-0 w-full rounded-xl border bg-canvas/60 px-4 text-ink outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10"
        maxLength={kind === "username" ? 32 : 254}
        minLength={kind === "username" ? 3 : undefined}
        name={kind}
        onBlur={checkAvailability}
        pattern={kind === "username" ? "[a-zA-Z0-9_-]+" : undefined}
        required
        type={type}
      />
      {availability === "checking" ? <span className="text-xs text-muted">Vérification…</span> : null}
      {availability === "available" ? <span className="text-xs text-green-700 dark:text-green-400">Disponible</span> : null}
      {availability === "taken" ? <span className="text-xs text-red-600 dark:text-red-400" role="alert">Déjà utilisé</span> : null}
    </label>
  );
}

function LoginForm() {
  const [state, action] = useActionState(loginAction, initialAuthState);

  return (
    <form action={action} className="grid gap-5">
      <Field autoComplete="username" label="E-mail ou nom d’utilisateur" name="identifier" />
      <Field autoComplete="current-password" label="Mot de passe" name="password" type="password" />
      {state.error ? <p className="text-sm text-red-600 dark:text-red-400" role="alert">{state.error}</p> : null}
      <SubmitButton mode="login" />
    </form>
  );
}

function RegisterForm() {
  const [state, action] = useActionState(registerAction, initialAuthState);

  return (
    <form action={action} className="grid gap-5">
      <AvailabilityField kind="username" label="Nom d’utilisateur" />
      <AvailabilityField kind="email" label="Adresse e-mail" type="email" />
      <Field autoComplete="new-password" label="Mot de passe" name="password" type="password" />
      <p className="-mt-2 text-xs leading-5 text-muted">8 caractères minimum.</p>
      {state.error ? <p className="text-sm text-red-600 dark:text-red-400" role="alert">{state.error}</p> : null}
      <SubmitButton mode="register" />
    </form>
  );
}

export function AuthPanel() {
  const [mode, setMode] = useState<Mode>("login");
  const isLogin = mode === "login";

  return (
    <div className="flex min-h-0 flex-col justify-center p-5 sm:min-h-[620px] sm:p-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Espace personnel</p>
      <h2 className="mt-4 font-display text-3xl tracking-[-0.03em] sm:text-4xl">
        {isLogin ? "Bon retour parmi nous." : "Créez votre premier atlas."}
      </h2>
      <p className="mt-3 text-sm leading-6 text-muted">
        {isLogin ? "Connectez-vous pour retrouver votre atelier." : "Un compte suffit pour commencer votre collection de mondes."}
      </p>

      <div className="my-6 grid grid-cols-2 rounded-xl bg-canvas p-1 sm:my-8" role="tablist">
        {(["login", "register"] as const).map((item) => (
          <button
            aria-selected={mode === item}
            className="rounded-lg px-3 py-2.5 text-sm font-semibold transition aria-selected:bg-surface aria-selected:shadow-sm"
            key={item}
            onClick={() => setMode(item)}
            role="tab"
            type="button"
          >
            {item === "login" ? "Connexion" : "Inscription"}
          </button>
        ))}
      </div>

      {isLogin ? <LoginForm /> : <RegisterForm />}

      <div className="mt-8 border-t pt-6 text-center">
        <p className="text-xs text-muted">Vous souhaitez simplement explorer&nbsp;?</p>
        <a
          className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-ink transition hover:text-accent"
          href="/library"
        >
          Parcourir la bibliothèque publique
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  );
}
