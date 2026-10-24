"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { type ActionState, str, toActionError } from "@/lib/server/action";
import { changePassword, deleteAccount } from "@/lib/server/services/auth";
import { endSession, getSessionUser } from "@/lib/server/session";

export async function updateNameAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const user = await getSessionUser();
    if (!user) return { ok: false, error: "Session expirée.", at: Date.now() };
    const name = str(fd, "name").trim().slice(0, 80);
    if (!name) return { ok: false, error: "Indiquez un prénom.", at: Date.now() };
    await getDb().update(users).set({ name }).where(eq(users.id, user.id));
    return { ok: true, message: "Prénom mis à jour.", at: Date.now() };
  } catch (err) {
    return toActionError(err);
  }
}

export async function changePasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const user = await getSessionUser();
    if (!user) return { ok: false, error: "Session expirée.", at: Date.now() };
    await changePassword(getDb(), user.id, str(fd, "current"), str(fd, "password"));
    return { ok: true, message: "Mot de passe modifié.", at: Date.now() };
  } catch (err) {
    return toActionError(err);
  }
}

export async function deleteAccountAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const user = await getSessionUser();
    if (!user) return { ok: false, error: "Session expirée.", at: Date.now() };
    if (str(fd, "confirm") !== "SUPPRIMER") return { ok: false, error: "Tapez SUPPRIMER pour confirmer.", at: Date.now() };
    await deleteAccount(getDb(), user.id, str(fd, "password"));
    await endSession().catch(() => undefined);
  } catch (err) {
    return toActionError(err);
  }
  redirect("/");
}
