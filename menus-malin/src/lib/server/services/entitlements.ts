import { and, count, eq, gte } from "drizzle-orm";
import type { Database } from "@/db";
import { appSettings, householdMembers, mealPlans, subscriptions } from "@/db/schema";
import { DEFAULT_SETTINGS, type SettingKey } from "../entitlements-config";
import { AppError } from "../errors";

export type Settings = Record<SettingKey, number>;

export async function getSettings(db: Database): Promise<Settings> {
  const rows = await db.select().from(appSettings);
  const out: Settings = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    if (r.key in out && typeof r.value === "number") out[r.key as SettingKey] = r.value;
  }
  return out;
}

/** Statuts Stripe donnant accès à Premium (past_due : Stripe retente le paiement). */
const PREMIUM_STATUSES = new Set(["active", "trialing", "past_due"]);

export function subscriptionGrantsPremium(
  sub: Pick<typeof subscriptions.$inferSelect, "status" | "currentPeriodEnd"> | null | undefined,
  now = new Date(),
): boolean {
  if (!sub || !PREMIUM_STATUSES.has(sub.status)) return false;
  // Marge de 3 jours après la fin de période pour absorber le délai des webhooks de renouvellement.
  if (sub.currentPeriodEnd && sub.currentPeriodEnd.getTime() + 3 * 86_400_000 < now.getTime()) return false;
  return true;
}

export interface Entitlements {
  premium: boolean;
  plansPerMonth: number | null;
  plansThisMonth: number;
  maxMembers: number;
  historyPlans: number | null;
  customRecipes: boolean;
  subscription: typeof subscriptions.$inferSelect | null;
}

export function monthStart(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export async function getEntitlements(db: Database, householdId: string): Promise<Entitlements> {
  const [sub, settings, [{ value: plansThisMonth }]] = await Promise.all([
    db.query.subscriptions.findFirst({ where: eq(subscriptions.householdId, householdId) }),
    getSettings(db),
    db
      .select({ value: count() })
      .from(mealPlans)
      .where(and(eq(mealPlans.householdId, householdId), gte(mealPlans.createdAt, monthStart()))),
  ]);
  const premium = subscriptionGrantsPremium(sub);
  return {
    premium,
    plansPerMonth: premium ? null : settings.free_plans_per_month,
    plansThisMonth,
    maxMembers: premium ? settings.premium_max_members : settings.free_max_members,
    historyPlans: premium ? null : settings.free_history_plans,
    customRecipes: premium,
    subscription: sub ?? null,
  };
}

export async function assertCanGeneratePlan(db: Database, householdId: string): Promise<void> {
  const e = await getEntitlements(db, householdId);
  if (e.plansPerMonth !== null && e.plansThisMonth >= e.plansPerMonth) {
    throw new AppError(
      `L'offre gratuite inclut ${e.plansPerMonth} plannings par mois. Vous pouvez encore modifier, remplacer ou déplacer les repas du planning en cours, ou passer à Premium pour des plannings illimités.`,
      "limit",
    );
  }
}

export async function assertCanAddMember(db: Database, householdId: string, pendingInvitations = 0): Promise<void> {
  const e = await getEntitlements(db, householdId);
  const [{ value: members }] = await db.select({ value: count() }).from(householdMembers).where(eq(householdMembers.householdId, householdId));
  if (members + pendingInvitations >= e.maxMembers) {
    throw new AppError(
      e.premium
        ? `Votre foyer compte déjà ${e.maxMembers} membres (invitations comprises).`
        : `L'offre gratuite permet ${e.maxMembers} membres par foyer (invitations en attente comprises). Passez à Premium pour en ajouter jusqu'à 8.`,
      "limit",
    );
  }
}
