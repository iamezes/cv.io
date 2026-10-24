"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { type ActionState, str, toActionError } from "@/lib/server/action";
import { emailConfigured } from "@/lib/server/email";
import { rateLimit } from "@/lib/server/rate-limit";
import { authenticate, registerUser, requestPasswordReset, resetPassword } from "@/lib/server/services/auth";
import { clientKey, endSession, startSession } from "@/lib/server/session";

function safeNext(value: string): string {
  // Uniquement des chemins internes (évite les redirections ouvertes).
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : "/tableau-de-bord";
}

export async function registerAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let next = "/bienvenue";
  try {
    if (str(fd, "consent") !== "on") return { ok: false, error: "Merci d'accepter les conditions d'utilisation.", at: Date.now() };
    await rateLimit(getDb(), `register:${await clientKey()}`, 10, 3600);
    const user = await registerUser(getDb(), { name: str(fd, "name"), email: str(fd, "email"), password: str(fd, "password") });
    await startSession(user.id);
    const suite = str(fd, "suite");
    if (suite) next = safeNext(suite);
  } catch (err) {
    return toActionError(err);
  }
  redirect(next);
}

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let next: string;
  try {
    const user = await authenticate(getDb(), str(fd, "email"), str(fd, "password"), await clientKey());
    await startSession(user.id);
    next = safeNext(str(fd, "suite") || "/tableau-de-bord");
  } catch (err) {
    return toActionError(err);
  }
  redirect(next);
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/connexion");
}

export async function forgotPasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { resetUrl } = await requestPasswordReset(getDb(), str(fd, "email"), await clientKey());
    const devLink = process.env.NODE_ENV !== "production" && !emailConfigured() ? resetUrl : undefined;
    return {
      ok: true,
      message: "Si un compte existe avec cette adresse, vous allez recevoir un e-mail avec un lien de réinitialisation (valable 1 heure).",
      data: devLink ? { devLink } : undefined,
      at: Date.now(),
    };
  } catch (err) {
    return toActionError(err);
  }
}

export async function resetPasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    if (str(fd, "password") !== str(fd, "confirm")) return { ok: false, error: "Les deux mots de passe ne correspondent pas.", at: Date.now() };
    const user = await resetPassword(getDb(), str(fd, "token"), str(fd, "password"));
    await startSession(user.id);
  } catch (err) {
    return toActionError(err);
  }
  redirect("/tableau-de-bord");
}
