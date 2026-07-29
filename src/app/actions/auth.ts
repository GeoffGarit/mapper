"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import {
  authenticateUser,
  createSession,
  deleteSession,
  registerUser,
} from "@/lib/auth";

export type AuthState = { error: string | null };

const credentialsSchema = z.object({
  identifier: z.string().trim().min(3).max(254),
  password: z.string().min(8).max(128),
});

const registrationSchema = z.object({
  email: z.string().trim().email(),
  username: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9_-]+$/),
  password: z.string().min(8).max(128),
});

export async function loginAction(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const credentials = credentialsSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password"),
  });

  if (!credentials.success) {
    return { error: "Renseignez un identifiant et un mot de passe de 8 caractères." };
  }

  try {
    const user = await authenticateUser(
      credentials.data.identifier,
      credentials.data.password,
    );

    if (!user) {
      return { error: "Identifiant ou mot de passe incorrect." };
    }

    await createSession(user.id);
  } catch {
    return { error: "Connexion momentanément indisponible." };
  }

  redirect("/workspace");
}

export async function registerAction(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const registration = registrationSchema.safeParse({
    email: formData.get("email"),
    username: formData.get("username"),
    password: formData.get("password"),
  });

  if (!registration.success) {
    return { error: "Vérifiez votre username, votre e-mail et votre mot de passe." };
  }

  try {
    const user = await registerUser(registration.data);

    if (!user) {
      return { error: "Un compte utilise déjà cet e-mail." };
    }

    await createSession(user.id);
  } catch {
    return { error: "Création du compte momentanément indisponible." };
  }

  redirect("/workspace");
}

export async function logoutAction(): Promise<never> {
  await deleteSession();
  redirect("/");
}
