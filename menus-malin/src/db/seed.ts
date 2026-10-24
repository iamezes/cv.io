import { inArray } from "drizzle-orm";
import { SEED_INGREDIENTS, SEED_SUBSTITUTIONS } from "@/data/ingredients";
import { SEED_RECIPES } from "@/data/recipes";
import { toBase } from "@/lib/domain/units";
import { DEFAULT_SETTINGS, PREMIUM_PLAN_ID } from "@/lib/server/entitlements-config";
import type { Database } from "./index";
import * as s from "./schema";

/** Vérifie la cohérence du catalogue avant insertion (unités convertibles, ingrédients connus). */
export function validateCatalog(): string[] {
  const errors: string[] = [];
  const byId = new Map(SEED_INGREDIENTS.map((i) => [i.id, i]));
  if (byId.size !== SEED_INGREDIENTS.length) errors.push("Identifiants d'ingrédients en double");
  const recipeIds = new Set<string>();
  for (const r of SEED_RECIPES) {
    if (recipeIds.has(r.id)) errors.push(`Recette en double : ${r.id}`);
    recipeIds.add(r.id);
    if (r.steps.length === 0) errors.push(`${r.id} : aucune étape`);
    for (const [ingredientId, quantity, unit] of r.ingredients) {
      const ing = byId.get(ingredientId);
      if (!ing) {
        errors.push(`${r.id} : ingrédient inconnu ${ingredientId}`);
        continue;
      }
      if (quantity !== null && toBase(quantity, unit, { ...ing, gramsPerPiece: ing.gramsPerPiece ?? null, densityGPerMl: ing.densityGPerMl ?? null }) === null) {
        errors.push(`${r.id} : unité ${unit} non convertible pour ${ingredientId}`);
      }
    }
  }
  for (const sub of SEED_SUBSTITUTIONS) {
    if (!byId.has(sub.from) || !byId.has(sub.to)) errors.push(`Substitution invalide ${sub.from} → ${sub.to}`);
  }
  return errors;
}

export async function seedCatalog(db: Database): Promise<void> {
  const errors = validateCatalog();
  if (errors.length) throw new Error(`Catalogue invalide :\n${errors.join("\n")}`);

  await db.transaction(async (tx) => {
    for (const i of SEED_INGREDIENTS) {
      const values = {
        id: i.id,
        name: i.name,
        aisle: i.aisle,
        baseUnit: i.baseUnit,
        gramsPerPiece: i.gramsPerPiece ?? null,
        densityGPerMl: i.densityGPerMl ?? null,
        packSize: i.packSize ?? null,
        pieceName: i.pieceName ?? null,
        tags: i.tags ?? [],
        allergens: i.allergens ?? [],
        synonyms: i.synonyms ?? [],
        isStaple: i.isStaple ?? false,
        shelfLifeDays: i.shelfLifeDays ?? null,
      };
      const { id: _id, ...update } = values;
      await tx.insert(s.ingredients).values(values).onConflictDoUpdate({ target: s.ingredients.id, set: update });
      // Les estimations par défaut ne sont pas écrasées si un administrateur les a modifiées.
      await tx
        .insert(s.ingredientPrices)
        .values({ ingredientId: i.id, householdId: null, priceCents: i.price[0], perQuantity: i.price[1], source: "estimation" })
        .onConflictDoNothing();
    }

    await tx.delete(s.ingredientSubstitutions);
    await tx.insert(s.ingredientSubstitutions).values(
      SEED_SUBSTITUTIONS.map((x) => ({ fromIngredientId: x.from, toIngredientId: x.to, ratio: x.ratio, note: x.note ?? null })),
    );

    const ids = SEED_RECIPES.map((r) => r.id);
    for (const r of SEED_RECIPES) {
      const values = {
        id: r.id,
        householdId: null,
        title: r.title,
        description: r.description,
        servings: r.servings,
        prepMinutes: r.prepMinutes,
        cookMinutes: r.cookMinutes,
        difficulty: r.difficulty,
        mealSlots: r.mealSlots,
        equipment: r.equipment,
        mainCategory: r.mainCategory,
        tags: r.tags,
        emoji: r.emoji,
        isPublished: true,
      };
      const { id: _id, ...update } = values;
      await tx.insert(s.recipes).values(values).onConflictDoUpdate({ target: s.recipes.id, set: update });
    }
    await tx.delete(s.recipeIngredients).where(inArray(s.recipeIngredients.recipeId, ids));
    await tx.delete(s.recipeSteps).where(inArray(s.recipeSteps.recipeId, ids));
    await tx.insert(s.recipeIngredients).values(
      SEED_RECIPES.flatMap((r) =>
        r.ingredients.map(([ingredientId, quantity, unit, opt, note], position) => ({
          recipeId: r.id,
          ingredientId,
          quantity,
          unit,
          optional: opt === "opt",
          note: note ?? null,
          position,
        })),
      ),
    );
    await tx.insert(s.recipeSteps).values(
      SEED_RECIPES.flatMap((r) => r.steps.map((text, position) => ({ recipeId: r.id, position, text }))),
    );

    await tx
      .insert(s.billingPlans)
      .values({ id: PREMIUM_PLAN_ID, name: "Premium", priceCents: 599, currency: "eur", interval: "month" })
      .onConflictDoNothing();
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      await tx.insert(s.appSettings).values({ key, value }).onConflictDoNothing();
    }
  });

  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (adminEmails.length) {
    await db.update(s.users).set({ isAdmin: true }).where(inArray(s.users.email, adminEmails));
  }
}
