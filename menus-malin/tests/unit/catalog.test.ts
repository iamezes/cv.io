import { describe, expect, it } from "vitest";
import { SEED_INGREDIENTS, SEED_SUBSTITUTIONS } from "@/data/ingredients";
import { SEED_RECIPES } from "@/data/recipes";
import { validateCatalog } from "@/db/seed";
import { analyzeBudget } from "@/lib/domain/budget";
import { checkRecipe } from "@/lib/domain/exclusions";
import { generatePlan, type PlannerInput } from "@/lib/domain/planner";
import { buildShoppingList } from "@/lib/domain/shopping";
import type { IngredientInfo, PriceInfo, RecipeForPlanning } from "@/lib/domain/types";

const ingredients = new Map<string, IngredientInfo>(
  SEED_INGREDIENTS.map((i) => [
    i.id,
    { ...i, tags: i.tags ?? [], allergens: i.allergens ?? [], gramsPerPiece: i.gramsPerPiece ?? null, densityGPerMl: i.densityGPerMl ?? null, packSize: i.packSize ?? null },
  ]),
);
const prices = new Map<string, PriceInfo>(
  SEED_INGREDIENTS.map((i) => [i.id, { ingredientId: i.id, priceCents: i.price[0], perQuantity: i.price[1], source: "estimation" as const }]),
);
const recipes: RecipeForPlanning[] = SEED_RECIPES.map((r) => ({
  ...r,
  ingredients: r.ingredients.map(([ingredientId, quantity, unit, opt]) => ({ ingredientId, quantity, unit, optional: opt === "opt" })),
}));
const recipeMap = new Map(recipes.map((r) => [r.id, r]));
const substitutions = SEED_SUBSTITUTIONS.map((s) => ({ fromIngredientId: s.from, toIngredientId: s.to, ratio: s.ratio, note: s.note }));

const family: PlannerInput = {
  startDate: "2026-11-02",
  days: 7,
  slots: ["diner"],
  servings: 4,
  budgetCents: 6000,
  recipes,
  ingredients,
  pantry: [
    { ingredientId: "sel", quantity: 1, unit: "kg" },
    { ingredientId: "poivre", quantity: 50, unit: "g" },
    { ingredientId: "huile-tournesol", quantity: 1, unit: "l" },
    { ingredientId: "huile-olive", quantity: 50, unit: "cl" },
  ],
  prices,
  constraints: { rules: { diets: [], allergens: [], excludedIngredientIds: [] } },
  seed: 11,
  today: "2026-11-02",
};

describe("catalogue de recettes", () => {
  it("est cohérent : ingrédients connus et unités convertibles", () => {
    expect(validateCatalog()).toEqual([]);
    expect(SEED_RECIPES.length).toBeGreaterThanOrEqual(40);
  });

  it("propose une semaine de dîners pour 4 dans un budget de 60 €, avec une liste cohérente", () => {
    const plan = generatePlan(family);
    expect(plan.meals).toHaveLength(7);
    expect(plan.withinBudget).toBe(true);
    expect(new Set(plan.meals.map((m) => m.recipeId)).size).toBeGreaterThanOrEqual(6);
    const list = buildShoppingList(plan.meals, recipeMap, ingredients, family.pantry, prices);
    expect(list.totalCents).toBe(plan.estimatedCents);
    // Le sel et le poivre sont au placard : pas sur la liste
    expect(list.items.find((i) => i.ingredientId === "sel")).toBeUndefined();
    for (const item of list.items.filter((i) => i.kind === "achat")) {
      expect(item.quantity).toBeGreaterThan(0);
      expect(item.quantity + item.fromPantryQuantity).toBeGreaterThanOrEqual(item.neededQuantity - 1e-6);
    }
  });

  it("respecte un foyer végétarien sans gluten et allergique aux arachides", () => {
    const rules = { diets: ["vegetarien" as const, "sans_gluten" as const], allergens: ["arachides" as const], excludedIngredientIds: ["champignon"] };
    const plan = generatePlan({ ...family, days: 5, slots: ["dejeuner", "diner"], constraints: { rules }, budgetCents: 7000 });
    expect(plan.meals.length).toBe(10);
    for (const meal of plan.meals) {
      const recipe = recipeMap.get(meal.recipeId)!;
      expect(checkRecipe(recipe, ingredients, rules).allowed).toBe(true);
      const used = recipe.ingredients.filter((l) => !meal.removedOptional.includes(l.ingredientId)).map((l) => ingredients.get(l.ingredientId)!);
      expect(used.some((i) => i.tags.includes("gluten") || i.tags.includes("viande") || i.tags.includes("poisson"))).toBe(false);
      expect(used.some((i) => i.id === "champignon" || i.allergens.includes("arachides"))).toBe(false);
    }
  });

  it("explique un budget irréaliste avec un minimum chiffré et des pistes", () => {
    const input = { ...family, budgetCents: 1500 };
    const plan = generatePlan(input);
    expect(plan.withinBudget).toBe(false);
    const analysis = analyzeBudget(input, plan.meals, substitutions);
    expect(analysis.minimumCents).toBeGreaterThan(1500);
    expect(analysis.reasons.join(" ")).toMatch(/panier minimum/);
    expect(analysis.tips.length).toBeGreaterThan(0);
  });
});
