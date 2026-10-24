import { and, asc, desc, eq, gte, inArray, isNotNull, sum } from "drizzle-orm";
import { z } from "zod";
import { mealPlans, pantryItems, plannedMeals, shoppingListItems, shoppingLists } from "@/db/schema";
import { purchaseCost } from "@/lib/domain/basket";
import { formatDate, startOfWeek, todayInParis } from "@/lib/domain/dates";
import { buildShoppingList, mergeShoppingList, type ComputedListItem } from "@/lib/domain/shopping";
import { AISLES, UNITS, type Aisle, type Unit } from "@/lib/domain/types";
import { toBase } from "@/lib/domain/units";
import { type HouseholdCtx, assertRole } from "../access";
import { AppError, notFound } from "../errors";
import { loadIngredients, loadPrices, loadRecipes } from "./catalog";
import { listPantry, suggestedExpiry, toStocks } from "./pantry";

export type ListRow = typeof shoppingLists.$inferSelect;
export type ItemRow = typeof shoppingListItems.$inferSelect;

function itemValues(c: ComputedListItem) {
  return {
    ingredientId: c.ingredientId,
    label: c.label,
    aisle: c.aisle,
    quantity: c.quantity,
    unit: c.unit,
    neededQuantity: c.neededQuantity,
    fromPantryQuantity: c.fromPantryQuantity,
    packs: c.packs,
    estimatedCostCents: c.estimatedCostCents,
    kind: c.kind,
    note: c.note ?? null,
  };
}

/**
 * Calcule la liste de courses du planning et la fusionne avec la liste ouverte
 * (ajouts manuels, modifications et cases cochées conservés).
 */
export async function syncShoppingList(ctx: HouseholdCtx, planId: string): Promise<{ listId: string; totalCents: number }> {
  const plan = await ctx.db.query.mealPlans.findFirst({ where: and(eq(mealPlans.id, planId), eq(mealPlans.householdId, ctx.householdId)) });
  if (!plan) throw notFound("Planning");
  const meals = await ctx.db
    .select()
    .from(plannedMeals)
    .where(and(eq(plannedMeals.planId, planId), eq(plannedMeals.householdId, ctx.householdId)));
  const [ingredients, recipes, prices, pantry] = await Promise.all([
    loadIngredients(ctx.db),
    loadRecipes(ctx.db, ctx.householdId, [...new Set(meals.map((m) => m.recipeId))]),
    loadPrices(ctx.db, ctx.householdId),
    listPantry(ctx),
  ]);

  let list = await ctx.db.query.shoppingLists.findFirst({
    where: and(eq(shoppingLists.householdId, ctx.householdId), eq(shoppingLists.planId, planId)),
    orderBy: desc(shoppingLists.createdAt),
  });
  const computed = buildShoppingList(
    meals.map((m) => ({
      recipeId: m.recipeId,
      servings: m.servings,
      substitutions: m.substitutions,
      removedOptional: m.removedOptional,
      cooked: Boolean(m.cookedAt),
    })),
    new Map(recipes.map((r) => [r.id, r])),
    ingredients,
    toStocks(pantry),
    prices,
  );

  // Une liste terminée n'est plus modifiée (ses achats sont au placard). S'il reste des
  // ingrédients à acheter, ils forment une liste complémentaire, calculée placard compris.
  let title = `Courses du ${formatDate(plan.startDate)}`;
  if (list?.status === "done") {
    if (!computed.items.some((i) => i.kind === "achat")) return { listId: list.id, totalCents: 0 };
    list = undefined;
    title = `Courses complémentaires du ${formatDate(todayInParis())}`;
  }

  return ctx.db.transaction(async (tx) => {
    if (!list) {
      [list] = await tx.insert(shoppingLists).values({ householdId: ctx.householdId, planId, title }).returning();
    }
    const listId = list.id;
    const existing = await tx.select().from(shoppingListItems).where(eq(shoppingListItems.listId, listId));
    const merge = mergeShoppingList(
      existing.map((e) => ({ ...e, unit: e.unit as Unit, userModified: e.userModified || e.dismissed })),
      computed.items,
    );
    if (merge.remove.length) {
      await tx.delete(shoppingListItems).where(inArray(shoppingListItems.id, merge.remove.map((r) => r.id)));
    }
    for (const u of merge.update) {
      await tx.update(shoppingListItems).set(itemValues(u.computed)).where(eq(shoppingListItems.id, u.existing.id));
    }
    if (merge.insert.length) {
      await tx.insert(shoppingListItems).values(merge.insert.map((c) => ({ ...itemValues(c), listId, householdId: ctx.householdId })));
    }
    const totalCents = await recomputeListTotal(tx as unknown as HouseholdCtx["db"], listId);
    return { listId, totalCents };
  });
}

