import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { type HouseholdCtx, type Role, hasRole, resolveHouseholdCtx } from "./access";
import { type PublicUser, createSession, deleteSession, validateSession } from "./services/auth";

export const SESSION_COOKIE = "mm_session";

export const getSessionUser = cache(async (): Promise<PublicUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return validateSession(getDb(), token);
});

export async function requireUser(next?: string): Promise<PublicUser> {
  const user = await getSessionUser();
  if (!user) redirect(next ? `/connexion?suite=${encodeURIComponent(next)}` : "/connexion");
  return user;
}

export const getHouseholdCtx = cache(async (): Promise<HouseholdCtx | null> => {
  const user = await getSessionUser();
  if (!user) return null;
  return resolveHouseholdCtx(getDb(), user);
});

/** Contexte foyer pour une page : redirige vers la connexion ou la création du foyer si besoin. */
export async function requireHouseholdCtx(min: Role = "shopper"): Promise<HouseholdCtx & { user: PublicUser }> {
  const user = await requireUser();
  const ctx = await getHouseholdCtx();
  if (!ctx) redirect("/bienvenue");
  if (!hasRole(ctx.role, min)) redirect("/tableau-de-bord");
  return { ...ctx, user };
}

export async function startSession(userId: string): Promise<void> {
  const h = await headers();
  const { token, expiresAt } = await createSession(getDb(), userId, h.get("user-agent"));
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(getDb(), token);
  store.delete(SESSION_COOKIE);
}

/** Identifiant approximatif du client pour la limitation de débit. */
export async function clientKey(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim().slice(0, 64);
}
