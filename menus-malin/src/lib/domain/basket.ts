import type { IngredientInfo, PantryStock, PriceInfo } from "./types";
import { roundTo } from "./portions";
import { roundUpForPurchase, toBase } from "./units";

export interface BasketLine {
  ingredientId: string;
  /** Besoin total du planning (unité de base). */
  neededBase: number;
  /** Quantité couverte par le placard. */
  fromPantryBase: number;
  /** Manque exact à acheter. */
  shortfallBase: number;
  /** Quantité réellement achetée (arrondie au conditionnement). */
  purchaseBase: number;
  /** Nombre de conditionnements, si l'ingrédient est vendu emballé. */
  packs: number | null;
  /** Coût estimé en centimes, null si aucun prix n'est connu. */
  costCents: number | null;
  priceSource: PriceInfo["source"] | null;
  /** Reste après le repas (achat − manque), réutilisable dans d'autres recettes. */
  leftoverBase: number;
}

export interface Basket {
  lines: BasketLine[];
  totalCents: number;
  unknownPriceIngredientIds: string[];
  /** Valeur estimée des produits du placard utilisés. */
  pantryValueUsedCents: number;
}

/** Agrège les stocks du placard en unité de base ; les stocks inconvertibles sont ignorés. */
export function pantryAvailability(
  stocks: PantryStock[],
  ingredients: Map<string, IngredientInfo>,
): { available: Map<string, number>; unconvertible: PantryStock[] } {
  const available = new Map<string, number>();
  const unconvertible: PantryStock[] = [];
  for (const s of stocks) {
    const ing = ingredients.get(s.ingredientId);
    if (!ing || s.quantity <= 0) continue;
    const base = toBase(s.quantity, s.unit, ing);
    if (base === null) {
      unconvertible.push(s);
      continue;
    }
    available.set(s.ingredientId, roundTo((available.get(s.ingredientId) ?? 0) + base, 3));
  }
  return { available, unconvertible };
}

export function unitPriceCents(price: PriceInfo): number {
  return price.priceCents / price.perQuantity;
}

/** Coût d'achat d'une quantité manquante, avec arrondi au conditionnement. */
export function purchaseCost(
  shortfallBase: number,
  ingredient: IngredientInfo,
  price: PriceInfo | undefined,
): { purchaseBase: number; packs: number | null; costCents: number | null } {
  if (shortfallBase <= 1e-9) return { purchaseBase: 0, packs: ingredient.packSize ? 0 : null, costCents: 0 };
  let purchaseBase: number;
  let packs: number | null = null;
  if (ingredient.packSize && ingredient.packSize > 0) {
    packs = Math.ceil(roundTo(shortfallBase / ingredient.packSize, 6) - 1e-9);
    purchaseBase = roundTo(packs * ingredient.packSize, 3);
  } else {
    purchaseBase = roundUpForPurchase(shortfallBase, ingredient.baseUnit);
  }
  const costCents = price ? Math.round(purchaseBase * unitPriceCents(price)) : null;
  return { purchaseBase, packs, costCents };
}

/**
 * Calcule le panier : besoins − placard, arrondi aux conditionnements, coût estimé.
 * Le budget porte sur ce panier (ce qu'il reste à acheter), pas sur le coût théorique des recettes.
 */
export function computeBasket(
  needs: Map<string, number>,
  available: Map<string, number>,
  ingredients: Map<string, IngredientInfo>,
  prices: Map<string, PriceInfo>,
): Basket {
  const lines: BasketLine[] = [];
  let totalCents = 0;
  let pantryValueUsedCents = 0;
  const unknown: string[] = [];

  for (const [ingredientId, neededRaw] of needs) {
    const ingredient = ingredients.get(ingredientId);
    if (!ingredient) continue;
    const neededBase = roundTo(neededRaw, 3);
    if (neededBase <= 0) continue;
    const inPantry = available.get(ingredientId) ?? 0;
    const fromPantryBase = roundTo(Math.min(inPantry, neededBase), 3);
    const shortfallBase = roundTo(Math.max(0, neededBase - fromPantryBase), 3);
    const price = prices.get(ingredientId);
    const { purchaseBase, packs, costCents } = purchaseCost(shortfallBase, ingredient, price);

    if (shortfallBase > 0 && costCents === null) unknown.push(ingredientId);
    if (costCents) totalCents += costCents;
    if (price && fromPantryBase > 0) pantryValueUsedCents += Math.round(fromPantryBase * unitPriceCents(price));

    lines.push({
      ingredientId,
      neededBase,
      fromPantryBase,
      shortfallBase,
      purchaseBase,
      packs,
      costCents,
      priceSource: price?.source ?? null,
      leftoverBase: roundTo(purchaseBase - shortfallBase, 3),
    });
  }
  return { lines, totalCents, unknownPriceIngredientIds: unknown, pantryValueUsedCents };
}

export function formatEuros(cents: number, opts: { signed?: boolean } = {}): string {
  const value = cents / 100;
  const s = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(Math.abs(value));
  if (cents < 0) return `−${s}`;
  return opts.signed && cents > 0 ? `+${s}` : s;
}

/**
 * Coût des quantités réellement utilisées par une recette (sans arrondi au conditionnement).
 * Sert à comparer les recettes entre elles ; le budget, lui, porte sur le panier réel.
 */
export function usedIngredientsCost(
  needs: { ingredientId: string; quantityBase: number }[],
  prices: Map<string, PriceInfo>,
): { cents: number; complete: boolean } {
  let cents = 0;
  let complete = true;
  for (const n of needs) {
    const p = prices.get(n.ingredientId);
    if (!p) {
      complete = false;
      continue;
    }
    cents += n.quantityBase * unitPriceCents(p);
  }
  return { cents: Math.round(cents), complete };
}
