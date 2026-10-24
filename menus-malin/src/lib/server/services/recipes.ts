import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { recipeIngredients, recipeSteps, recipes } from "@/db/schema";
import { EQUIPMENT, MEAL_SLOTS, UNITS } from "@/lib/domain/types";
import { toBase } from "@/lib/domain/units";
import { type HouseholdCtx, assertRole } from "../access";
import { AppError, notFound } from "../errors";
import { randomToken } from "../tokens";
import { loadIngredients } from "./catalog";
import { getEntitlements } from "./entitlements";

export const customRecipeSchema = z.object({
  title: z.string().trim().min(2, "Donnez un titre à la recette.").max(80),
  description: z.string().trim().max(300).default(""),
  servings: z.coerce.number().int().min(1).max(20),
  prepMinutes: z.coerce.number().int().min(0).max(600),
  cookMinutes: z.coerce.number().int().min(0).max(600),
  mealSlots: z.array(z.enum(MEAL_SLOTS)).min(1, "Choisissez au moins un moment de repas."),
  equipment: z.array(z.enum(EQUIPMENT)).default([]),
  mainCategory: z.string().trim().min(1).max(30).default("maison"),
  ingredients: z
    .array(
      z.object({
        ingredientId: z.string().min(1).max(64),
        quantity: z.coerce.number().positive().max(100_000).nullable(),
        unit: z.enum(UNITS),
        optional: z.boolean().default(false),
      }),
    )
    .min(1, "Ajoutez au moins un ingrédient.")
    .max(40),
  steps: z.array(z.string().trim().min(1).max(600)).min(1, "Ajoutez au moins une étape.").max(20),
});

/** Recette privée d'un foyer (fonction Premium). Les unités sont vérifiées comme pour le catalogue. */
export async function createCustomRecipe(ctx: HouseholdCtx, input: z.input<typeof customRecipeSchema>) {
  assertRole(ctx, "editor");
  const ent = await getEntitlements(ctx.db, ctx.householdId);
  if (!ent.customRecipes) throw new AppError("Les recettes personnelles font partie de l'offre Premium.", "limit");
  const data = customRecipeSchema.parse(input);
  const ingredients = await loadIngredients(ctx.db);
  for (const l of data.ingredients) {
    const ing = ingredients.get(l.ingredientId);
    if (!ing) throw new AppError("Ingrédient inconnu.");
    if (l.quantity !== null && toBase(l.quantity, l.unit, ing) === null) throw new AppError(`Unité non compatible avec « ${ing.name} ».`);
  }
  const id = `maison-${randomToken(9)}`;
  await ctx.db.transaction(async (tx) => {
    await tx.insert(recipes).values({
      id,
      householdId: ctx.householdId,
      title: data.title,
      description: data.description,
      servings: data.servings,
      prepMinutes: data.prepMinutes,
      cookMinutes: data.cookMinutes,
      mealSlots: data.mealSlots,
      equipment: data.equipment,
      mainCategory: data.mainCategory,
      emoji: "🏠",
      tags: ["maison"],
    });
    await tx.insert(recipeIngredients).values(data.ingredients.map((l, position) => ({ ...l, recipeId: id, position })));
    await tx.insert(recipeSteps).values(data.steps.map((text, position) => ({ recipeId: id, text, position })));
  });
  return id;
}

export async function deleteCustomRecipe(ctx: HouseholdCtx, recipeId: string) {
  assertRole(ctx, "editor");
  const res = await ctx.db
    .update(recipes)
    .set({ isPublished: false })
    .where(and(eq(recipes.id, recipeId), eq(recipes.householdId, ctx.householdId)))
    .returning({ id: recipes.id });
  if (res.length === 0) throw notFound("Recette");
}
