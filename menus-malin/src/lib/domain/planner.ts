/**
 * Moteur de planification déterministe (sans IA générative).
 *
 * 1. Filtre dur : exclusions alimentaires, temps, équipement.
 * 2. Construction gloutonne : pour chaque créneau, choisit la recette dont le coût
 *    marginal sur le panier est le plus faible, en tenant compte du placard, des restes
 *    de conditionnements déjà achetés, des produits proches de leur date limite, de la
 *    variété et des favoris.
 * 3. Amélioration : tant que le panier dépasse le budget, échange les repas non
 *    verrouillés qui font le plus baisser le total.
 *
 * Une éventuelle suggestion d'ordre (par ex. issue d'une IA) n'est qu'un bonus de score :
 * elle ne peut proposer que des recettes déjà validées par les règles.
 */
import { type Basket, computeBasket, pantryAvailability, purchaseCost, unitPriceCents } from "./basket";
import { addDays, daysBetween } from "./dates";
import { type PlanningConstraints, filterRecipes } from "./exclusions";
import { type BaseNeed, mealNeeds, roundTo, sumNeeds } from "./portions";
import type {
  IngredientInfo,
  MealSlot,
  PantryStock,
  PlannedMealInput,
  PriceInfo,
  RecipeForPlanning,
} from "./types";
import { MEAL_SLOTS } from "./types";

export const MIN_PLAN_DAYS = 3;
export const MAX_PLAN_DAYS = 7;
const EXPIRY_HORIZON_DAYS = 4;
const MAX_USES_PER_RECIPE = 2;
const UNKNOWN_PRICE_PENALTY = 250;

export interface PlannerInput {
  startDate: string;
  days: number;
  slots: MealSlot[];
  servings: number;
  /** Budget du panier en centimes ; null = pas de contrainte. */
  budgetCents: number | null;
  recipes: RecipeForPlanning[];
  ingredients: Map<string, IngredientInfo>;
  pantry: PantryStock[];
  prices: Map<string, PriceInfo>;
  constraints: PlanningConstraints;
  /** Repas conservés tels quels (verrouillés). */
  locked?: PlannedMealInput[];
  favorites?: Set<string>;
  recentRecipeIds?: Set<string>;
  seed?: number;
  today?: string;
  /** Ordre de préférence facultatif (identifiants de recettes), simple bonus de score. */
  preferredOrder?: string[];
}

export interface PlannedMeal extends PlannedMealInput {
  removedOptional: string[];
}

export interface PlannerOutput {
  meals: PlannedMeal[];
  basket: Basket;
  estimatedCents: number;
  budgetCents: number | null;
  withinBudget: boolean;
  candidateCount: number;
  rejected: { exclusion: number; temps: number; equipement: number };
  warnings: string[];
}

export interface Position {
  date: string;
  slot: MealSlot;
}

export function planPositions(startDate: string, days: number, slots: MealSlot[]): Position[] {
  const ordered = MEAL_SLOTS.filter((s) => slots.includes(s));
  const positions: Position[] = [];
  for (let d = 0; d < days; d++) {
    for (const slot of ordered) positions.push({ date: addDays(startDate, d), slot });
  }
  return positions;
}

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Candidate {
  recipe: RecipeForPlanning;
  removedOptional: Set<string>;
}

class PlanState {
  readonly needs = new Map<string, number>();
  readonly expiringRemaining = new Map<string, { quantity: number; expiresOn: string }>();

  constructor(private readonly ctx: PlannerContext) {
    for (const [id, info] of ctx.expiring) this.expiringRemaining.set(id, { ...info });
  }

  ingredientCost(ingredientId: string, need: number): number {
    const ingredient = this.ctx.ingredients.get(ingredientId);
    if (!ingredient) return 0;
    const shortfall = Math.max(0, need - (this.ctx.available.get(ingredientId) ?? 0));
    const { costCents } = purchaseCost(shortfall, ingredient, this.ctx.prices.get(ingredientId));
    if (costCents === null) return shortfall > 0 ? UNKNOWN_PRICE_PENALTY : 0;
    return costCents;
  }

