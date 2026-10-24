import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { pantryItems } from "@/db/schema";
import { addDays, isIsoDate, todayInParis } from "@/lib/domain/dates";
import type { BaseNeed } from "@/lib/domain/portions";
import { consumeFromPantry } from "@/lib/domain/shopping";
import type { PantryStock, Unit } from "@/lib/domain/types";
import { UNITS } from "@/lib/domain/types";
import { toBase } from "@/lib/domain/units";
import { type HouseholdCtx, assertRole } from "../access";
import { AppError, notFound } from "../errors";
import { loadIngredients } from "./catalog";

export const LOCATIONS = ["placard", "frigo", "congelateur"] as const;
export const LOCATION_LABELS: Record<(typeof LOCATIONS)[number], string> = {
  placard: "Placard",
  frigo: "Réfrigérateur",
  congelateur: "Congélateur",
};

export const pantryItemSchema = z.object({
  ingredientId: z.string().min(1, "Choisissez un aliment.").max(64),
  quantity: z.coerce.number({ message: "Quantité invalide." }).positive("La quantité doit être positive.").max(100_000),
  unit: z.enum(UNITS, { message: "Unité invalide." }),
  expiresOn: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || isIsoDate(v), "Date limite invalide."),
  location: z.enum(LOCATIONS).default("placard"),
});

export type PantryItemInput = z.input<typeof pantryItemSchema>;
export type PantryRow = typeof pantryItems.$inferSelect;

export async function listPantry(ctx: HouseholdCtx): Promise<PantryRow[]> {
  return ctx.db.select().from(pantryItems).where(eq(pantryItems.householdId, ctx.householdId)).orderBy(asc(pantryItems.expiresOn), asc(pantryItems.createdAt));
}

export function toStocks(rows: PantryRow[]): (PantryStock & { id: string })[] {
  return rows.map((r) => ({ id: r.id, ingredientId: r.ingredientId, quantity: r.quantity, unit: r.unit as Unit, expiresOn: r.expiresOn }));
}

/**
 * Ajoute un aliment au placard. Si un lot identique existe (même aliment, unité,
 * emplacement et date limite), les quantités sont additionnées.
 */
export async function addPantryItem(ctx: HouseholdCtx, input: PantryItemInput): Promise<PantryRow> {
  assertRole(ctx, "editor");
  const data = pantryItemSchema.parse(input);
  const ingredientsMap = await loadIngredients(ctx.db);
  const ingredient = ingredientsMap.get(data.ingredientId);
  if (!ingredient) throw new AppError("Aliment inconnu.");
  if (toBase(data.quantity, data.unit, ingredient) === null) {
    throw new AppError(`L'unité choisie ne convient pas pour « ${ingredient.name} ».`);
  }
  const existing = (await listPantry(ctx)).find(
    (r) => r.ingredientId === data.ingredientId && r.unit === data.unit && r.location === data.location && r.expiresOn === data.expiresOn,
  );
  if (existing) {
    const [row] = await ctx.db
      .update(pantryItems)
      .set({ quantity: Math.round((existing.quantity + data.quantity) * 1000) / 1000 })
      .where(and(eq(pantryItems.id, existing.id), eq(pantryItems.householdId, ctx.householdId)))
      .returning();
    return row;
  }
  const [row] = await ctx.db.insert(pantryItems).values({ ...data, householdId: ctx.householdId }).returning();
  return row;
}

export async function updatePantryItem(ctx: HouseholdCtx, id: string, input: PantryItemInput): Promise<PantryRow> {
  assertRole(ctx, "editor");
  const data = pantryItemSchema.parse(input);
  const ingredient = (await loadIngredients(ctx.db)).get(data.ingredientId);
  if (!ingredient || toBase(data.quantity, data.unit, ingredient) === null) throw new AppError("Unité non compatible avec cet aliment.");
  const [row] = await ctx.db
    .update(pantryItems)
    .set(data)
    .where(and(eq(pantryItems.id, id), eq(pantryItems.householdId, ctx.householdId)))
    .returning();
  if (!row) throw notFound("Aliment");
  return row;
}

/** Retire une quantité (aliment utilisé hors planning). La ligne disparaît à zéro. */
export async function usePantryItem(ctx: HouseholdCtx, id: string, quantity: number): Promise<void> {
  assertRole(ctx, "editor");
  if (!(quantity > 0)) throw new AppError("Quantité invalide.");
  const row = await ctx.db.query.pantryItems.findFirst({ where: and(eq(pantryItems.id, id), eq(pantryItems.householdId, ctx.householdId)) });
  if (!row) throw notFound("Aliment");
  const left = Math.round((row.quantity - quantity) * 1000) / 1000;
  if (left <= 0) await ctx.db.delete(pantryItems).where(eq(pantryItems.id, row.id));
  else await ctx.db.update(pantryItems).set({ quantity: left }).where(eq(pantryItems.id, row.id));
}

export async function deletePantryItem(ctx: HouseholdCtx, id: string): Promise<void> {
  assertRole(ctx, "editor");
  const res = await ctx.db
    .delete(pantryItems)
    .where(and(eq(pantryItems.id, id), eq(pantryItems.householdId, ctx.householdId)))
    .returning({ id: pantryItems.id });
  if (res.length === 0) throw notFound("Aliment");
}

/** Déduit du placard les besoins d'un repas cuisiné (lots à date limite proche en premier). */
export async function consumeNeeds(ctx: HouseholdCtx, needs: BaseNeed[]) {
  const [rows, ingredientsMap] = await Promise.all([listPantry(ctx), loadIngredients(ctx.db)]);
  const result = consumeFromPantry(toStocks(rows), needs, ingredientsMap);
  const toDelete = result.updates.filter((u) => u.quantity <= 0).map((u) => u.id);
  await ctx.db.transaction(async (tx) => {
    for (const u of result.updates.filter((x) => x.quantity > 0)) {
      await tx.update(pantryItems).set({ quantity: u.quantity }).where(and(eq(pantryItems.id, u.id), eq(pantryItems.householdId, ctx.householdId)));
    }
    if (toDelete.length) {
      await tx.delete(pantryItems).where(and(inArray(pantryItems.id, toDelete), eq(pantryItems.householdId, ctx.householdId)));
    }
  });
  return result;
}

/** Date limite par défaut suggérée selon la durée de conservation de l'aliment. */
export function suggestedExpiry(shelfLifeDays: number | null | undefined, today = todayInParis()): string | null {
  if (!shelfLifeDays || shelfLifeDays > 60) return null;
  return addDays(today, shelfLifeDays);
}
