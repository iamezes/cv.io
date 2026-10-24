import type { IngredientInfo, MealSubstitution, RecipeIngredientLine } from "./types";
import { toBase } from "./units";

export const MIN_SERVINGS = 1;
export const MAX_SERVINGS = 20;

/** Coefficient d'ajustement d'une recette vers un nombre de portions. */
export function scaleFactor(recipeServings: number, targetServings: number): number {
  if (!Number.isFinite(recipeServings) || recipeServings <= 0) throw new Error("Nombre de portions de la recette invalide");
  if (!Number.isFinite(targetServings) || targetServings <= 0) throw new Error("Nombre de portions demandé invalide");
  return targetServings / recipeServings;
}

/** Ajuste les lignes d'une recette au nombre de portions demandé (unités d'origine conservées). */
export function scaleIngredients(
  lines: RecipeIngredientLine[],
  recipeServings: number,
  targetServings: number,
): RecipeIngredientLine[] {
  const factor = scaleFactor(recipeServings, targetServings);
  return lines.map((line) => ({
    ...line,
    quantity: line.quantity === null ? null : roundTo(line.quantity * factor, 3),
  }));
}

/**
 * Portions suggérées pour un foyer : un enfant compte pour environ trois quarts de portion,
 * arrondi à l’unité supérieure. L’utilisateur peut toujours modifier ce nombre.
 */
export function suggestedServings(adults: number, children: number): number {
  const total = Math.max(0, adults) + Math.max(0, children) * 0.75;
  return Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, Math.ceil(total)));
}

export interface BaseNeed {
  ingredientId: string;
  quantityBase: number;
}

export interface UnconvertibleNeed {
  ingredientId: string;
  quantity: number;
  unit: RecipeIngredientLine["unit"];
}

/**
 * Calcule les besoins d'un repas en unité de base, après ajustement des portions et
 * application des substitutions. Les lignes « selon votre goût » sont renvoyées à part.
 */
export function mealNeeds(
  lines: RecipeIngredientLine[],
  recipeServings: number,
  servings: number,
  ingredients: Map<string, IngredientInfo>,
  options: { substitutions?: MealSubstitution[]; skipIngredientIds?: Set<string> } = {},
): { needs: BaseNeed[]; toTaste: string[]; unconvertible: UnconvertibleNeed[] } {
  const factor = scaleFactor(recipeServings, servings);
  const subs = new Map((options.substitutions ?? []).map((s) => [s.fromIngredientId, s]));
  const needs: BaseNeed[] = [];
  const toTaste: string[] = [];
  const unconvertible: UnconvertibleNeed[] = [];

  for (const line of lines) {
    if (options.skipIngredientIds?.has(line.ingredientId)) continue;
    const ingredient = ingredients.get(line.ingredientId);
    if (!ingredient) continue;
    const sub = subs.get(line.ingredientId);

    if (line.quantity === null) {
      toTaste.push(sub ? sub.toIngredientId : line.ingredientId);
      continue;
    }
    const base = toBase(line.quantity * factor, line.unit, ingredient);
    if (base === null) {
      unconvertible.push({ ingredientId: line.ingredientId, quantity: line.quantity * factor, unit: line.unit });
      continue;
    }
    if (sub) {
      const target = ingredients.get(sub.toIngredientId);
      if (!target) continue;
      // Le ratio est défini entre unités de base des deux ingrédients.
      needs.push({ ingredientId: sub.toIngredientId, quantityBase: roundTo(base * sub.ratio, 3) });
    } else {
      needs.push({ ingredientId: line.ingredientId, quantityBase: roundTo(base, 3) });
    }
  }
  return { needs, toTaste, unconvertible };
}

export function sumNeeds(lists: BaseNeed[][]): Map<string, number> {
  const total = new Map<string, number>();
  for (const list of lists) {
    for (const n of list) total.set(n.ingredientId, roundTo((total.get(n.ingredientId) ?? 0) + n.quantityBase, 3));
  }
  return total;
}

export function roundTo(value: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}