  marginalCost(needs: BaseNeed[]): number {
    let delta = 0;
    for (const n of merge(needs)) {
      const before = this.needs.get(n.ingredientId) ?? 0;
      delta += this.ingredientCost(n.ingredientId, before + n.quantityBase) - this.ingredientCost(n.ingredientId, before);
    }
    return delta;
  }

  add(needs: BaseNeed[]) {
    for (const n of needs) {
      this.needs.set(n.ingredientId, roundTo((this.needs.get(n.ingredientId) ?? 0) + n.quantityBase, 3));
      const exp = this.expiringRemaining.get(n.ingredientId);
      if (exp) exp.quantity = Math.max(0, exp.quantity - n.quantityBase);
    }
  }
}

function merge(needs: BaseNeed[]): BaseNeed[] {
  const m = sumNeeds([needs]);
  return [...m].map(([ingredientId, quantityBase]) => ({ ingredientId, quantityBase }));
}

interface PlannerContext {
  ingredients: Map<string, IngredientInfo>;
  prices: Map<string, PriceInfo>;
  available: Map<string, number>;
  expiring: Map<string, { quantity: number; expiresOn: string }>;
}

export function buildContext(input: Pick<PlannerInput, "ingredients" | "prices" | "pantry" | "today">): PlannerContext {
  const { available } = pantryAvailability(input.pantry, input.ingredients);
  const expiring = new Map<string, { quantity: number; expiresOn: string }>();
  if (input.today) {
    for (const stock of input.pantry) {
      if (!stock.expiresOn) continue;
      const left = daysBetween(input.today, stock.expiresOn);
      if (left < 0 || left > EXPIRY_HORIZON_DAYS) continue;
      const one = pantryAvailability([stock], input.ingredients).available.get(stock.ingredientId) ?? 0;
      const prev = expiring.get(stock.ingredientId);
      expiring.set(stock.ingredientId, {
        quantity: (prev?.quantity ?? 0) + one,
        expiresOn: prev && prev.expiresOn < stock.expiresOn ? prev.expiresOn : stock.expiresOn,
      });
    }
  }
  return { ingredients: input.ingredients, prices: input.prices, available, expiring };
}

export function needsForMeal(
  recipe: RecipeForPlanning,
  meal: Pick<PlannedMealInput, "servings" | "substitutions">,
  ingredients: Map<string, IngredientInfo>,
  removedOptional?: Iterable<string>,
): BaseNeed[] {
  return mealNeeds(recipe.ingredients, recipe.servings, meal.servings, ingredients, {
    substitutions: meal.substitutions,
    skipIngredientIds: removedOptional ? new Set(removedOptional) : undefined,
  }).needs;
}

/** Coût total du panier pour un ensemble de repas. */
export function basketForMeals(
  meals: Pick<PlannedMeal, "recipeId" | "servings" | "substitutions" | "removedOptional">[],
  recipesById: Map<string, RecipeForPlanning>,
  ingredients: Map<string, IngredientInfo>,
  available: Map<string, number>,
  prices: Map<string, PriceInfo>,
): Basket {
  const lists: BaseNeed[][] = [];
  for (const meal of meals) {
    const recipe = recipesById.get(meal.recipeId);
    if (!recipe) continue;
    lists.push(needsForMeal(recipe, meal, ingredients, meal.removedOptional));
  }
  return computeBasket(sumNeeds(lists), available, ingredients, prices);
}

