import { type Basket, computeBasket, formatEuros } from "./basket";
import { DIET_LABELS, filterRecipes, isIngredientAllowed } from "./exclusions";
import { basketForMeals, buildContext, generatePlan, type PlannedMeal, type PlannerInput, needsForMeal } from "./planner";
import { sumNeeds } from "./portions";
import type { Substitution } from "./types";

export interface SubstitutionSuggestion {
  fromIngredientId: string;
  toIngredientId: string;
  fromName: string;
  toName: string;
  ratio: number;
  savingCents: number;
  recipeIds: string[];
  note?: string | null;
}

export interface CheaperRecipe {
  recipeId: string;
  title: string;
  costPerServingCents: number;
}

export interface BudgetAnalysis {
  budgetCents: number;
  estimatedCents: number;
  withinBudget: boolean;
  overByCents: number;
  /** Panier le moins cher trouvé avec les mêmes critères (estimation). */
  minimumCents: number;
  pantryValueUsedCents: number;
  reasons: string[];
  substitutions: SubstitutionSuggestion[];
  cheaperRecipes: CheaperRecipe[];
  /** Pistes générales : réduire le nombre de jours, etc. */
  tips: string[];
}

/**
 * Explique un dépassement de budget et propose des solutions vérifiées :
 * substitutions autorisées par les exclusions du foyer et recettes moins chères.
 */
export function analyzeBudget(
  input: PlannerInput,
  meals: PlannedMeal[],
  substitutions: Substitution[],
): BudgetAnalysis {
  const recipesById = new Map(input.recipes.map((r) => [r.id, r]));
  const ctx = buildContext(input);
  const basket = basketForMeals(meals, recipesById, ctx.ingredients, ctx.available, ctx.prices);
  const budgetCents = input.budgetCents ?? 0;
  const estimatedCents = basket.totalCents;

  // Plan le moins cher possible avec les mêmes contraintes (budget nul = minimisation pure).
  const cheapest = generatePlan({
    ...input,
    budgetCents: 0,
    favorites: undefined,
    recentRecipeIds: undefined,
    preferredOrder: undefined,
    seed: 7,
  });
  const minimumCents = Math.min(cheapest.estimatedCents, estimatedCents);

  const reasons: string[] = [];
  const tips: string[] = [];
  const mealCount = meals.length;
  const servings = input.servings;

  if (estimatedCents > budgetCents) {
    reasons.push(
      `Le panier estimé (${formatEuros(estimatedCents)}) dépasse votre budget de ${formatEuros(estimatedCents - budgetCents)} pour ${mealCount} repas de ${servings} portion${servings > 1 ? "s" : ""}.`,
    );
    if (minimumCents > budgetCents) {
      const perServing = Math.ceil(minimumCents / Math.max(1, mealCount * servings));
      reasons.push(
        `Même en choisissant les recettes les moins chères compatibles avec vos préférences, le panier minimum est estimé à ${formatEuros(minimumCents)} (environ ${formatEuros(perServing)} par portion).`,
      );
      tips.push("Réduisez le nombre de jours ou de repas planifiés, ou ajoutez au placard ce que vous avez déjà.");
    } else {
      reasons.push(
        `Un planning à ${formatEuros(minimumCents)} est possible : remplacez les repas les plus coûteux ou appliquez les substitutions proposées.`,
      );
    }
  }

  const rejectedByExclusion = cheapest.rejected.exclusion;
  if (rejectedByExclusion > 0 && input.constraints.rules.diets.length + input.constraints.rules.allergens.length > 0) {
    const labels = input.constraints.rules.diets.map((d) => DIET_LABELS[d].toLowerCase());
    reasons.push(
      `Vos exclusions${labels.length ? ` (${labels.join(", ")})` : ""} écartent ${rejectedByExclusion} recette${rejectedByExclusion > 1 ? "s" : ""} sur ${input.recipes.length}.`,
    );
  }
  if (cheapest.rejected.temps > 0) {
    tips.push(`Allonger le temps de préparation autorisé rendrait ${cheapest.rejected.temps} recette(s) supplémentaire(s) disponibles.`);
  }

  const expensive = basket.lines
    .filter((l) => (l.costCents ?? 0) > 0)
    .sort((a, b) => (b.costCents ?? 0) - (a.costCents ?? 0))
    .slice(0, 3);
  if (expensive.length > 0) {
    reasons.push(
      `Les achats les plus coûteux : ${expensive
        .map((l) => `${ctx.ingredients.get(l.ingredientId)?.name ?? "?"} (${formatEuros(l.costCents ?? 0)})`)
        .join(", ")}.`,
    );
  }
  if (basket.pantryValueUsedCents > 0) {
    reasons.push(`Votre placard couvre déjà environ ${formatEuros(basket.pantryValueUsedCents)} d'ingrédients.`);
  }

  return {
    budgetCents,
    estimatedCents,
    withinBudget: estimatedCents <= budgetCents,
    overByCents: Math.max(0, estimatedCents - budgetCents),
    minimumCents,
    pantryValueUsedCents: basket.pantryValueUsedCents,
    reasons,
    substitutions: suggestSubstitutions(input, meals, substitutions, basket),
    cheaperRecipes: cheaperRecipes(input, meals),
    tips,
  };
}

