import { describe, expect, it } from "vitest";
import { checkIngredient, checkRecipe, filterRecipes } from "@/lib/domain/exclusions";
import { generatePlan } from "@/lib/domain/planner";
import type { ExclusionRules } from "@/lib/domain/types";
import { INGREDIENT_MAP, NO_RULES, PRICES, RECIPES, RECIPE_MAP } from "./fixtures";

const rules = (r: Partial<ExclusionRules>): ExclusionRules => ({ ...NO_RULES, ...r });

describe("exclusions alimentaires", () => {
  it("applique les régimes via les étiquettes d'ingrédients", () => {
    expect(checkIngredient(INGREDIENT_MAP.get("boeuf")!, rules({ diets: ["vegetarien"] }))).toHaveLength(1);
    expect(checkIngredient(INGREDIENT_MAP.get("saumon")!, rules({ diets: ["vegetarien"] }))).toHaveLength(1);
    expect(checkIngredient(INGREDIENT_MAP.get("saumon")!, rules({ diets: ["pescetarien"] }))).toHaveLength(0);
    expect(checkIngredient(INGREDIENT_MAP.get("oeuf")!, rules({ diets: ["vegetarien"] }))).toHaveLength(0);
    expect(checkIngredient(INGREDIENT_MAP.get("oeuf")!, rules({ diets: ["vegan"] }))).toHaveLength(1);
    expect(checkIngredient(INGREDIENT_MAP.get("lardons")!, rules({ diets: ["sans_porc"] }))).toHaveLength(1);
    expect(checkIngredient(INGREDIENT_MAP.get("pates")!, rules({ diets: ["sans_gluten"] }))).toHaveLength(1);
    expect(checkIngredient(INGREDIENT_MAP.get("lait")!, rules({ diets: ["sans_lactose"] }))).toHaveLength(1);
  });

  it("applique les allergies, y compris quand l'allergène est déduit d'une étiquette", () => {
    expect(checkIngredient(INGREDIENT_MAP.get("noix")!, rules({ allergens: ["fruits_a_coque"] }))).toHaveLength(1);
    expect(checkIngredient(INGREDIENT_MAP.get("parmesan")!, rules({ allergens: ["lait"] }))).toHaveLength(1);
    // Œuf : allergène déclaré ET étiquette
    expect(checkIngredient(INGREDIENT_MAP.get("oeuf")!, rules({ allergens: ["oeufs"] }))[0].kind).toBe("allergen");
  });

  it("applique les aliments refusés", () => {
    const r = checkIngredient(INGREDIENT_MAP.get("oignon")!, rules({ excludedIngredientIds: ["oignon"] }));
    expect(r).toEqual([{ kind: "refused", ingredientId: "oignon" }]);
  });

  it("exclut une recette si un ingrédient obligatoire est interdit", () => {
    const carbo = RECIPE_MAP.get("carbo")!;
    expect(checkRecipe(carbo, INGREDIENT_MAP, rules({ diets: ["sans_porc"] })).allowed).toBe(false);
    expect(checkRecipe(carbo, INGREDIENT_MAP, rules({ allergens: ["lait"] })).allowed).toBe(false);
  });

  it("retire un ingrédient facultatif interdit sans exclure la recette", () => {
    const bolo = RECIPE_MAP.get("bolo")!;
    const r = checkRecipe(bolo, INGREDIENT_MAP, rules({ allergens: ["lait"] }));
    expect(r.allowed).toBe(true);
    expect(r.removedOptional).toEqual(["parmesan"]);
  });

  it("exclut par prudence une recette contenant un ingrédient inconnu", () => {
    const r = checkRecipe({ ingredients: [{ ingredientId: "mystere", quantity: 1, unit: "g" }] }, INGREDIENT_MAP, NO_RULES);
    expect(r.allowed).toBe(false);
  });

  it("filtre aussi par temps de préparation et équipement", () => {
    const { allowed, rejected } = filterRecipes(RECIPES, INGREDIENT_MAP, {
      rules: NO_RULES,
      maxPrepMinutes: 45,
      equipment: ["plaques"],
    });
    const ids = allowed.map((a) => a.recipe.id);
    expect(ids).not.toContain("gratin"); // 90 min et four
    expect(ids).not.toContain("saumon-riz"); // four
    expect(rejected.find((r) => r.recipe.id === "gratin")!.reason).toBe("temps");
    expect(rejected.find((r) => r.recipe.id === "saumon-riz")!.reason).toBe("equipement");
  });

  it("le planificateur ne propose jamais une recette exclue, quel que soit le budget ou la suggestion externe", () => {
    const constraints = { rules: rules({ diets: ["vegetarien"], allergens: ["lait"] }) };
    for (const seed of [1, 2, 3, 42, 99]) {
      for (const budgetCents of [null, 0, 5000]) {
        const plan = generatePlan({
          startDate: "2026-11-02",
          days: 5,
          slots: ["diner"],
          servings: 4,
          budgetCents,
          recipes: RECIPES,
          ingredients: INGREDIENT_MAP,
          pantry: [],
          prices: PRICES,
          constraints,
          seed,
          // Une « IA » qui suggère des recettes interdites ne doit avoir aucun effet.
          preferredOrder: ["bolo", "carbo", "saumon-riz", "gratin"],
          // Un repas verrouillé devenu incompatible est libéré.
          locked: [{ date: "2026-11-02", slot: "diner", recipeId: "carbo", servings: 4 }],
        });
        for (const meal of plan.meals) {
          const recipe = RECIPE_MAP.get(meal.recipeId)!;
          const check = checkRecipe(recipe, INGREDIENT_MAP, constraints.rules);
          expect(check.allowed).toBe(true);
          // Les facultatifs interdits sont bien retirés
          expect(meal.removedOptional).toEqual(check.removedOptional);
        }
        expect(plan.meals.map((m) => m.recipeId)).not.toContain("carbo");
        expect(plan.warnings.join(" ")).toContain("ne respecte plus vos préférences");
      }
    }
  });
});