export function generatePlan(input: PlannerInput): PlannerOutput {
  if (!Number.isInteger(input.days) || input.days < MIN_PLAN_DAYS || input.days > MAX_PLAN_DAYS) {
    throw new Error(`Le planning doit couvrir entre ${MIN_PLAN_DAYS} et ${MAX_PLAN_DAYS} jours`);
  }
  if (input.slots.length === 0) throw new Error("Choisissez au moins un repas par jour");
  if (!Number.isFinite(input.servings) || input.servings < 1) throw new Error("Nombre de portions invalide");

  const warnings: string[] = [];
  const { allowed, rejected } = filterRecipes(input.recipes, input.ingredients, input.constraints);
  const candidates: Candidate[] = allowed.map((a) => ({ recipe: a.recipe, removedOptional: new Set(a.removedOptional) }));
  const candidateById = new Map(candidates.map((c) => [c.recipe.id, c]));
  const recipesById = new Map(input.recipes.map((r) => [r.id, r]));
  const ctx = buildContext(input);
  const random = seededRandom(input.seed ?? 1);
  const preferredRank = new Map<string, number>();
  (input.preferredOrder ?? []).forEach((id, i) => {
    // Une suggestion externe n'est retenue que si la recette a passé les règles.
    if (candidateById.has(id) && !preferredRank.has(id)) preferredRank.set(id, i);
  });

  const positions = planPositions(input.startDate, input.days, input.slots);
  const lockedByKey = new Map<string, PlannedMealInput>();
  for (const l of input.locked ?? []) {
    const recipe = recipesById.get(l.recipeId);
    if (!recipe) continue;
    // Un repas verrouillé reste soumis aux exclusions : s'il ne les respecte plus, il est libéré.
    if (!candidateById.has(l.recipeId)) {
      warnings.push(`« ${recipe.title} » ne respecte plus vos préférences et a été remplacé.`);
      continue;
    }
    lockedByKey.set(`${l.date}|${l.slot}`, l);
  }

  const state = new PlanState(ctx);
  const slotsFilled: (PlannedMeal | null)[] = positions.map(() => null);
  const uses = new Map<string, number>();

  // Les repas verrouillés sont placés en premier : leurs ingrédients profitent aux autres.
  positions.forEach((p, i) => {
    const l = lockedByKey.get(`${p.date}|${p.slot}`);
    if (!l) return;
    const cand = candidateById.get(l.recipeId)!;
    const meal: PlannedMeal = {
      date: p.date,
      slot: p.slot,
      recipeId: l.recipeId,
      servings: l.servings,
      locked: true,
      substitutions: l.substitutions ?? [],
      removedOptional: [...cand.removedOptional],
    };
    slotsFilled[i] = meal;
    state.add(needsForMeal(cand.recipe, meal, ctx.ingredients, cand.removedOptional));
    uses.set(l.recipeId, (uses.get(l.recipeId) ?? 0) + 1);
  });

  const freePositions = positions.map((_, i) => i).filter((i) => !slotsFilled[i]);
  let remainingFree = freePositions.length;

  for (const i of freePositions) {
    const p = positions[i];
    const pool = candidates.filter((c) => c.recipe.mealSlots.includes(p.slot));
    if (pool.length === 0) {
      warnings.push(`Aucune recette compatible pour le ${p.slot === "dejeuner" ? "déjeuner" : "dîner"} du ${p.date}.`);
      remainingFree--;
      continue;
    }
    const currentTotal = totalOf(state);
    const target =
      input.budgetCents !== null ? Math.max(0, (input.budgetCents - currentTotal) / Math.max(1, remainingFree)) : null;

    let best: { cand: Candidate; score: number; needs: BaseNeed[] } | null = null;
    for (const cand of pool) {
      const used = uses.get(cand.recipe.id) ?? 0;
      if (used >= MAX_USES_PER_RECIPE) continue;
      if (sameDayOrAdjacent(slotsFilled, positions, i, cand.recipe.id)) continue;
      const needs = needsForMeal(cand.recipe, { servings: input.servings }, ctx.ingredients, cand.removedOptional);
      const marginal = state.marginalCost(needs);
      let score = marginal;
      if (target !== null && marginal > target) score += (marginal - target) * 0.6;
      if (used > 0) score += 900;
      score += varietyPenalty(slotsFilled, positions, i, cand.recipe, recipesById);
      if (input.recentRecipeIds?.has(cand.recipe.id)) score += 120;
      if (input.favorites?.has(cand.recipe.id)) score -= 150;
      score -= expiryBonus(state, ctx, needs, p.date);
      score -= reuseBonus(state, needs);
      const rank = preferredRank.get(cand.recipe.id);
      if (rank !== undefined) score -= Math.max(0, 200 - rank * 15);
      score += random() * 60;
      if (!best || score < best.score) best = { cand, score, needs };
    }
    if (!best) {
      warnings.push("Pas assez de recettes compatibles pour varier tous les repas.");
      remainingFree--;
      continue;
    }
    const meal: PlannedMeal = {
      date: p.date,
      slot: p.slot,
      recipeId: best.cand.recipe.id,
      servings: input.servings,
      locked: false,
      substitutions: [],
      removedOptional: [...best.cand.removedOptional],
    };
    slotsFilled[i] = meal;
    state.add(best.needs);
    uses.set(meal.recipeId, (uses.get(meal.recipeId) ?? 0) + 1);
    remainingFree--;
  }

  let meals = slotsFilled.filter((m): m is PlannedMeal => m !== null);
  if (input.budgetCents !== null) {
    meals = improveForBudget(meals, candidates, recipesById, ctx, input.budgetCents);
  }

  const basket = basketForMeals(meals, recipesById, ctx.ingredients, ctx.available, ctx.prices);
  if (basket.unknownPriceIngredientIds.length > 0) {
    warnings.push(
      `${basket.unknownPriceIngredientIds.length} ingrédient(s) sans prix estimé : le total peut être sous-évalué.`,
    );
  }
  if (meals.length < positions.length && candidates.length > 0) {
    warnings.push("Certains créneaux n'ont pas pu être remplis avec vos critères actuels.");
  }
  return {
    meals,
    basket,
    estimatedCents: basket.totalCents,
    budgetCents: input.budgetCents,
    withinBudget: input.budgetCents === null || basket.totalCents <= input.budgetCents,
    candidateCount: candidates.length,
    rejected: {
      exclusion: rejected.filter((r) => r.reason === "exclusion").length,
      temps: rejected.filter((r) => r.reason === "temps").length,
      equipement: rejected.filter((r) => r.reason === "equipement").length,
    },
    warnings,
  };
}