/** Substitutions moins chères, uniquement vers des ingrédients autorisés pour le foyer. */
export function suggestSubstitutions(
  input: Pick<PlannerInput, "recipes" | "ingredients" | "pantry" | "prices" | "constraints">,
  meals: PlannedMeal[],
  substitutions: Substitution[],
  basket?: Basket,
): SubstitutionSuggestion[] {
  const recipesById = new Map(input.recipes.map((r) => [r.id, r]));
  const ctx = buildContext({ ...input, today: undefined });
  const current = basket ?? basketForMeals(meals, recipesById, ctx.ingredients, ctx.available, ctx.prices);
  const out: SubstitutionSuggestion[] = [];

  for (const sub of substitutions) {
    const from = ctx.ingredients.get(sub.fromIngredientId);
    const to = ctx.ingredients.get(sub.toIngredientId);
    if (!from || !to || !isIngredientAllowed(to, input.constraints.rules)) continue;
    const affected = meals.filter((m) => {
      if (m.locked) return false;
      const r = recipesById.get(m.recipeId);
      return r?.ingredients.some((l) => l.ingredientId === sub.fromIngredientId && l.quantity !== null && !l.optional);
    });
    if (affected.length === 0) continue;
    const next = meals.map((m) =>
      affected.includes(m)
        ? { ...m, substitutions: [...(m.substitutions ?? []).filter((s) => s.fromIngredientId !== sub.fromIngredientId), { fromIngredientId: sub.fromIngredientId, toIngredientId: sub.toIngredientId, ratio: sub.ratio }] }
        : m,
    );
    const nextBasket = basketForMeals(next, recipesById, ctx.ingredients, ctx.available, ctx.prices);
    const saving = current.totalCents - nextBasket.totalCents;
    if (saving <= 0) continue;
    out.push({
      fromIngredientId: from.id,
      toIngredientId: to.id,
      fromName: from.name,
      toName: to.name,
      ratio: sub.ratio,
      savingCents: saving,
      recipeIds: [...new Set(affected.map((m) => m.recipeId))],
      note: sub.note,
    });
  }
  // Une seule suggestion par ingrédient d'origine : la plus économique.
  const best = new Map<string, SubstitutionSuggestion>();
  for (const s of out) {
    const prev = best.get(s.fromIngredientId);
    if (!prev || prev.savingCents < s.savingCents) best.set(s.fromIngredientId, s);
  }
  return [...best.values()].sort((a, b) => b.savingCents - a.savingCents).slice(0, 6);
}

/** Recettes autorisées les moins chères par portion (placard compris), absentes du planning. */
export function cheaperRecipes(input: PlannerInput, meals: PlannedMeal[], limit = 5): CheaperRecipe[] {
  const ctx = buildContext({ ...input, today: undefined });
  const inPlan = new Set(meals.map((m) => m.recipeId));
  const slots = new Set(meals.map((m) => m.slot));
  const { allowed } = filterRecipes(input.recipes, input.ingredients, input.constraints);
  const result: CheaperRecipe[] = [];
  for (const { recipe, removedOptional } of allowed) {
    if (inPlan.has(recipe.id)) continue;
    if (slots.size > 0 && !recipe.mealSlots.some((s) => slots.has(s))) continue;
    const needs = needsForMeal(recipe, { servings: input.servings }, ctx.ingredients, removedOptional);
    const basket = computeBasket(sumNeeds([needs]), ctx.available, ctx.ingredients, ctx.prices);
    result.push({
      recipeId: recipe.id,
      title: recipe.title,
      costPerServingCents: Math.round(basket.totalCents / input.servings),
    });
  }
  return result.sort((a, b) => a.costPerServingCents - b.costPerServingCents).slice(0, limit);
}
