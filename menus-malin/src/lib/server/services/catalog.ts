import { and, asc, eq, inArray, isNull, or } from "drizzle-orm";
import type { Database } from "@/db";
import { ingredientPrices, ingredientSubstitutions, ingredients, recipeIngredients, recipeSteps, recipes } from "@/db/schema";
import type { Aisle, Equipment, IngredientInfo, MealSlot, PriceInfo, RecipeForPlanning, Substitution, Unit } from "@/lib/domain/types";

export interface CatalogIngredient extends IngredientInfo {
  synonyms: string[];
  shelfLifeDays: number | null;
}

export interface CatalogRecipe extends RecipeForPlanning {
  description: string;
  emoji: string;
  difficulty: "facile" | "moyen" | "elabore";
  tags: string[];
  householdId: string | null;
  ingredients: (RecipeForPlanning["ingredients"][number] & { note: string | null })[];
}

export async function loadIngredients(db: Database): Promise<Map<string, CatalogIngredient>> {
  const rows = await db.select().from(ingredients).orderBy(asc(ingredients.name));
  return new Map(
    rows.map((r) => [
      r.id,
      {
        id: r.id,
        name: r.name,
        aisle: r.aisle as Aisle,
        baseUnit: r.baseUnit,
        gramsPerPiece: r.gramsPerPiece,
        densityGPerMl: r.densityGPerMl,
        packSize: r.packSize,
        pieceName: r.pieceName,
        tags: r.tags as IngredientInfo["tags"],
        allergens: r.allergens as IngredientInfo["allergens"],
        isStaple: r.isStaple,
        synonyms: r.synonyms,
        shelfLifeDays: r.shelfLifeDays,
      },
    ]),
  );
}

/** Recettes visibles par un foyer : catalogue publié + recettes privées du foyer. */
export async function loadRecipes(db: Database, householdId: string, ids?: string[]): Promise<CatalogRecipe[]> {
  // Par identifiants (repas déjà planifiés) : on inclut aussi les recettes retirées depuis.
  const visible = ids
    ? and(or(isNull(recipes.householdId), eq(recipes.householdId, householdId)), inArray(recipes.id, ids.length ? ids : ["__none__"]))
    : and(or(isNull(recipes.householdId), eq(recipes.householdId, householdId)), eq(recipes.isPublished, true));
  const rows = await db.select().from(recipes).where(visible).orderBy(asc(recipes.title));
  if (rows.length === 0) return [];
  const lines = await db
    .select()
    .from(recipeIngredients)
    .where(inArray(recipeIngredients.recipeId, rows.map((r) => r.id)))
    .orderBy(asc(recipeIngredients.position));
  const byRecipe = new Map<string, CatalogRecipe["ingredients"]>();
  for (const l of lines) {
    const list = byRecipe.get(l.recipeId) ?? [];
    list.push({ ingredientId: l.ingredientId, quantity: l.quantity, unit: l.unit as Unit, optional: l.optional, note: l.note });
    byRecipe.set(l.recipeId, list);
  }
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    emoji: r.emoji,
    difficulty: r.difficulty,
    tags: r.tags,
    householdId: r.householdId,
    servings: r.servings,
    prepMinutes: r.prepMinutes,
    cookMinutes: r.cookMinutes,
    equipment: r.equipment as Equipment[],
    mealSlots: r.mealSlots as MealSlot[],
    mainCategory: r.mainCategory,
    ingredients: byRecipe.get(r.id) ?? [],
  }));
}

export async function loadRecipeSteps(db: Database, recipeId: string): Promise<string[]> {
  const rows = await db.select().from(recipeSteps).where(eq(recipeSteps.recipeId, recipeId)).orderBy(asc(recipeSteps.position));
  return rows.map((r) => r.text);
}

/** Prix applicables à un foyer : estimations par défaut, remplacées par les prix saisis par le foyer. */
export async function loadPrices(db: Database, householdId: string): Promise<Map<string, PriceInfo & { updatedAt: Date }>> {
  const rows = await db
    .select()
    .from(ingredientPrices)
    .where(or(isNull(ingredientPrices.householdId), eq(ingredientPrices.householdId, householdId)));
  const map = new Map<string, PriceInfo & { updatedAt: Date }>();
  for (const r of rows.sort((a, b) => Number(a.householdId !== null) - Number(b.householdId !== null))) {
    map.set(r.ingredientId, {
      ingredientId: r.ingredientId,
      priceCents: r.priceCents,
      perQuantity: r.perQuantity,
      source: r.householdId ? "foyer" : "estimation",
      updatedAt: r.updatedAt,
    });
  }
  return map;
}

export async function loadSubstitutions(db: Database): Promise<Substitution[]> {
  const rows = await db.select().from(ingredientSubstitutions);
  return rows.map((r) => ({ fromIngredientId: r.fromIngredientId, toIngredientId: r.toIngredientId, ratio: r.ratio, note: r.note }));
}
