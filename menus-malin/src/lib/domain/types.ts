/**
 * Types du domaine métier, indépendants de la base de données.
 * Toutes les quantités « base » sont exprimées dans l'unité canonique de l'ingrédient
 * (g, ml ou pièce). Les montants sont en centimes d'euro (entiers).
 */

export const UNITS = ["g", "kg", "ml", "cl", "dl", "l", "cs", "cc", "pc"] as const;
export type Unit = (typeof UNITS)[number];

export const BASE_UNITS = ["g", "ml", "pc"] as const;
export type BaseUnit = (typeof BASE_UNITS)[number];

export const AISLES = [
  "fruits_legumes",
  "boucherie",
  "poissonnerie",
  "cremerie",
  "boulangerie",
  "epicerie_salee",
  "epicerie_sucree",
  "conserves",
  "surgeles",
  "condiments",
  "boissons",
  "hygiene_maison",
  "autre",
] as const;
export type Aisle = (typeof AISLES)[number];

/** Étiquettes nutritionnelles utilisées pour appliquer les régimes. */
export const INGREDIENT_TAGS = [
  "viande",
  "porc",
  "boeuf",
  "volaille",
  "poisson",
  "fruits_de_mer",
  "laitier",
  "lactose",
  "oeuf",
  "miel",
  "gluten",
  "alcool",
  "gelatine",
] as const;
export type IngredientTag = (typeof INGREDIENT_TAGS)[number];

/** Les 14 allergènes à déclaration obligatoire (règlement UE 1169/2011). */
export const ALLERGENS = [
  "gluten",
  "crustaces",
  "oeufs",
  "poissons",
  "arachides",
  "soja",
  "lait",
  "fruits_a_coque",
  "celeri",
  "moutarde",
  "sesame",
  "sulfites",
  "lupin",
  "mollusques",
] as const;
export type Allergen = (typeof ALLERGENS)[number];

export const DIETS = [
  "vegetarien",
  "vegan",
  "pescetarien",
  "sans_porc",
  "sans_boeuf",
  "sans_gluten",
  "sans_lactose",
  "sans_alcool",
] as const;
export type Diet = (typeof DIETS)[number];

export const EQUIPMENT = [
  "four",
  "plaques",
  "micro_ondes",
  "mixeur",
  "robot",
  "cuiseur_vapeur",
  "autocuiseur",
  "friteuse_air",
  "barbecue",
] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export const MEAL_SLOTS = ["dejeuner", "diner"] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export interface IngredientInfo {
  id: string;
  name: string;
  aisle: Aisle;
  baseUnit: BaseUnit;
  /** Poids moyen d'une pièce (permet pc <-> g). */
  gramsPerPiece?: number | null;
  /** Masse volumique en g/ml (permet ml <-> g). */
  densityGPerMl?: number | null;
  /** Taille du conditionnement habituel, en unité de base. null = vendu au détail. */
  packSize?: number | null;
  /** Nom d'une pièce : « gousse », « tranche »… */
  pieceName?: string | null;
  tags: IngredientTag[];
  allergens: Allergen[];
  /** Produit de base (sel, poivre…) que l'on suppose souvent disponible. */
  isStaple?: boolean;
}

export interface Quantity {
  quantity: number;
  unit: Unit;
}

export interface RecipeIngredientLine {
  ingredientId: string;
  /** null = « selon votre goût », pas de quantité mesurée. */
  quantity: number | null;
  unit: Unit;
  optional?: boolean;
  note?: string | null;
}

export interface RecipeForPlanning {
  id: string;
  title: string;
  servings: number;
  prepMinutes: number;
  cookMinutes: number;
  equipment: Equipment[];
  mealSlots: MealSlot[];
  /** Catégorie principale pour varier les menus (« legumineuses », « volaille »…). */
  mainCategory: string;
  ingredients: RecipeIngredientLine[];
}

export interface PantryStock {
  ingredientId: string;
  quantity: number;
  unit: Unit;
  /** Date limite au format AAAA-MM-JJ. */
  expiresOn?: string | null;
}

export interface PriceInfo {
  ingredientId: string;
  priceCents: number;
  /** Quantité (en unité de base de l'ingrédient) correspondant au prix. */
  perQuantity: number;
  source: "estimation" | "foyer";
}

export interface ExclusionRules {
  diets: Diet[];
  allergens: Allergen[];
  excludedIngredientIds: string[];
}

export interface Substitution {
  fromIngredientId: string;
  toIngredientId: string;
  /** Quantité de remplacement = quantité d'origine (en base) × ratio. */
  ratio: number;
  note?: string | null;
}

export interface MealSubstitution {
  fromIngredientId: string;
  toIngredientId: string;
  ratio: number;
}

export interface PlannedMealInput {
  date: string;
  slot: MealSlot;
  recipeId: string;
  servings: number;
  locked?: boolean;
  substitutions?: MealSubstitution[];
}
