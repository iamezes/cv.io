import { describe, expect, it } from "vitest";
import { analyzeBudget, suggestSubstitutions } from "@/lib/domain/budget";
import { generatePlan, planPositions, rankReplacements, type PlannerInput } from "@/lib/domain/planner";
import { buildShoppingList } from "@/lib/domain/shopping";
import { INGREDIENT_MAP, NO_RULES, PRICES, RECIPES, RECIPE_MAP } from "./fixtures";

const base: PlannerInput = {
  startDate: "2026-11-02",
  days: 4,
  slots: ["diner"],
  servings: 4,
  budgetCents: null,
  recipes: RECIPES,
  ingredients: INGREDIENT_MAP,
  pantry: [],
  prices: PRICES,
  constraints: { rules: NO_RULES },
  seed: 1,
  today: "2026-11-02",
};

describe("planificateur", () => {
  it("génère un repas par créneau, de 3 à 7 jours", () => {
    expect(planPositions("2026-11-02", 3, ["dejeuner", "diner"])).toHaveLength(6);
    const plan = generatePlan({ ...base, days: 7, slots: ["dejeuner", "diner"] });
    expect(plan.meals).toHaveLength(14);
    expect(plan.meals[0]).toMatchObject({ date: "2026-11-02", slot: "dejeuner" });
    expect(plan.meals[13]).toMatchObject({ date: "2026-11-08", slot: "diner" });
    expect(() => generatePlan({ ...base, days: 2 })).toThrow();
    expect(() => generatePlan({ ...base, days: 8 })).toThrow();
  });

  it("est reproductible pour une même graine", () => {
    const a = generatePlan({ ...base, seed: 5 });
    const b = generatePlan({ ...base, seed: 5 });
    expect(a.meals).toEqual(b.meals);
  });

  it("ne répète pas une recette le même jour ni le lendemain", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const plan = generatePlan({ ...base, days: 7, slots: ["dejeuner", "diner"], seed });
      for (let i = 0; i < plan.meals.length; i++) {
        for (let j = i + 1; j < plan.meals.length; j++) {
          const a = plan.meals[i];
          const b = plan.meals[j];
          if (a.recipeId !== b.recipeId) continue;
          const gap = (Date.parse(b.date) - Date.parse(a.date)) / 86_400_000;
          expect(gap).toBeGreaterThan(1);
        }
      }
    }
  });

  it("respecte le budget quand c'est possible et le total correspond à la liste de courses", () => {
    const free = generatePlan({ ...base, budgetCents: null });
    const tight = generatePlan({ ...base, budgetCents: 1700 });
    expect(tight.estimatedCents).toBeLessThanOrEqual(1700);
    expect(tight.withinBudget).toBe(true);
    expect(tight.estimatedCents).toBeLessThanOrEqual(free.estimatedCents);

    const list = buildShoppingList(tight.meals, RECIPE_MAP, INGREDIENT_MAP, [], PRICES);
    expect(list.totalCents).toBe(tight.estimatedCents);
  });

  it("signale un budget impossible au lieu de le prétendre respecté", () => {
    const plan = generatePlan({ ...base, budgetCents: 100 });
    expect(plan.withinBudget).toBe(false);
    expect(plan.estimatedCents).toBeGreaterThan(100);
  });

  it("le budget porte sur le panier : le placard fait baisser le coût", () => {
    const empty = generatePlan({ ...base, seed: 3 });
    const withPantry = generatePlan({
      ...base,
      seed: 3,
      locked: empty.meals,
      pantry: [
        { ingredientId: "pates", quantity: 2, unit: "kg" },
        { ingredientId: "riz", quantity: 2, unit: "kg" },
        { ingredientId: "oignon", quantity: 1, unit: "kg" },
        { ingredientId: "oeuf", quantity: 12, unit: "pc" },
      ],
    });
    expect(withPantry.meals.map((m) => m.recipeId)).toEqual(empty.meals.map((m) => m.recipeId));
    expect(withPantry.estimatedCents).toBeLessThan(empty.estimatedCents);
  });

  it("privilégie les ingrédients du placard proches de leur date limite", () => {
    const plan = generatePlan({
      ...base,
      days: 3,
      pantry: [{ ingredientId: "saumon", quantity: 500, unit: "g", expiresOn: "2026-11-03" }],
    });
    const first = plan.meals.slice(0, 2).map((m) => m.recipeId);
    expect(first).toContain("saumon-riz");
  });

  it("conserve les repas verrouillés à leur place", () => {
    const plan = generatePlan({
      ...base,
      locked: [{ date: "2026-11-04", slot: "diner", recipeId: "saumon-riz", servings: 6 }],
      budgetCents: 0,
    });
    const meal = plan.meals.find((m) => m.date === "2026-11-04")!;
    expect(meal).toMatchObject({ recipeId: "saumon-riz", servings: 6, locked: true });
  });

  it("réutilise les ingrédients entre repas : le coût total est inférieur à la somme des repas isolés", () => {
    const plan = generatePlan({ ...base, days: 5 });
    const isolated = plan.meals.reduce(
      (sum, m) => sum + buildShoppingList([m], RECIPE_MAP, INGREDIENT_MAP, [], PRICES).totalCents,
      0,
    );
    expect(plan.estimatedCents).toBeLessThan(isolated);
  });

  it("classe les remplacements par effet sur le panier et n'inclut que des recettes autorisées", () => {
    const constraints = { rules: { ...NO_RULES, diets: ["sans_porc" as const] } };
    const plan = generatePlan({ ...base, constraints });
    const options = rankReplacements({ ...base, constraints }, plan.meals, 0);
    expect(options.length).toBeGreaterThan(0);
    expect(options.map((o) => o.recipeId)).not.toContain("carbo");
    for (let i = 1; i < options.length; i++) expect(options[i].deltaCents).toBeGreaterThanOrEqual(options[i - 1].deltaCents);
  });
});

