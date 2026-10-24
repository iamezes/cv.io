import { and, asc, count, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db";
import {
  householdExcludedIngredients,
  householdInvitations,
  householdMembers,
  householdPreferences,
  households,
  ingredients,
  users,
} from "@/db/schema";
import { suggestedServings } from "@/lib/domain/portions";
import { ALLERGENS, DIETS, EQUIPMENT, MEAL_SLOTS } from "@/lib/domain/types";
import { type HouseholdCtx, type Role, assertRole } from "../access";
import { appUrl, sendEmail } from "../email";
import { AppError, notFound } from "../errors";
import { randomToken, sha256 } from "../tokens";
import { assertCanAddMember } from "./entitlements";
import { emailSchema } from "./auth";

const INVITATION_DAYS = 7;

const int = (min: number, max: number, label: string) =>
  z.coerce
    .number({ message: `${label} : nombre attendu.` })
    .int(`${label} : nombre entier attendu.`)
    .min(min, `${label} : minimum ${min}.`)
    .max(max, `${label} : maximum ${max}.`);

export const householdSchema = z.object({
  name: z.string().trim().min(1, "Donnez un nom à votre foyer.").max(60),
  adults: int(1, 12, "Adultes"),
  children: int(0, 12, "Enfants"),
  servings: int(1, 20, "Portions par repas").optional(),
  weeklyBudgetEuros: z.coerce
    .number({ message: "Budget : montant attendu." })
    .min(5, "Le budget hebdomadaire doit être d'au moins 5 €.")
    .max(2000, "Budget trop élevé."),
  mealSlots: z.array(z.enum(MEAL_SLOTS)).min(1, "Choisissez au moins un repas par jour.").default(["diner"]),
  planDays: int(3, 7, "Nombre de jours").default(7),
});

export const preferencesSchema = z.object({
  diets: z.array(z.enum(DIETS)).default([]),
  allergens: z.array(z.enum(ALLERGENS)).default([]),
  maxPrepMinutes: z.coerce.number().int().min(10).max(240).nullable().default(null),
  equipment: z.array(z.enum(EQUIPMENT)).default([]),
  excludedIngredientIds: z.array(z.string().max(64)).max(100).default([]),
});

export type HouseholdInput = z.input<typeof householdSchema>;
export type PreferencesInput = z.input<typeof preferencesSchema>;

export async function createHousehold(db: Database, userId: string, input: HouseholdInput) {
  const data = householdSchema.parse(input);
  return db.transaction(async (tx) => {
    const [h] = await tx
      .insert(households)
      .values({
        name: data.name,
        adults: data.adults,
        children: data.children,
        servings: data.servings ?? suggestedServings(data.adults, data.children),
        weeklyBudgetCents: Math.round(data.weeklyBudgetEuros * 100),
        mealSlots: data.mealSlots,
        planDays: data.planDays,
      })
      .returning();
    await tx.insert(householdMembers).values({ householdId: h.id, userId, role: "owner" });
    await tx.insert(householdPreferences).values({ householdId: h.id });
    await tx.update(users).set({ activeHouseholdId: h.id }).where(eq(users.id, userId));
    return h;
  });
}

export async function getHousehold(ctx: HouseholdCtx) {
  const h = await ctx.db.query.households.findFirst({ where: eq(households.id, ctx.householdId) });
  if (!h) throw notFound("Foyer");
  return h;
}

export async function updateHousehold(ctx: HouseholdCtx, input: HouseholdInput) {
  assertRole(ctx, "editor");
  const data = householdSchema.parse(input);
  const [h] = await ctx.db
    .update(households)
    .set({
      name: data.name,
      adults: data.adults,
      children: data.children,
      servings: data.servings ?? suggestedServings(data.adults, data.children),
      weeklyBudgetCents: Math.round(data.weeklyBudgetEuros * 100),
      mealSlots: data.mealSlots,
      planDays: data.planDays,
    })
    .where(eq(households.id, ctx.householdId))
    .returning();
  return h;
}

export async function markOnboarded(ctx: HouseholdCtx) {
  await ctx.db.update(households).set({ onboardedAt: new Date() }).where(eq(households.id, ctx.householdId));
}

export async function getPreferences(ctx: HouseholdCtx) {
  const [prefs, excluded] = await Promise.all([
    ctx.db.query.householdPreferences.findFirst({ where: eq(householdPreferences.householdId, ctx.householdId) }),
    ctx.db
      .select({ id: householdExcludedIngredients.ingredientId })
      .from(householdExcludedIngredients)
      .where(eq(householdExcludedIngredients.householdId, ctx.householdId)),
  ]);
  return {
    diets: (prefs?.diets ?? []) as z.infer<typeof preferencesSchema>["diets"],
    allergens: (prefs?.allergens ?? []) as z.infer<typeof preferencesSchema>["allergens"],
    maxPrepMinutes: prefs?.maxPrepMinutes ?? null,
    equipment: (prefs?.equipment ?? []) as z.infer<typeof preferencesSchema>["equipment"],
    excludedIngredientIds: excluded.map((e) => e.id),
  };
}

export async function updatePreferences(ctx: HouseholdCtx, input: PreferencesInput) {
  assertRole(ctx, "editor");
  const data = preferencesSchema.parse(input);
  await ctx.db.transaction(async (tx) => {
    await tx
      .insert(householdPreferences)
      .values({ householdId: ctx.householdId, diets: data.diets, allergens: data.allergens, maxPrepMinutes: data.maxPrepMinutes, equipment: data.equipment })
      .onConflictDoUpdate({
        target: householdPreferences.householdId,
        set: { diets: data.diets, allergens: data.allergens, maxPrepMinutes: data.maxPrepMinutes, equipment: data.equipment },
      });
    await tx.delete(householdExcludedIngredients).where(eq(householdExcludedIngredients.householdId, ctx.householdId));
    const ids = [...new Set(data.excludedIngredientIds)];
    if (ids.length) {
      const known = await tx.select({ id: ingredients.id }).from(ingredients);
      const knownSet = new Set(known.map((k) => k.id));
      const valid = ids.filter((id) => knownSet.has(id));
      if (valid.length) {
        await tx.insert(householdExcludedIngredients).values(valid.map((ingredientId) => ({ householdId: ctx.householdId, ingredientId })));
      }
    }
  });
}

export async function listMembers(ctx: HouseholdCtx) {
  return ctx.db
    .select({ id: householdMembers.id, userId: users.id, name: users.name, email: users.email, role: householdMembers.role, createdAt: householdMembers.createdAt })
    .from(householdMembers)
    .innerJoin(users, eq(users.id, householdMembers.userId))
    .where(eq(householdMembers.householdId, ctx.householdId))
    .orderBy(asc(householdMembers.createdAt));
}

export async function listPendingInvitations(ctx: HouseholdCtx) {
  return ctx.db
    .select({ id: householdInvitations.id, email: householdInvitations.email, role: householdInvitations.role, expiresAt: householdInvitations.expiresAt })
    .from(householdInvitations)
    .where(
      and(eq(householdInvitations.householdId, ctx.householdId), isNull(householdInvitations.acceptedAt), gt(householdInvitations.expiresAt, new Date())),
    );
}

export async function inviteMember(ctx: HouseholdCtx, emailInput: string, role: Exclude<Role, "owner">) {
  assertRole(ctx, "owner");
  const email = emailSchema.parse(emailInput);
  if (!["editor", "shopper"].includes(role)) throw new AppError("Rôle invalide.");
  const pending = await listPendingInvitations(ctx);
  if (pending.some((p) => p.email === email)) throw new AppError("Une invitation est déjà en attente pour cette adresse.", "conflict");
  const members = await listMembers(ctx);
  if (members.some((m) => m.email === email)) throw new AppError("Cette personne fait déjà partie du foyer.", "conflict");
  await assertCanAddMember(ctx.db, ctx.householdId, pending.length);

  const token = randomToken();
  await ctx.db.insert(householdInvitations).values({
    householdId: ctx.householdId,
    email,
    role,
    tokenHash: sha256(token),
    invitedByUserId: ctx.userId,
    expiresAt: new Date(Date.now() + INVITATION_DAYS * 86_400_000),
  });
  const [household, inviter] = await Promise.all([getHousehold(ctx), ctx.db.query.users.findFirst({ where: eq(users.id, ctx.userId) })]);
  const url = appUrl(`/invitation/${token}`);
  const { delivered } = await sendEmail({
    to: email,
    subject: `${inviter?.name ?? "Un proche"} vous invite à rejoindre « ${household.name} » sur Menus Malin`,
    text: `Bonjour,\n\n${inviter?.name ?? "Un membre"} vous invite à partager les menus et la liste de courses du foyer « ${household.name} ».\n\nAcceptez l'invitation (valable ${INVITATION_DAYS} jours) : ${url}\n\nL'équipe Menus Malin`,
  });
  return { url, delivered };
}

export async function revokeInvitation(ctx: HouseholdCtx, invitationId: string) {
  assertRole(ctx, "owner");
  const res = await ctx.db
    .delete(householdInvitations)
    .where(and(eq(householdInvitations.id, invitationId), eq(householdInvitations.householdId, ctx.householdId)))
    .returning({ id: householdInvitations.id });
  if (res.length === 0) throw notFound("Invitation");
}

export async function getInvitation(db: Database, token: string) {
  const inv = await db.query.householdInvitations.findFirst({
    where: and(eq(householdInvitations.tokenHash, sha256(token)), isNull(householdInvitations.acceptedAt), gt(householdInvitations.expiresAt, new Date())),
  });
  if (!inv) return null;
  const h = await db.query.households.findFirst({ where: eq(households.id, inv.householdId), columns: { name: true } });
  return { ...inv, householdName: h?.name ?? "Foyer" };
}

export async function acceptInvitation(db: Database, user: { id: string; email: string }, token: string) {
  return db.transaction(async (tx) => {
    const inv = await tx.query.householdInvitations.findFirst({
      where: and(eq(householdInvitations.tokenHash, sha256(token)), isNull(householdInvitations.acceptedAt), gt(householdInvitations.expiresAt, new Date())),
    });
    if (!inv) throw new AppError("Cette invitation n'est plus valable.");
    if (inv.email !== user.email) {
      throw new AppError(`Cette invitation a été envoyée à ${inv.email}. Connectez-vous avec cette adresse pour l'accepter.`, "forbidden");
    }
    const existing = await tx.query.householdMembers.findFirst({
      where: and(eq(householdMembers.householdId, inv.householdId), eq(householdMembers.userId, user.id)),
    });
    if (!existing) await tx.insert(householdMembers).values({ householdId: inv.householdId, userId: user.id, role: inv.role });
    await tx.update(householdInvitations).set({ acceptedAt: new Date() }).where(eq(householdInvitations.id, inv.id));
    await tx.update(users).set({ activeHouseholdId: inv.householdId }).where(eq(users.id, user.id));
    return inv.householdId;
  });
}

export async function updateMemberRole(ctx: HouseholdCtx, memberId: string, role: Exclude<Role, "owner">) {
  assertRole(ctx, "owner");
  if (!["editor", "shopper"].includes(role)) throw new AppError("Rôle invalide.");
  const m = await ctx.db.query.householdMembers.findFirst({
    where: and(eq(householdMembers.id, memberId), eq(householdMembers.householdId, ctx.householdId)),
  });
  if (!m) throw notFound("Membre");
  if (m.role === "owner") throw new AppError("Le rôle du responsable du foyer ne peut pas être modifié.");
  await ctx.db.update(householdMembers).set({ role }).where(eq(householdMembers.id, m.id));
}

export async function removeMember(ctx: HouseholdCtx, memberId: string) {
  const m = await ctx.db.query.householdMembers.findFirst({
    where: and(eq(householdMembers.id, memberId), eq(householdMembers.householdId, ctx.householdId)),
  });
  if (!m) throw notFound("Membre");
  const isSelf = m.userId === ctx.userId;
  if (!isSelf) assertRole(ctx, "owner");
  if (m.role === "owner") throw new AppError("Le responsable du foyer ne peut pas quitter le foyer.");
  await ctx.db.delete(householdMembers).where(eq(householdMembers.id, m.id));
  await ctx.db.update(users).set({ activeHouseholdId: null }).where(and(eq(users.id, m.userId), eq(users.activeHouseholdId, ctx.householdId)));
}

export async function listUserHouseholds(db: Database, userId: string) {
  return db
    .select({ id: households.id, name: households.name, role: householdMembers.role })
    .from(householdMembers)
    .innerJoin(households, eq(households.id, householdMembers.householdId))
    .where(eq(householdMembers.userId, userId))
    .orderBy(asc(householdMembers.createdAt));
}

export async function switchHousehold(db: Database, userId: string, householdId: string) {
  const m = await db.query.householdMembers.findFirst({
    where: and(eq(householdMembers.userId, userId), eq(householdMembers.householdId, householdId)),
  });
  if (!m) throw notFound("Foyer");
  await db.update(users).set({ activeHouseholdId: householdId }).where(eq(users.id, userId));
}

export async function memberCount(db: Database, householdId: string): Promise<number> {
  const [{ value }] = await db.select({ value: count() }).from(householdMembers).where(eq(householdMembers.householdId, householdId));
  return value;
}
