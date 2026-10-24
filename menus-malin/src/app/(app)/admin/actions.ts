"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { type ActionState, str, toActionError } from "@/lib/server/action";
import { assertAdmin, updateDefaultPrice, updateSettings } from "@/lib/server/services/admin";
import { grantManualPremium, revokeManualPremium, updatePremiumPrice } from "@/lib/server/services/billing";
import { loadIngredients } from "@/lib/server/services/catalog";
import { toBase } from "@/lib/domain/units";
import type { Unit } from "@/lib/domain/types";
import { getSessionUser } from "@/lib/server/session";

async function admin<T>(fn: (userId: string) => Promise<T>): Promise<ActionState> {
  try {
    const user = await getSessionUser();
    assertAdmin(user);
    const res = await fn(user!.id);
    revalidatePath("/admin");
    revalidatePath("/", "layout");
    return { ok: true, message: typeof res === "string" ? res : "Enregistré.", at: Date.now() };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updatePriceAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return admin(async () => {
    const euros = Number(str(fd, "priceEuros").replace(",", "."));
    await updatePremiumPrice(getDb(), Math.round(euros * 100));
    return "Tarif Premium mis à jour. Les nouveaux abonnements utiliseront ce tarif.";
  });
}

export async function updateSettingsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return admin(async () => {
    await updateSettings(getDb(), {
      free_plans_per_month: str(fd, "free_plans_per_month"),
      free_max_members: str(fd, "free_max_members"),
      free_history_plans: str(fd, "free_history_plans"),
      premium_max_members: str(fd, "premium_max_members"),
    });
    return "Limites mises à jour.";
  });
}

export async function grantPremiumAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return admin(async () => {
    const days = Number(str(fd, "days") || 30);
    await grantManualPremium(getDb(), str(fd, "householdId"), new Date(Date.now() + days * 86_400_000));
    return `Accès Premium offert pour ${days} jours.`;
  });
}

export async function revokePremiumAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return admin(async () => {
    await revokeManualPremium(getDb(), str(fd, "householdId"));
    return "Accès offert retiré.";
  });
}

export async function defaultPriceAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return admin(async (userId) => {
    const ing = (await loadIngredients(getDb())).get(str(fd, "ingredientId"));
    if (!ing) throw new Error("Aliment inconnu");
    const base = toBase(Number(str(fd, "quantity").replace(",", ".")), str(fd, "unit") as Unit, ing);
    if (base === null) throw new Error("Unité incompatible");
    await updateDefaultPrice(getDb(), ing.id, Math.round(Number(str(fd, "priceEuros").replace(",", ".")) * 100), base, userId);
    return `Estimation par défaut de « ${ing.name} » mise à jour.`;
  });
}
