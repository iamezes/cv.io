import { type Basket, computeBasket, pantryAvailability } from "./basket";
import { mealNeeds, roundTo, sumNeeds, type BaseNeed, type UnconvertibleNeed } from "./portions";
import type {
  Aisle,
  IngredientInfo,
  MealSubstitution,
  PantryStock,
  PriceInfo,
  RecipeForPlanning,
  Unit,
} from "./types";
import { AISLES } from "./types";
import { fromBase, toBase } from "./units";

export const AISLE_LABELS: Record<Aisle, string> = {
  fruits_legumes: "Fruits et légumes",
  boucherie: "Boucherie, volaille",
  poissonnerie: "Poissonnerie",
  cremerie: "Crèmerie, œufs",
  boulangerie: "Boulangerie",
  epicerie_salee: "Épicerie salée",
  epicerie_sucree: "Épicerie sucrée",
  conserves: "Conserves",
  surgeles: "Surgelés",
  condiments: "Condiments, épices",
  boissons: "Boissons",
  hygiene_maison: "Maison",
  autre: "Autres",
};

export interface MealForList {
  recipeId: string;
  servings: number;
  substitutions?: MealSubstitution[];
  removedOptional?: string[];
  cooked?: boolean;
}

export interface ComputedListItem {
  ingredientId: string;
  label: string;
  aisle: Aisle;
  /** Quantité à acheter (unité de base, arrondie au conditionnement). */
  quantity: number;
  unit: Unit;
  neededQuantity: number;
  fromPantryQuantity: number;
  packs: number | null;
  estimatedCostCents: number | null;
  /** Ligne « à vérifier » : quantité non mesurable ou unité non convertible. */
  kind: "achat" | "a_verifier";
  note?: string;
}

export interface ComputedList {
  items: ComputedListItem[];
  basket: Basket;
  totalCents: number;
}

/**
 * Construit la liste de courses d'un planning : regroupe les ingrédients identiques,
 * convertit les unités compatibles, déduit le placard et arrondit aux conditionnements.
 * Les repas déjà cuisinés sont ignorés (leurs ingrédients ont été retirés du placard).
 */
export function buildShoppingList(
  meals: MealForList[],
  recipes: Map<string, RecipeForPlanning>,
  ingredients: Map<string, IngredientInfo>,
  pantry: PantryStock[],
  prices: Map<string, PriceInfo>,
): ComputedList {
  const lists: BaseNeed[][] = [];
  const toTaste = new Set<string>();
  const unconvertible: UnconvertibleNeed[] = [];

  for (const meal of meals) {
    if (meal.cooked) continue;
    const recipe = recipes.get(meal.recipeId);
    if (!recipe) continue;
    const r = mealNeeds(recipe.ingredients, recipe.servings, meal.servings, ingredients, {
      substitutions: meal.substitutions,
      skipIngredientIds: meal.removedOptional ? new Set(meal.removedOptional) : undefined,
    });
    lists.push(r.needs);
    r.toTaste.forEach((id) => toTaste.add(id));
    unconvertible.push(...r.unconvertible);
  }

  const needs = sumNeeds(lists);
  const { available } = pantryAvailability(pantry, ingredients);
  const basket = computeBasket(needs, available, ingredients, prices);
  const items: ComputedListItem[] = [];

  for (const line of basket.lines) {
    if (line.purchaseBase <= 0) continue;
    const ing = ingredients.get(line.ingredientId)!;
    items.push({
      ingredientId: ing.id,
      label: ing.name,
      aisle: ing.aisle,
      quantity: line.purchaseBase,
      unit: ing.baseUnit,
      neededQuantity: line.neededBase,
      fromPantryQuantity: line.fromPantryBase,
      packs: line.packs,
      estimatedCostCents: line.costCents,
      kind: "achat",
    });
  }

  // « Selon votre goût » : à prévoir seulement si le placard n'en contient pas.
  for (const id of toTaste) {
    if (needs.has(id) || (available.get(id) ?? 0) > 0) continue;
    const ing = ingredients.get(id);
    if (!ing) continue;
    items.push({
      ingredientId: id,
      label: ing.name,
      aisle: ing.aisle,
      quantity: 0,
      unit: ing.baseUnit,
      neededQuantity: 0,
      fromPantryQuantity: 0,
      packs: null,
      estimatedCostCents: null,
      kind: "a_verifier",
      note: "Selon votre goût — vérifiez vos placards",
    });
  }

  const groupedUnconvertible = new Map<string, UnconvertibleNeed>();
  for (const u of unconvertible) {
    const k = `${u.ingredientId}|${u.unit}`;
    const prev = groupedUnconvertible.get(k);
    groupedUnconvertible.set(k, prev ? { ...prev, quantity: prev.quantity + u.quantity } : { ...u });
  }
  for (const u of groupedUnconvertible.values()) {
    const ing = ingredients.get(u.ingredientId);
    if (!ing) continue;
    items.push({
      ingredientId: ing.id,
      label: ing.name,
      aisle: ing.aisle,
      quantity: roundTo(u.quantity, 2),
      unit: u.unit,
      neededQuantity: roundTo(u.quantity, 2),
      fromPantryQuantity: 0,
      packs: null,
      estimatedCostCents: null,
      kind: "a_verifier",
      note: "Unité non convertible : quantité indicative",
    });
  }

  items.sort((a, b) => AISLES.indexOf(a.aisle) - AISLES.indexOf(b.aisle) || a.label.localeCompare(b.label, "fr"));
  return { items, basket, totalCents: basket.totalCents };
}