async function recomputeListTotal(db: HouseholdCtx["db"], listId: string): Promise<number> {
  const [row] = await db
    .select({ total: sum(shoppingListItems.estimatedCostCents) })
    .from(shoppingListItems)
    .where(and(eq(shoppingListItems.listId, listId), eq(shoppingListItems.dismissed, false)));
  const totalCents = Number(row?.total ?? 0);
  await db.update(shoppingLists).set({ estimatedCostCents: totalCents }).where(eq(shoppingLists.id, listId));
  return totalCents;
}

export async function getCurrentList(ctx: HouseholdCtx): Promise<{ list: ListRow; items: ItemRow[] } | null> {
  const activePlan = await ctx.db.query.mealPlans.findFirst({
    where: and(eq(mealPlans.householdId, ctx.householdId), eq(mealPlans.status, "active")),
    orderBy: desc(mealPlans.createdAt),
  });
  let list = activePlan
    ? await ctx.db.query.shoppingLists.findFirst({
        where: and(eq(shoppingLists.householdId, ctx.householdId), eq(shoppingLists.planId, activePlan.id)),
        orderBy: desc(shoppingLists.createdAt),
      })
    : undefined;
  list ??= await ctx.db.query.shoppingLists.findFirst({
    where: and(eq(shoppingLists.householdId, ctx.householdId), eq(shoppingLists.status, "open")),
    orderBy: desc(shoppingLists.createdAt),
  });
  if (!list) return null;
  return { list, items: await listItems(ctx, list.id) };
}

export async function getList(ctx: HouseholdCtx, listId: string) {
  const list = await ctx.db.query.shoppingLists.findFirst({ where: and(eq(shoppingLists.id, listId), eq(shoppingLists.householdId, ctx.householdId)) });
  if (!list) throw notFound("Liste de courses");
  return { list, items: await listItems(ctx, list.id) };
}

async function listItems(ctx: HouseholdCtx, listId: string): Promise<ItemRow[]> {
  const rows = await ctx.db
    .select()
    .from(shoppingListItems)
    .where(and(eq(shoppingListItems.listId, listId), eq(shoppingListItems.householdId, ctx.householdId), eq(shoppingListItems.dismissed, false)))
    .orderBy(asc(shoppingListItems.label));
  return rows.sort((a, b) => AISLES.indexOf(a.aisle as Aisle) - AISLES.indexOf(b.aisle as Aisle));
}

export async function listShoppingHistory(ctx: HouseholdCtx, limit = 20) {
  return ctx.db.select().from(shoppingLists).where(eq(shoppingLists.householdId, ctx.householdId)).orderBy(desc(shoppingLists.createdAt)).limit(limit);
}

/** Crée une liste libre (sans planning). */
export async function createEmptyList(ctx: HouseholdCtx) {
  assertRole(ctx, "shopper");
  const [list] = await ctx.db
    .insert(shoppingLists)
    .values({ householdId: ctx.householdId, title: `Liste du ${formatDate(todayInParis())}` })
    .returning();
  return list;
}

async function getOpenList(ctx: HouseholdCtx, listId: string) {
  const list = await ctx.db.query.shoppingLists.findFirst({ where: and(eq(shoppingLists.id, listId), eq(shoppingLists.householdId, ctx.householdId)) });
  if (!list) throw notFound("Liste de courses");
  if (list.status === "done") throw new AppError("Cette liste est terminée.");
  return list;
}

async function getItem(ctx: HouseholdCtx, itemId: string) {
  const item = await ctx.db.query.shoppingListItems.findFirst({
    where: and(eq(shoppingListItems.id, itemId), eq(shoppingListItems.householdId, ctx.householdId)),
  });
  if (!item) throw notFound("Article");
  return item;
}

