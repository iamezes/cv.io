import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import { favoriteRecipes, mealPlans, plannedMeals } from "@/db/schema";
import { analyzeBudget, type BudgetAnalysis } from "@/lib/domain/budget";
import { addDays, isIsoDate, todayInParis } from "@/lib/domain/dates";
import { filterRecipes, isIngredientAllowed } from "@/lib/domain/exclusions";
import { MAX_PLAN_DAYS, MIN_PLAN_DAYS, generatePlan, needsForMeal, rankReplacements, type PlannedMeal, type PlannerInput } from "@/lib/domain/planner";
import { MAX_SERVINGS } from "@/lib/domain/portions";
import { MEAL_SLOTS, type MealSlot } from "@/lib/domain/types";
import { type HouseholdCtx, assertRole } from "../access";
import { AppError, notFound } from "../errors";
import { type CatalogIngredient, type CatalogRecipe, loadIngredients, loadPrices, loadRecipes, loadSubstitutions } from "./catalog";
import { assertCanGeneratePlan, getEntitlements } from "./entitlements";
import { getHousehold, getPreferences } from "./households";
import { consumeNeeds, listPantry, toStocks } from "./pantry";
import { syncShoppingList } from "./shopping";

export type PlanRow = typeof mealPlans.$inferSelect;
export type MealRow = typeof plannedMeals.$inferSelect;

export const generateSchema = z.object({
  startDate: z.string().refine(isIsoDate, "Date de début invalide."),
  days: z.coerce.number().int().min(MIN_PLAN_DAYS, `Minimum ${MIN_PLAN_DAYS} jours.`).max(MAX_PLAN_DAYS, `Maximum ${MAX_PLAN_DAYS} jours.`),
  slots: z.array(z.enum(MEAL_SLOTS)).min(1, "Choisissez au moins un repas par jour."),
  budgetEuros: z.coerce.number().min(0).max(2000).optional(),
  keepLocked: z.boolean().default(true),
  /** Ordre de préférence facultatif (par ex. suggestion d'un assistant), toujours revalidé. */
  preferredOrder: z.array(z.string().max(80)).max(100).optional(),
});

export interface PlanningData {
  ingredients: Map<string, CatalogIngredient>;
  recipes: CatalogRecipe[];
  recipesById: Map<string, CatalogRecipe>;
  input: Omit<PlannerInput, "startDate" | "days" | "slots" | "budgetCents" | "servings">;
  household: Awaited<ReturnType<typeof getHousehold>>;
}

/** Charge tout ce dont le moteur a besoin pour le foyer courant. */
export async function loadPlanningData(ctx: HouseholdCtx): Promise<PlanningData> {
  const [household, prefs, ingredients, recipes, prices, pantry, favorites] = await Promise.all([
    getHousehold(ctx),
    getPreferences(ctx),
    loadIngredients(ctx.db),
    loadRecipes(ctx.db, ctx.householdId),
    loadPrices(ctx.db, ctx.householdId),
    listPantry(ctx),
    ctx.db.select({ id: favoriteRecipes.recipeId }).from(favoriteRecipes).where(eq(favoriteRecipes.householdId, ctx.householdId)),
  ]);
  return {
    household,
    ingredients,
    recipes,
    recipesById: new Map(recipes.map((r) => [r.id, r])),
    input: {
      recipes,
      ingredients,
      pantry: toStocks(pantry),
      prices,
      constraints: {
        rules: { diets: prefs.diets, allergens: prefs.allergens, excludedIngredientIds: prefs.excludedIngredientIds },
        maxPrepMinutes: prefs.maxPrepMinutes,
        equipment: prefs.equipment.length ? prefs.equipment : null,
      },
      favorites: new Set(favorites.map((f) => f.id)),
      today: todayInParis(),
    },
  };
}