export interface ExistingListItem {
  id: string;
  ingredientId: string | null;
  isManual: boolean;
  userModified: boolean;
  checked: boolean;
  kind: ComputedListItem["kind"];
  quantity: number;
  unit: Unit;
}

export interface MergePlan<T extends ExistingListItem> {
  /** Nouvelles lignes calculées à insérer. */
  insert: ComputedListItem[];
  /** Lignes existantes à mettre à jour avec un nouveau calcul (état « coché » conservé). */
  update: { existing: T; computed: ComputedListItem }[];
  /** Lignes calculées qui ne sont plus nécessaires. */
  remove: T[];
  /** Lignes conservées telles quelles (ajouts ou modifications de l'utilisateur). */
  keep: T[];
}

/**
 * Fusionne un nouveau calcul avec la liste existante : les articles ajoutés à la main et
 * les quantités modifiées par l'utilisateur sont conservés, les cases cochées aussi.
 */
export function mergeShoppingList<T extends ExistingListItem>(existing: T[], computed: ComputedListItem[]): MergePlan<T> {
  const key = (ingredientId: string, kind: ComputedListItem["kind"], unit: Unit) =>
    kind === "achat" ? `${ingredientId}|achat` : `${ingredientId}|${kind}|${unit}`;
  const byKey = new Map<string, T>();
  const keep: T[] = [];
  const remove: T[] = [];
  for (const e of existing) {
    if (e.isManual || !e.ingredientId) keep.push(e);
    else if (byKey.has(key(e.ingredientId, e.kind, e.unit))) remove.push(e);
    else byKey.set(key(e.ingredientId, e.kind, e.unit), e);
  }
  const insert: ComputedListItem[] = [];
  const update: { existing: T; computed: ComputedListItem }[] = [];
  const seen = new Set<string>();
  for (const c of computed) {
    const k = key(c.ingredientId, c.kind, c.unit);
    if (seen.has(k)) continue;
    seen.add(k);
    const e = byKey.get(k);
    if (!e) insert.push(c);
    else if (e.userModified) keep.push(e);
    else update.push({ existing: e, computed: c });
  }
  for (const [k, e] of byKey) {
    if (seen.has(k)) continue;
    // Une ligne cochée ou modifiée par l'utilisateur n'est jamais supprimée silencieusement.
    if (e.userModified || e.checked) keep.push(e);
    else remove.push(e);
  }
  return { insert, update, remove, keep };
}