export const manualItemSchema = z.object({
  label: z.string().trim().min(1, "Indiquez un article.").max(80),
  quantity: z.coerce.number().min(0).max(100_000).default(1),
  unit: z.enum(UNITS).default("pc"),
  ingredientId: z
    .string()
    .max(64)
    .optional()
    .transform((v) => v || undefined),
});

/** Ajout manuel (les membres « courses uniquement » peuvent aussi ajouter). */
export async function addManualItem(ctx: HouseholdCtx, listId: string, input: z.input<typeof manualItemSchema>) {
  assertRole(ctx, "shopper");
  const data = manualItemSchema.parse(input);
  await getOpenList(ctx, listId);
  let aisle: Aisle = "autre";
  let estimatedCostCents: number | null = null;
  let label = data.label;
  if (data.ingredientId) {
    const [ingredients, prices] = await Promise.all([loadIngredients(ctx.db), loadPrices(ctx.db, ctx.householdId)]);
    const ing = ingredients.get(data.ingredientId);
    if (!ing) throw new AppError("Aliment inconnu.");
    aisle = ing.aisle;
    label = ing.name;
    const base = toBase(data.quantity, data.unit, ing);
    if (base !== null) estimatedCostCents = purchaseCost(base, ing, prices.get(ing.id)).costCents;
  }
  const [item] = await ctx.db
    .insert(shoppingListItems)
    .values({
      listId,
      householdId: ctx.householdId,
      ingredientId: data.ingredientId ?? null,
      label,
      aisle,
      quantity: data.quantity,
      unit: data.unit,
      neededQuantity: data.quantity,
      estimatedCostCents,
      isManual: true,
    })
    .returning();
  await recomputeListTotal(ctx.db, listId);
  return item;
}

export const updateItemSchema = z.object({
  quantity: z.coerce.number().min(0).max(100_000),
  unit: z.enum(UNITS),
  label: z.string().trim().min(1).max(80).optional(),
});

export async function updateItem(ctx: HouseholdCtx, itemId: string, input: z.input<typeof updateItemSchema>) {
  assertRole(ctx, "editor");
  const data = updateItemSchema.parse(input);
  const item = await getItem(ctx, itemId);
  await getOpenList(ctx, item.listId);
  let estimatedCostCents = item.estimatedCostCents;
  if (item.ingredientId) {
    const [ingredients, prices] = await Promise.all([loadIngredients(ctx.db), loadPrices(ctx.db, ctx.householdId)]);
    const ing = ingredients.get(item.ingredientId);
    const base = ing ? toBase(data.quantity, data.unit, ing) : null;
    if (ing && base === null) throw new AppError(`Unité non compatible avec « ${ing.name} ».`);
    estimatedCostCents = ing && base !== null ? purchaseCost(base, ing, prices.get(ing.id)).costCents : null;
  }
  await ctx.db
    .update(shoppingListItems)
    .set({ quantity: data.quantity, unit: data.unit, label: item.isManual && data.label ? data.label : item.label, estimatedCostCents, userModified: true })
    .where(eq(shoppingListItems.id, item.id));
  await recomputeListTotal(ctx.db, item.listId);
}

export async function setItemChecked(ctx: HouseholdCtx, itemId: string, checked: boolean) {
  assertRole(ctx, "shopper");
  const item = await getItem(ctx, itemId);
  await getOpenList(ctx, item.listId);
  await ctx.db
    .update(shoppingListItems)
    .set({ checked, checkedByUserId: checked ? ctx.userId : null, checkedAt: checked ? new Date() : null })
    .where(eq(shoppingListItems.id, item.id));
}

/** Supprime un article. Une ligne calculée est masquée (« j'en ai déjà ») pour ne pas réapparaître. */
export async function deleteItem(ctx: HouseholdCtx, itemId: string) {
  assertRole(ctx, "editor");
  const item = await getItem(ctx, itemId);
  await getOpenList(ctx, item.listId);
  if (item.isManual || !item.ingredientId) await ctx.db.delete(shoppingListItems).where(eq(shoppingListItems.id, item.id));
  else await ctx.db.update(shoppingListItems).set({ dismissed: true }).where(eq(shoppingListItems.id, item.id));
  await recomputeListTotal(ctx.db, item.listId);
}