export async function getActivePlan(ctx: HouseholdCtx): Promise<{ plan: PlanRow; meals: MealRow[] } | null> {
  const plan = await ctx.db.query.mealPlans.findFirst({
    where: and(eq(mealPlans.householdId, ctx.householdId), eq(mealPlans.status, "active")),
    orderBy: desc(mealPlans.createdAt),
  });
  if (!plan) return null;
  return { plan, meals: await listMeals(ctx, plan.id) };
}

export async function getPlan(ctx: HouseholdCtx, planId: string) {
  const plan = await ctx.db.query.mealPlans.findFirst({ where: and(eq(mealPlans.id, planId), eq(mealPlans.householdId, ctx.householdId)) });
  if (!plan) throw notFound("Planning");
  return { plan, meals: await listMeals(ctx, plan.id) };
}

async function listMeals(ctx: HouseholdCtx, planId: string): Promise<MealRow[]> {
  return ctx.db
    .select()
    .from(plannedMeals)
    .where(and(eq(plannedMeals.planId, planId), eq(plannedMeals.householdId, ctx.householdId)))
    .orderBy(asc(plannedMeals.date), asc(plannedMeals.slot));
}

/** Historique des plannings (limité pour l'offre gratuite). */
export async function listPlans(ctx: HouseholdCtx) {
  const ent = await getEntitlements(ctx.db, ctx.householdId);
  const rows = await ctx.db
    .select()
    .from(mealPlans)
    .where(eq(mealPlans.householdId, ctx.householdId))
    .orderBy(desc(mealPlans.createdAt))
    .limit(ent.historyPlans ?? 200);
  return { plans: rows, limited: ent.historyPlans !== null, historyLimit: ent.historyPlans };
}

function toPlanned(m: MealRow): PlannedMeal {
  return {
    date: m.date,
    slot: m.slot,
    recipeId: m.recipeId,
    servings: m.servings,
    locked: m.locked,
    substitutions: m.substitutions,
    removedOptional: m.removedOptional,
  };
}

export async function generateMealPlan(ctx: HouseholdCtx, raw: z.input<typeof generateSchema>) {
  assertRole(ctx, "editor");
  const data = generateSchema.parse(raw);
  await assertCanGeneratePlan(ctx.db, ctx.householdId);
  const pd = await loadPlanningData(ctx);
  const budgetCents = data.budgetEuros !== undefined ? Math.round(data.budgetEuros * 100) : pd.household.weeklyBudgetCents;

  const previous = await getActivePlan(ctx);
  const endDate = addDays(data.startDate, data.days - 1);
  const locked = data.keepLocked
    ? (previous?.meals ?? [])
        .filter((m) => m.locked && !m.cookedAt && m.date >= data.startDate && m.date <= endDate && data.slots.includes(m.slot))
        .map(toPlanned)
    : [];
  const recent = new Set((previous?.meals ?? []).map((m) => m.recipeId));
  const seed = Math.floor(Math.random() * 2 ** 31);

  const result = generatePlan({
    ...pd.input,
    startDate: data.startDate,
    days: data.days,
    slots: data.slots,
    servings: pd.household.servings,
    budgetCents,
    locked,
    recentRecipeIds: recent,
    seed,
    preferredOrder: data.preferredOrder,
  });
  if (result.meals.length === 0) {
    throw new AppError(
      "Aucune recette ne correspond à vos critères actuels (exclusions, temps de préparation, équipement). Assouplissez vos préférences pour obtenir un planning.",
    );
  }

  const planId = await ctx.db.transaction(async (tx) => {
    await tx
      .update(mealPlans)
      .set({ status: "archived" })
      .where(and(eq(mealPlans.householdId, ctx.householdId), eq(mealPlans.status, "active")));
    const [plan] = await tx
      .insert(mealPlans)
      .values({
        householdId: ctx.householdId,
        startDate: data.startDate,
        days: data.days,
        slots: data.slots,
        servings: pd.household.servings,
        budgetCents,
        estimatedCostCents: result.estimatedCents,
        status: "active",
        seed,
        warnings: result.warnings,
        createdByUserId: ctx.userId,
      })
      .returning();
    await tx.insert(plannedMeals).values(
      result.meals.map((m) => ({
        planId: plan.id,
        householdId: ctx.householdId,
        date: m.date,
        slot: m.slot,
        recipeId: m.recipeId,
        servings: m.servings,
        locked: Boolean(m.locked),
        substitutions: m.substitutions ?? [],
        removedOptional: m.removedOptional,
      })),
    );
    return plan.id;
  });
  await syncShoppingList(ctx, planId);
  return { planId, withinBudget: result.withinBudget, estimatedCents: result.estimatedCents, budgetCents };
}

