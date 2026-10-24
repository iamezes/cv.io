import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { ingredientPrices, mealPlans } from "@/db/schema";
import { UNITS } from "@/lib/domain/types";
import { toBase } from "@/lib/domain/units";
import { type HouseholdCtx, assertRole } from "../access";
import { AppError } from "../errors";
import { loadIngredients } from "./catalog";
import { refreshPlan } from "./plans";

export const priceSchema = z.object({
  ingredientId: z.string().min(1).max(64),
  priceEuros: z.coerce.number({ message: "Prix invalide." }).min(0, "Prix invalide.").max(500, "Prix trop élevé."),
  quantity: z.coerce.number({ message: "Quantité invalide." }).positive("Quantité invalide.").max(100_000),
  unit: z.enum(UNITS),
});

/** Enregistre le prix constaté par le foyer (remplace l'estimation pour ce foyer uniquement). */
export async function setHouseholdPrice(ctx: HouseholdCtx, input: z.input<typeof priceSchema>) {
  assertRole(ctx, "shopper");
  const data = priceSchema.parse(input);
  const ing = (await loadIngredients(ctx.db)).get(data.ingredientId);
  if (!ing) throw new AppError("Aliment inconnu.");
  const perQuantity = toBase(data.quantity, data.unit, ing);
  if (perQuantity === null) throw new AppError(`Unité non compatible avec « ${ing.name} ».`);
  const values = {
    ingredientId: ing.id,
    householdId: ctx.householdId,
    priceCents: Math.round(data.priceEuros * 100),
    perQuantity,
    source: "foyer" as const,
    updatedByUserId: ctx.userId,
  };
  await ctx.db
    .insert(ingredientPrices)
    .values(values)
    .onConflictDoUpdate({ target: [ingredientPrices.ingredientId, ingredientPrices.householdId], set: values });
  await refreshActivePlan(ctx);
}

export async function resetHouseholdPrice(ctx: HouseholdCtx, ingredientId: string) {
  assertRole(ctx, "shopper");
  await ctx.db.delete(ingredientPrices).where(and(eq(ingredientPrices.ingredientId, ingredientId), eq(ingredientPrices.householdId, ctx.householdId)));
  await refreshActivePlan(ctx);
}

async function refreshActivePlan(ctx: HouseholdCtx) {
  const plan = await ctx.db.query.mealPlans.findFirst({
    where: and(eq(mealPlans.householdId, ctx.householdId), eq(mealPlans.status, "active")),
  });
  if (plan) await refreshPlan(ctx, plan.id);
}