describe("analyse du budget", () => {
  const subs = [
    { fromIngredientId: "boeuf", toIngredientId: "lentilles", ratio: 0.5, note: "Lentilles cuites dans la sauce" },
    { fromIngredientId: "saumon", toIngredientId: "oeuf", ratio: 0.02 },
    { fromIngredientId: "parmesan", toIngredientId: "noix", ratio: 1 },
  ];

  it("explique un budget trop faible et propose des solutions moins chères", () => {
    const input = { ...base, budgetCents: 500 };
    const meals = [
      { date: "2026-11-02", slot: "diner" as const, recipeId: "bolo", servings: 4, locked: false, removedOptional: [] },
      { date: "2026-11-03", slot: "diner" as const, recipeId: "saumon-riz", servings: 4, locked: false, removedOptional: [] },
    ];
    const analysis = analyzeBudget(input, meals, subs);
    expect(analysis.withinBudget).toBe(false);
    expect(analysis.overByCents).toBe(analysis.estimatedCents - 500);
    expect(analysis.reasons[0]).toContain("dépasse votre budget");
    expect(analysis.minimumCents).toBeLessThanOrEqual(analysis.estimatedCents);
    expect(analysis.substitutions.map((s) => s.fromIngredientId)).toContain("boeuf");
    expect(analysis.substitutions.every((s) => s.savingCents > 0)).toBe(true);
    expect(analysis.cheaperRecipes.length).toBeGreaterThan(0);
    expect(analysis.cheaperRecipes.map((r) => r.recipeId)).not.toContain("bolo");
  });

  it("ne propose jamais une substitution vers un ingrédient exclu", () => {
    const meals = [{ date: "2026-11-02", slot: "diner" as const, recipeId: "saumon-riz", servings: 4, locked: false, removedOptional: [] }];
    const allowed = suggestSubstitutions({ ...base }, meals, subs);
    expect(allowed.map((s) => s.toIngredientId)).toContain("oeuf");
    const vegan = suggestSubstitutions({ ...base, constraints: { rules: { ...NO_RULES, allergens: ["oeufs"] } } }, meals, subs);
    expect(vegan.map((s) => s.toIngredientId)).not.toContain("oeuf");
  });
});