function totalOf(state: PlanState): number {
  let t = 0;
  for (const [id, need] of state.needs) t += state.ingredientCost(id, need);
  return t;
}

function sameDayOrAdjacent(filled: (PlannedMeal | null)[], positions: Position[], i: number, recipeId: string): boolean {
  return filled.some((m) => {
    if (!m || m.recipeId !== recipeId) return false;
    return Math.abs(daysBetween(positions[i].date, m.date)) <= 1;
  });
}

function varietyPenalty(
  filled: (PlannedMeal | null)[],
  positions: Position[],
  i: number,
  recipe: RecipeForPlanning,
  recipesById: Map<string, RecipeForPlanning>,
): number {
  let penalty = 0;
  let sameCategory = 0;
  filled.forEach((m, j) => {
    if (!m) return;
    const other = recipesById.get(m.recipeId);
    if (!other || other.mainCategory !== recipe.mainCategory) return;
    sameCategory++;
    if (Math.abs(daysBetween(positions[i].date, m.date)) === 0) penalty += 180;
    else if (Math.abs(j - i) <= 1) penalty += 120;
  });
  if (sameCategory >= 2) penalty += (sameCategory - 1) * 80;
  return penalty;
}

function expiryBonus(state: PlanState, ctx: PlannerContext, needs: BaseNeed[], date: string): number {
  let bonus = 0;
  for (const n of needs) {
    const exp = state.expiringRemaining.get(n.ingredientId);
    if (!exp || exp.quantity <= 0 || date > exp.expiresOn) continue;
    const used = Math.min(exp.quantity, n.quantityBase);
    const price = ctx.prices.get(n.ingredientId);
    bonus += 200 + (price ? used * unitPriceCents(price) : 0);
  }
  return bonus;
}