/** Recalcule le coût estimé du planning et la liste de courses associée. */
export async function refreshPlan(ctx: HouseholdCtx, planId: string) {
  const { totalCents } = await syncShoppingList(ctx, planId);
  await ctx.db
    .update(mealPlans)
    .set({ estimatedCostCents: totalCents })
    .where(and(eq(mealPlans.id, planId), eq(mealPlans.householdId, ctx.householdId)));
}

async function getMeal(ctx: HouseholdCtx, mealId: string) {
  const meal = await ctx.db.query.plannedMeals.findFirst({
    where: and(eq(plannedMeals.id, mealId), eq(plannedMeals.householdId, ctx.householdId)),
  });
  if (!meal) throw notFound("Repas");
  return meal;
}

export async function replacementOptions(ctx: HouseholdCtx, mealId: string) {
  const meal = await getMeal(ctx, mealId);
  const { meals } = await getPlan(ctx, meal.planId);
  const pd = await loadPlanningData(ctx);
  const planned = meals.map(toPlanned);
  const index = meals.findIndex((m) => m.id === meal.id);
  return rankReplacements(pd.input, planned, index, 10).map((o) => ({ ...o, emoji: pd.recipesById.get(o.recipeId)?.emoji ?? "🍽️" }));
}

/** Remplace un repas par une recette choisie (ou la meilleure option si aucune n'est donnée). */
export async function replaceMeal(ctx: HouseholdCtx, mealId: string, recipeId?: string | null) {
  assertRole(ctx, "editor");
  const meal = await getMeal(ctx, mealId);
  if (meal.cookedAt) throw new AppError("Ce repas est déjà marqué comme cuisiné.");
  const pd = await loadPlanningData(ctx);
  let targetId = recipeId ?? null;
  if (!targetId) {
    const options = await replacementOptions(ctx, mealId);
    // Un peu de variété : on choisit parmi les trois meilleures options.
    targetId = options.slice(0, 3)[Math.floor(Math.random() * Math.min(3, options.length))]?.recipeId ?? null;
    if (!targetId) throw new AppError("Aucune autre recette compatible n'est disponible pour ce repas.");
  }
  const recipe = pd.recipesById.get(targetId);
  if (!recipe) throw notFound("Recette");
  // Les règles d'exclusion sont réappliquées côté serveur, quelle que soit l'origine du choix.
  const check = filterRecipes([recipe], pd.ingredients, pd.input.constraints);
  if (check.allowed.length === 0) throw new AppError("Cette recette ne respecte pas les préférences ou contraintes du foyer.");
  await ctx.db
    .update(plannedMeals)
    .set({ recipeId: recipe.id, substitutions: [], removedOptional: check.allowed[0].removedOptional })
    .where(eq(plannedMeals.id, meal.id));
  await refreshPlan(ctx, meal.planId);
}

