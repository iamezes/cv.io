import type { BaseUnit, IngredientInfo, Unit } from "./types";

type UnitKind = "mass" | "volume" | "count";

const UNIT_DEFS: Record<Unit, { kind: UnitKind; factor: number; label: string; plural: string }> = {
  g: { kind: "mass", factor: 1, label: "g", plural: "g" },
  kg: { kind: "mass", factor: 1000, label: "kg", plural: "kg" },
  ml: { kind: "volume", factor: 1, label: "ml", plural: "ml" },
  cl: { kind: "volume", factor: 10, label: "cl", plural: "cl" },
  dl: { kind: "volume", factor: 100, label: "dl", plural: "dl" },
  l: { kind: "volume", factor: 1000, label: "l", plural: "l" },
  cs: { kind: "volume", factor: 15, label: "c. à soupe", plural: "c. à soupe" },
  cc: { kind: "volume", factor: 5, label: "c. à café", plural: "c. à café" },
  pc: { kind: "count", factor: 1, label: "pièce", plural: "pièces" },
};

const KIND_BASE: Record<UnitKind, BaseUnit> = { mass: "g", volume: "ml", count: "pc" };

export function unitKind(unit: Unit): UnitKind {
  return UNIT_DEFS[unit].kind;
}

export function isUnit(value: string): value is Unit {
  return value in UNIT_DEFS;
}

/** Unités proposées à la saisie pour un ingrédient (celles qui sont convertibles). */
export function compatibleUnits(ingredient: Pick<IngredientInfo, "baseUnit" | "gramsPerPiece" | "densityGPerMl">): Unit[] {
  return (Object.keys(UNIT_DEFS) as Unit[]).filter((u) => toBase(1, u, ingredient) !== null);
}

/**
 * Convertit une quantité vers l'unité de base de l'ingrédient.
 * Retourne null si la conversion est impossible (unités incompatibles sans facteur connu).
 */
export function toBase(
  quantity: number,
  unit: Unit,
  ingredient: Pick<IngredientInfo, "baseUnit" | "gramsPerPiece" | "densityGPerMl">,
): number | null {
  const def = UNIT_DEFS[unit];
  if (!def) return null;
  const inKindBase = quantity * def.factor; // g, ml ou pc
  const fromBase = KIND_BASE[def.kind];
  return convertBetweenBases(inKindBase, fromBase, ingredient.baseUnit, ingredient);
}

/** Convertit une quantité exprimée dans l'unité de base de l'ingrédient vers une autre unité. */
export function fromBase(
  quantityBase: number,
  unit: Unit,
  ingredient: Pick<IngredientInfo, "baseUnit" | "gramsPerPiece" | "densityGPerMl">,
): number | null {
  const def = UNIT_DEFS[unit];
  if (!def) return null;
  const targetBase = KIND_BASE[def.kind];
  const converted = convertBetweenBases(quantityBase, ingredient.baseUnit, targetBase, ingredient);
  return converted === null ? null : converted / def.factor;
}

function convertBetweenBases(
  value: number,
  from: BaseUnit,
  to: BaseUnit,
  ingredient: Pick<IngredientInfo, "gramsPerPiece" | "densityGPerMl">,
): number | null {
  if (from === to) return value;
  const grams = toGrams(value, from, ingredient);
  if (grams === null) return null;
  return gramsTo(grams, to, ingredient);
}

function toGrams(value: number, from: BaseUnit, ing: Pick<IngredientInfo, "gramsPerPiece" | "densityGPerMl">): number | null {
  if (from === "g") return value;
  if (from === "pc") return ing.gramsPerPiece ? value * ing.gramsPerPiece : null;
  return ing.densityGPerMl ? value * ing.densityGPerMl : null;
}

function gramsTo(grams: number, to: BaseUnit, ing: Pick<IngredientInfo, "gramsPerPiece" | "densityGPerMl">): number | null {
  if (to === "g") return grams;
  if (to === "pc") return ing.gramsPerPiece ? grams / ing.gramsPerPiece : null;
  return ing.densityGPerMl ? grams / ing.densityGPerMl : null;
}

/** Arrondit une quantité de base pour l'achat : pièces entières, masses et volumes arrondis vers le haut. */
export function roundUpForPurchase(quantityBase: number, baseUnit: BaseUnit): number {
  if (quantityBase <= 0) return 0;
  const q = Math.round(quantityBase * 1000) / 1000; // neutralise les erreurs flottantes
  if (baseUnit === "pc") return Math.ceil(q - 1e-9);
  const step = q < 100 ? 5 : q < 1000 ? 10 : 50;
  return Math.ceil(q / step - 1e-9) * step;
}

/** Arrondi lisible pour l'affichage en cuisine (recettes). */
export function roundForDisplay(quantity: number, unit: Unit): number {
  if (quantity <= 0) return 0;
  const kind = unitKind(unit);
  if (kind === "count" || unit === "cs" || unit === "cc") {
    // demi-unités : 1,5 œuf, 2,5 c. à soupe
    return Math.max(0.5, Math.round(quantity * 2) / 2);
  }
  if (unit === "kg" || unit === "l") return Math.round(quantity * 100) / 100;
  if (unit === "cl" || unit === "dl") return Math.round(quantity * 10) / 10;
  if (quantity < 10) return Math.round(quantity * 2) / 2;
  if (quantity < 100) return Math.round(quantity);
  return Math.round(quantity / 5) * 5;
}

const numberFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

export function formatNumber(n: number): string {
  return numberFormat.format(n);
}

export function unitLabel(unit: Unit, quantity: number, pieceName?: string | null): string {
  const def = UNIT_DEFS[unit];
  if (unit === "pc") {
    if (pieceName) return quantity > 1 ? pluralizeFr(pieceName) : pieceName;
    return "";
  }
  return quantity > 1 ? def.plural : def.label;
}

function pluralizeFr(word: string): string {
  if (/[sxz]$/.test(word)) return word;
  if (/(au|eu)$/.test(word)) return `${word}x`;
  return word
    .split(" ")
    .map((w, i) => (i === 0 ? `${w}s` : w))
    .join(" ");
}

/** Met en forme une quantité exprimée en unité quelconque : « 1,5 kg », « 3 gousses », « 2 ». */
export function formatQuantity(quantity: number, unit: Unit, pieceName?: string | null): string {
  const rounded = roundForDisplay(quantity, unit);
  const label = unitLabel(unit, rounded, pieceName);
  return label ? `${formatNumber(rounded)} ${label}` : formatNumber(rounded);
}

/** Met en forme une quantité de base en choisissant l'unité la plus lisible (g → kg, ml → l). */
export function formatBaseQuantity(
  quantityBase: number,
  ingredient: Pick<IngredientInfo, "baseUnit" | "pieceName">,
): string {
  if (ingredient.baseUnit === "g" && quantityBase >= 1000) return formatQuantity(quantityBase / 1000, "kg");
  if (ingredient.baseUnit === "ml" && quantityBase >= 1000) return formatQuantity(quantityBase / 1000, "l");
  if (ingredient.baseUnit === "ml" && quantityBase >= 100 && quantityBase % 10 === 0) {
    return formatQuantity(quantityBase / 10, "cl");
  }
  return formatQuantity(quantityBase, ingredient.baseUnit, ingredient.pieceName);
}

export function unitOptions(): { value: Unit; label: string }[] {
  return (Object.keys(UNIT_DEFS) as Unit[]).map((u) => ({ value: u, label: UNIT_DEFS[u].label }));
}