/** Bonus quand une recette consomme le reste d'un conditionnement déjà acheté pour un autre repas. */
function reuseBonus(state: PlanState, needs: BaseNeed[]): number {
  let bonus = 0;
  for (const n of needs) {
    if ((state.needs.get(n.ingredientId) ?? 0) > 0) bonus += 25;
  }
  return bonus;
}

function improveForBudget(
  meals: PlannedMeal[],
  candidates: Candidate[],
  recipesById: Map<string, RecipeForPlanning>,
  ctx: PlannerContext,
  budgetCents: number,
): PlannedMeal[] {
  let current = meals;
  let total = basketForMeals(current, recipesById, ctx.ingredients, ctx.available, ctx.prices).totalCents;
  for (let iter = 0; iter < 30 && total > budgetCents; iter++) {
    let best: { meals: PlannedMeal[]; total: number } | null = null;
    current.forEach((meal, idx) => {
      if (meal.locked) return;
      for (const cand of candidates) {
        if (cand.recipe.id === meal.recipeId || !cand.recipe.mealSlots.includes(meal.slot)) continue;
        const usedElsewhere = current.filter((m, j) => j !== idx && m.recipeId === cand.recipe.id);
        if (usedElsewhere.length >= MAX_USES_PER_RECIPE) continue;
        if (usedElsewhere.some((m) => Math.abs(daysBetween(m.date, meal.date)) <= 1)) continue;
        const next = current.slice();
        next[idx] = { ...meal, recipeId: cand.recipe.id, substitutions: [], removedOptional: [...cand.removedOptional] };
        const t = basketForMeals(next, recipesById, ctx.ingredients, ctx.available, ctx.prices).totalCents;
        // Préfère la variété à économie quasi égale.
        const repeatCost = usedElsewhere.length > 0 ? 150 : 0;
        if (t + repeatCost < (best?.total ?? total)) best = { meals: next, total: t + repeatCost };
      }
    });
    if (!best) break;
    const b: { meals: PlannedMeal[]; total: number } = best;
    current = b.meals;
    total = basketForMeals(current, recipesById, ctx.ingredients, ctx.available, ctx.prices).totalCents;
  }
  return current;
}

export interface ReplacementOption {
  recipeId: string;
  title: string;
  newTotalCents: number;
  deltaCents: number;
}

/** Classe les recettes de remplacement possibles pour un repas, selon l'effet sur le panier. */
export function rankReplacements(
  input: Pick<PlannerInput, "recipes" | "ingredients" | "pantry" | "prices" | "constraints">,
  meals: PlannedMeal[],
  index: number,
  limit = 8,
): ReplacementOption[] {
  const meal = meals[index];
  if (!meal) return [];
  const { allowed } = filterRecipes(input.recipes, input.ingredients, input.constraints);
  const recipesById = new Map(input.recipes.map((r) => [r.id, r]));
  const ctx = buildContext({ ...input, today: undefined });
  const baseTotal = basketForMeals(meals, recipesById, ctx.ingredients, ctx.available, ctx.prices).totalCents;
  const options: ReplacementOption[] = [];
  for (const a of allowed) {
    if (a.recipe.id === meal.recipeId || !a.recipe.mealSlots.includes(meal.slot)) continue;
    if (meals.some((m, j) => j !== index && m.recipeId === a.recipe.id && m.date === meal.date)) continue;
    const next = meals.slice();
    next[index] = { ...meal, recipeId: a.recipe.id, substitutions: [], removedOptional: a.removedOptional };
    const t = basketForMeals(next, recipesById, ctx.ingredients, ctx.available, ctx.prices).totalCents;
    options.push({ recipeId: a.recipe.id, title: a.recipe.title, newTotalCents: t, deltaCents: t - baseTotal });
  }
  // À coût égal, une recette absente du planning apporte plus de variété.
  const inPlan = new Set(meals.map((m) => m.recipeId));
  options.sort((x, y) => x.deltaCents - y.deltaCents || Number(inPlan.has(x.recipeId)) - Number(inPlan.has(y.recipeId)));
  return options.slice(0, limit);
}