export async function moveMeal(ctx: HouseholdCtx, mealId: string, date: string, slot: MealSlot) {
  assertRole(ctx, "editor");
  if (!isIsoDate(date) || !MEAL_SLOTS.includes(slot)) throw new AppError("Créneau invalide.");
  const meal = await getMeal(ctx, mealId);
  const { plan, meals } = await getPlan(ctx, meal.planId);
  const end = addDays(plan.startDate, plan.days - 1);
  if (date < plan.startDate || date > end) throw new AppError("Ce jour ne fait pas partie du planning.");
  if (meal.date === date && meal.slot === slot) return;
  const other = meals.find((m) => m.date === date && m.slot === slot);
  await ctx.db.transaction(async (tx) => {
    if (other) {
      // Échange en deux temps pour respecter l'unicité (planning, jour, créneau).
      await tx.update(plannedMeals).set({ date: "1900-01-01" }).where(eq(plannedMeals.id, meal.id));
      await tx.update(plannedMeals).set({ date: meal.date, slot: meal.slot }).where(eq(plannedMeals.id, other.id));
    }
    await tx.update(plannedMeals).set({ date, slot }).where(eq(plannedMeals.id, meal.id));
  });
}

export async function setMealLocked(ctx: HouseholdCtx, mealId: string, locked: boolean) {
  assertRole(ctx, "editor");
  const meal = await getMeal(ctx, mealId);
  await ctx.db.update(plannedMeals).set({ locked }).where(eq(plannedMeals.id, meal.id));
}

export async function setMealServings(ctx: HouseholdCtx, mealId: string, servings: number) {
  assertRole(ctx, "editor");
  if (!Number.isInteger(servings) || servings < 1 || servings > MAX_SERVINGS) throw new AppError(`Entre 1 et ${MAX_SERVINGS} portions.`);
  const meal = await getMeal(ctx, mealId);
  await ctx.db.update(plannedMeals).set({ servings }).where(eq(plannedMeals.id, meal.id));
  await refreshPlan(ctx, meal.planId);
}

/** Marque un repas comme cuisiné et retire ses ingrédients du placard. */
export async function markMealCooked(ctx: HouseholdCtx, mealId: string) {
  assertRole(ctx, "editor");
  const meal = await getMeal(ctx, mealId);
  if (meal.cookedAt) return { missing: [] };
  const pd = await loadPlanningData(ctx);
  const recipe = pd.recipesById.get(meal.recipeId);
  if (!recipe) throw notFound("Recette");
  const needs = needsForMeal(recipe, toPlanned(meal), pd.ingredients, meal.removedOptional);
  await ctx.db.update(plannedMeals).set({ cookedAt: new Date() }).where(eq(plannedMeals.id, meal.id));
  const result = await consumeNeeds(ctx, needs);
  await refreshPlan(ctx, meal.planId);
  return {
    missing: result.missing.map((m) => ({ ...m, name: pd.ingredients.get(m.ingredientId)?.name ?? m.ingredientId })),
  };
}

/** Annule « cuisiné » (le placard n'est pas recrédité automatiquement). */
export async function unmarkMealCooked(ctx: HouseholdCtx, mealId: string) {
  assertRole(ctx, "editor");
  const meal = await getMeal(ctx, mealId);
  await ctx.db.update(plannedMeals).set({ cookedAt: null }).where(eq(plannedMeals.id, meal.id));
  await refreshPlan(ctx, meal.planId);
}

/** Applique une substitution à tous les repas non verrouillés et non cuisinés du planning. */
export async function applySubstitution(ctx: HouseholdCtx, planId: string, fromIngredientId: string, toIngredientId: string) {
  assertRole(ctx, "editor");
  const [{ meals }, pd, subs] = await Promise.all([getPlan(ctx, planId), loadPlanningData(ctx), loadSubstitutions(ctx.db)]);
  const sub = subs.find((s) => s.fromIngredientId === fromIngredientId && s.toIngredientId === toIngredientId);
  if (!sub) throw new AppError("Substitution inconnue.");
  const target = pd.ingredients.get(toIngredientId);
  if (!target || !isIngredientAllowed(target, pd.input.constraints.rules)) {
    throw new AppError("Ce remplacement n'est pas compatible avec les préférences du foyer.");
  }
  const affected = meals.filter(
    (m) => !m.locked && !m.cookedAt && pd.recipesById.get(m.recipeId)?.ingredients.some((l) => l.ingredientId === fromIngredientId && !l.optional),
  );
  if (affected.length === 0) throw new AppError("Aucun repas modifiable n'utilise cet ingrédient.");
  await ctx.db.transaction(async (tx) => {
    for (const m of affected) {
      const next = [...m.substitutions.filter((s) => s.fromIngredientId !== fromIngredientId), { fromIngredientId, toIngredientId, ratio: sub.ratio }];
      await tx.update(plannedMeals).set({ substitutions: next }).where(eq(plannedMeals.id, m.id));
    }
  });
  await refreshPlan(ctx, planId);
  return affected.length;
}