/** Réaffiche les lignes masquées d'une liste. */
export async function restoreDismissed(ctx: HouseholdCtx, listId: string) {
  assertRole(ctx, "editor");
  await getOpenList(ctx, listId);
  await ctx.db
    .update(shoppingListItems)
    .set({ dismissed: false })
    .where(and(eq(shoppingListItems.listId, listId), eq(shoppingListItems.householdId, ctx.householdId)));
  await recomputeListTotal(ctx.db, listId);
}

const AISLE_LOCATION: Partial<Record<Aisle, "frigo" | "congelateur">> = {
  boucherie: "frigo",
  poissonnerie: "frigo",
  cremerie: "frigo",
  fruits_legumes: "frigo",
  surgeles: "congelateur",
};

export const completeSchema = z.object({
  actualSpentEuros: z
    .union([z.literal(""), z.coerce.number().min(0, "Montant invalide.").max(5000, "Montant trop élevé.")])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  addToPantry: z.boolean().default(true),
});

/**
 * Termine les courses : enregistre le montant réellement dépensé et ajoute les articles
 * cochés au placard (quantités achetées, conditionnements compris).
 */
export async function completeShopping(ctx: HouseholdCtx, listId: string, input: z.input<typeof completeSchema>) {
  assertRole(ctx, "shopper");
  const data = completeSchema.parse(input);
  await getOpenList(ctx, listId);
  const items = await listItems(ctx, listId);
  const ingredients = await loadIngredients(ctx.db);
  const bought = items.filter((i) => i.checked && i.ingredientId && i.kind === "achat" && i.quantity > 0);
  await ctx.db.transaction(async (tx) => {
    if (data.addToPantry) {
      for (const item of bought) {
        const ing = ingredients.get(item.ingredientId!);
        if (!ing || toBase(item.quantity, item.unit as Unit, ing) === null) continue;
        await tx.insert(pantryItems).values({
          householdId: ctx.householdId,
          ingredientId: ing.id,
          quantity: item.quantity,
          unit: item.unit,
          expiresOn: suggestedExpiry(ing.shelfLifeDays),
          location: AISLE_LOCATION[ing.aisle] ?? "placard",
        });
      }
    }
    await tx
      .update(shoppingLists)
      .set({ status: "done", completedAt: new Date(), actualSpentCents: data.actualSpentEuros === null ? null : Math.round(data.actualSpentEuros * 100) })
      .where(and(eq(shoppingLists.id, listId), eq(shoppingLists.householdId, ctx.householdId)));
  });
  // Les articles non achetés restent à acheter : liste complémentaire recalculée.
  const list = await ctx.db.query.shoppingLists.findFirst({ where: eq(shoppingLists.id, listId) });
  let remainingItems = 0;
  if (list?.planId && data.addToPantry) {
    const next = await syncShoppingList(ctx, list.planId);
    if (next.listId !== listId) remainingItems = (await listItems(ctx, next.listId)).filter((i) => i.kind === "achat").length;
  }
  return { addedToPantry: data.addToPantry ? bought.length : 0, remainingItems };
}

/** Saisie ou correction du montant dépensé, y compris après la fin des courses. */
export async function setActualSpent(ctx: HouseholdCtx, listId: string, euros: number | null) {
  assertRole(ctx, "shopper");
  if (euros !== null && (!Number.isFinite(euros) || euros < 0 || euros > 5000)) throw new AppError("Montant invalide.");
  const res = await ctx.db
    .update(shoppingLists)
    .set({ actualSpentCents: euros === null ? null : Math.round(euros * 100) })
    .where(and(eq(shoppingLists.id, listId), eq(shoppingLists.householdId, ctx.householdId)))
    .returning({ id: shoppingLists.id });
  if (res.length === 0) throw notFound("Liste de courses");
}

/** Dépenses réelles saisies depuis le début de la semaine (lundi). */
export async function spentThisWeek(ctx: HouseholdCtx): Promise<number> {
  const monday = new Date(`${startOfWeek(todayInParis())}T00:00:00+01:00`);
  const [row] = await ctx.db
    .select({ total: sum(shoppingLists.actualSpentCents) })
    .from(shoppingLists)
    .where(
      and(
        eq(shoppingLists.householdId, ctx.householdId),
        isNotNull(shoppingLists.actualSpentCents),
        gte(shoppingLists.completedAt, monday),
      ),
    );
  return Number(row?.total ?? 0);
}