export interface PantryLot extends PantryStock {
  id: string;
}

export interface ConsumptionResult {
  /** Nouvelle quantité de chaque lot modifié (0 = lot épuisé, à supprimer). */
  updates: { id: string; quantity: number }[];
  /** Quantités manquantes (unité de base) quand le placard ne suffisait pas. */
  missing: { ingredientId: string; quantityBase: number }[];
}

/**
 * Retire du placard les ingrédients consommés, en commençant par les lots dont la date
 * limite est la plus proche (puis ceux sans date). Chaque lot garde son unité d'origine.
 */
export function consumeFromPantry(
  lots: PantryLot[],
  needs: BaseNeed[],
  ingredients: Map<string, IngredientInfo>,
): ConsumptionResult {
  const remaining = new Map(lots.map((l) => [l.id, l.quantity]));
  const updates = new Map<string, number>();
  const missing: { ingredientId: string; quantityBase: number }[] = [];

  for (const need of [...sumNeeds([needs])].map(([ingredientId, quantityBase]) => ({ ingredientId, quantityBase }))) {
    const ing = ingredients.get(need.ingredientId);
    if (!ing) continue;
    let toConsume = need.quantityBase;
    const candidates = lots
      .filter((l) => l.ingredientId === need.ingredientId)
      .sort((a, b) => (a.expiresOn ?? "9999-12-31").localeCompare(b.expiresOn ?? "9999-12-31"));
    for (const lot of candidates) {
      if (toConsume <= 1e-9) break;
      const current = remaining.get(lot.id) ?? 0;
      const availableBase = toBase(current, lot.unit, ing);
      if (availableBase === null || availableBase <= 0) continue;
      const taken = Math.min(availableBase, toConsume);
      toConsume = roundTo(toConsume - taken, 6);
      const leftBase = roundTo(availableBase - taken, 6);
      const leftInUnit = leftBase <= 1e-6 ? 0 : (fromBase(leftBase, lot.unit, ing) ?? 0);
      const q = roundTo(leftInUnit, 3);
      remaining.set(lot.id, q);
      updates.set(lot.id, q);
    }
    if (toConsume > 1e-6) missing.push({ ingredientId: need.ingredientId, quantityBase: roundTo(toConsume, 3) });
  }
  return { updates: [...updates].map(([id, quantity]) => ({ id, quantity })), missing };
}

/** Produits du placard dont la date limite approche (ou est dépassée), triés par urgence. */
export function expiringSoon<T extends PantryStock>(stocks: T[], today: string, horizonDays = 3): (T & { daysLeft: number })[] {
  return stocks
    .filter((s) => s.expiresOn && s.quantity > 0)
    .map((s) => ({ ...s, daysLeft: Math.round((Date.parse(`${s.expiresOn}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000) }))
    .filter((s) => s.daysLeft <= horizonDays)
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

/** Recettes autorisées qui utilisent le plus de produits proches de leur date limite. */
export function recipesUsingExpiring(
  allowedRecipes: RecipeForPlanning[],
  expiringIngredientIds: string[],
  limit = 4,
): { recipe: RecipeForPlanning; matches: string[] }[] {
  const wanted = new Set(expiringIngredientIds);
  if (wanted.size === 0) return [];
  return allowedRecipes
    .map((recipe) => ({
      recipe,
      matches: [...new Set(recipe.ingredients.filter((l) => wanted.has(l.ingredientId)).map((l) => l.ingredientId))],
    }))
    .filter((r) => r.matches.length > 0)
    .sort((a, b) => b.matches.length - a.matches.length || a.recipe.prepMinutes - b.recipe.prepMinutes)
    .slice(0, limit);
}