export async function removeSubstitution(ctx: HouseholdCtx, mealId: string, fromIngredientId: string) {
  assertRole(ctx, "editor");
  const meal = await getMeal(ctx, mealId);
  await ctx.db
    .update(plannedMeals)
    .set({ substitutions: meal.substitutions.filter((s) => s.fromIngredientId !== fromIngredientId) })
    .where(eq(plannedMeals.id, meal.id));
  await refreshPlan(ctx, meal.planId);
}

export async function budgetAnalysisForPlan(ctx: HouseholdCtx, planId: string): Promise<BudgetAnalysis> {
  const [{ plan, meals }, pd, subs] = await Promise.all([getPlan(ctx, planId), loadPlanningData(ctx), loadSubstitutions(ctx.db)]);
  return analyzeBudget(
    {
      ...pd.input,
      startDate: plan.startDate,
      days: plan.days,
      slots: plan.slots as MealSlot[],
      servings: plan.servings,
      budgetCents: plan.budgetCents,
      locked: meals.filter((m) => m.locked).map(toPlanned),
    },
    meals.filter((m) => !m.cookedAt).map(toPlanned),
    subs,
  );
}

export async function archivePlan(ctx: HouseholdCtx, planId: string) {
  assertRole(ctx, "editor");
  await getPlan(ctx, planId);
  await ctx.db.update(mealPlans).set({ status: "archived" }).where(and(eq(mealPlans.id, planId), eq(mealPlans.householdId, ctx.householdId)));
}

export async function toggleFavorite(ctx: HouseholdCtx, recipeId: string): Promise<boolean> {
  assertRole(ctx, "editor");
  const visible = await loadRecipes(ctx.db, ctx.householdId, [recipeId]);
  if (visible.length === 0) throw notFound("Recette");
  const existing = await ctx.db.query.favoriteRecipes.findFirst({
    where: and(eq(favoriteRecipes.householdId, ctx.householdId), eq(favoriteRecipes.recipeId, recipeId)),
  });
  if (existing) {
    await ctx.db.delete(favoriteRecipes).where(and(eq(favoriteRecipes.householdId, ctx.householdId), eq(favoriteRecipes.recipeId, recipeId)));
    return false;
  }
  await ctx.db.insert(favoriteRecipes).values({ householdId: ctx.householdId, recipeId });
  return true;
}

export async function listFavoriteIds(ctx: HouseholdCtx): Promise<Set<string>> {
  const rows = await ctx.db.select({ id: favoriteRecipes.recipeId }).from(favoriteRecipes).where(eq(favoriteRecipes.householdId, ctx.householdId));
  return new Set(rows.map((r) => r.id));
}

/** Recettes déjà planifiées récemment (historique). */
export async function recentRecipeIds(ctx: HouseholdCtx, excludePlanId?: string): Promise<string[]> {
  const plans = await ctx.db
    .select({ id: mealPlans.id })
    .from(mealPlans)
    .where(and(eq(mealPlans.householdId, ctx.householdId), excludePlanId ? ne(mealPlans.id, excludePlanId) : undefined))
    .orderBy(desc(mealPlans.createdAt))
    .limit(5);
  if (plans.length === 0) return [];
  const rows = await ctx.db
    .select({ recipeId: plannedMeals.recipeId })
    .from(plannedMeals)
    .where(and(inArray(plannedMeals.planId, plans.map((p) => p.id)), eq(plannedMeals.householdId, ctx.householdId)));
  return [...new Set(rows.map((r) => r.recipeId))];
}
