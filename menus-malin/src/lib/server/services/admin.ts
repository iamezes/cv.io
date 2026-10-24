import { and, count, desc, eq, gte, ilike, isNull, or } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db";
import { appSettings, householdMembers, households, ingredientPrices, mealPlans, subscriptions, users } from "@/db/schema";
import { DEFAULT_SETTINGS, type SettingKey } from "../entitlements-config";
import { AppError, forbidden } from "../errors";
import { monthStart, subscriptionGrantsPremium } from "./entitlements";

export function assertAdmin(user: { isAdmin: boolean } | null | undefined): void {
  if (!user?.isAdmin) throw forbidden("Accès réservé aux administrateurs.");
}

export async function adminStats(db: Database) {
  const [[u], [h], [p], subs] = await Promise.all([
    db.select({ value: count() }).from(users),
    db.select({ value: count() }).from(households),
    db.select({ value: count() }).from(mealPlans).where(gte(mealPlans.createdAt, monthStart())),
    db.select().from(subscriptions),
  ]);
  return {
    users: u.value,
    households: h.value,
    plansThisMonth: p.value,
    premiumHouseholds: subs.filter((s) => subscriptionGrantsPremium(s)).length,
    manualPremium: subs.filter((s) => s.source === "manual" && subscriptionGrantsPremium(s)).length,
  };
}

export async function searchHouseholds(db: Database, q: string) {
  const term = `%${q.trim().replace(/[%_]/g, "")}%`;
  const rows = await db
    .selectDistinct({ id: households.id, name: households.name, createdAt: households.createdAt })
    .from(households)
    .leftJoin(householdMembers, eq(householdMembers.householdId, households.id))
    .leftJoin(users, eq(users.id, householdMembers.userId))
    .where(q.trim() ? or(ilike(households.name, term), ilike(users.email, term)) : undefined)
    .orderBy(desc(households.createdAt))
    .limit(25);
  const subs = await db.select().from(subscriptions);
  const byHousehold = new Map(subs.map((s) => [s.householdId, s]));
  return rows.map((r) => ({ ...r, subscription: byHousehold.get(r.id) ?? null, premium: subscriptionGrantsPremium(byHousehold.get(r.id)) }));
}

const settingsSchema = z.object({
  free_plans_per_month: z.coerce.number().int().min(1).max(100),
  free_max_members: z.coerce.number().int().min(1).max(20),
  free_history_plans: z.coerce.number().int().min(1).max(100),
  premium_max_members: z.coerce.number().int().min(1).max(50),
});

export async function updateSettings(db: Database, input: Partial<Record<SettingKey, unknown>>) {
  const data = settingsSchema.parse({ ...DEFAULT_SETTINGS, ...input });
  for (const [key, value] of Object.entries(data)) {
    await db.insert(appSettings).values({ key, value }).onConflictDoUpdate({ target: appSettings.key, set: { value } });
  }
}

/** Modifie une estimation de prix par défaut (tous les foyers sans prix personnel). */
export async function updateDefaultPrice(db: Database, ingredientId: string, priceCents: number, perQuantity: number, adminUserId: string) {
  if (!Number.isInteger(priceCents) || priceCents < 0 || priceCents > 50_000) throw new AppError("Prix invalide.");
  if (!(perQuantity > 0)) throw new AppError("Quantité invalide.");
  const res = await db
    .update(ingredientPrices)
    .set({ priceCents, perQuantity, updatedByUserId: adminUserId })
    .where(and(eq(ingredientPrices.ingredientId, ingredientId), isNull(ingredientPrices.householdId)))
    .returning({ id: ingredientPrices.id });
  if (res.length === 0) throw new AppError("Aliment inconnu.", "not_found");
}
