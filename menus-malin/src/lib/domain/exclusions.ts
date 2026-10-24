import type { Allergen, Diet, ExclusionRules, IngredientInfo, IngredientTag, RecipeForPlanning } from "./types";

/** Étiquettes interdites par chaque régime. */
export const DIET_FORBIDDEN_TAGS: Record<Diet, IngredientTag[]> = {
  vegetarien: ["viande", "porc", "boeuf", "volaille", "poisson", "fruits_de_mer", "gelatine"],
  vegan: ["viande", "porc", "boeuf", "volaille", "poisson", "fruits_de_mer", "gelatine", "laitier", "lactose", "oeuf", "miel"],
  pescetarien: ["viande", "porc", "boeuf", "volaille", "gelatine"],
  sans_porc: ["porc", "gelatine"],
  sans_boeuf: ["boeuf"],
  sans_gluten: ["gluten"],
  sans_lactose: ["lactose"],
  sans_alcool: ["alcool"],
};

export const DIET_LABELS: Record<Diet, string> = {
  vegetarien: "Végétarien",
  vegan: "Végétalien (vegan)",
  pescetarien: "Pescétarien",
  sans_porc: "Sans porc",
  sans_boeuf: "Sans bœuf",
  sans_gluten: "Sans gluten",
  sans_lactose: "Sans lactose",
  sans_alcool: "Sans alcool",
};

export const ALLERGEN_LABELS: Record<Allergen, string> = {
  gluten: "Gluten",
  crustaces: "Crustacés",
  oeufs: "Œufs",
  poissons: "Poissons",
  arachides: "Arachides",
  soja: "Soja",
  lait: "Lait",
  fruits_a_coque: "Fruits à coque",
  celeri: "Céleri",
  moutarde: "Moutarde",
  sesame: "Sésame",
  sulfites: "Sulfites",
  lupin: "Lupin",
  mollusques: "Mollusques",
};

/** Correspondance allergène → étiquettes : un ingrédient « laitier » contient du lait, etc. */
const ALLERGEN_IMPLIED_BY_TAGS: Partial<Record<Allergen, IngredientTag[]>> = {
  gluten: ["gluten"],
  lait: ["laitier", "lactose"],
  oeufs: ["oeuf"],
  poissons: ["poisson"],
  crustaces: ["fruits_de_mer"],
  mollusques: ["fruits_de_mer"],
};

export type ExclusionReason =
  | { kind: "diet"; diet: Diet; ingredientId: string }
  | { kind: "allergen"; allergen: Allergen; ingredientId: string }
  | { kind: "refused"; ingredientId: string };

/** Vérifie si un ingrédient est autorisé. Les raisons listent toutes les règles enfreintes. */
export function checkIngredient(ingredient: IngredientInfo, rules: ExclusionRules): ExclusionReason[] {
  const reasons: ExclusionReason[] = [];
  if (rules.excludedIngredientIds.includes(ingredient.id)) {
    reasons.push({ kind: "refused", ingredientId: ingredient.id });
  }
  for (const diet of rules.diets) {
    const forbidden = DIET_FORBIDDEN_TAGS[diet] ?? [];
    if (ingredient.tags.some((t) => forbidden.includes(t))) {
      reasons.push({ kind: "diet", diet, ingredientId: ingredient.id });
    }
  }
  for (const allergen of rules.allergens) {
    const implied = ALLERGEN_IMPLIED_BY_TAGS[allergen] ?? [];
    if (ingredient.allergens.includes(allergen) || ingredient.tags.some((t) => implied.includes(t))) {
      reasons.push({ kind: "allergen", allergen, ingredientId: ingredient.id });
    }
  }
  return reasons;
}

export function isIngredientAllowed(ingredient: IngredientInfo, rules: ExclusionRules): boolean {
  return checkIngredient(ingredient, rules).length === 0;
}

export interface RecipeCheck {
  allowed: boolean;
  reasons: ExclusionReason[];
  /** Ingrédients facultatifs retirés car non compatibles. */
  removedOptional: string[];
}

/**
 * Applique les exclusions à une recette. Un ingrédient obligatoire non autorisé exclut la
 * recette ; un ingrédient facultatif non autorisé est simplement retiré. Un ingrédient
 * inconnu (absent du référentiel) exclut la recette par prudence.
 */
export function checkRecipe(
  recipe: Pick<RecipeForPlanning, "ingredients">,
  ingredients: Map<string, IngredientInfo>,
  rules: ExclusionRules,
): RecipeCheck {
  const reasons: ExclusionReason[] = [];
  const removedOptional: string[] = [];
  for (const line of recipe.ingredients) {
    const ingredient = ingredients.get(line.ingredientId);
    if (!ingredient) {
      reasons.push({ kind: "refused", ingredientId: line.ingredientId });
      continue;
    }
    const r = checkIngredient(ingredient, rules);
    if (r.length === 0) continue;
    if (line.optional) removedOptional.push(line.ingredientId);
    else reasons.push(...r);
  }
  return { allowed: reasons.length === 0, reasons, removedOptional };
}

export interface PlanningConstraints {
  rules: ExclusionRules;
  maxPrepMinutes?: number | null;
  equipment?: string[] | null;
}

export interface FilteredRecipe<R extends RecipeForPlanning = RecipeForPlanning> {
  recipe: R;
  removedOptional: string[];
}

/** Filtre les recettes selon exclusions, temps de préparation total et équipement disponible. */
export function filterRecipes<R extends RecipeForPlanning>(
  recipes: R[],
  ingredients: Map<string, IngredientInfo>,
  constraints: PlanningConstraints,
): { allowed: FilteredRecipe<R>[]; rejected: { recipe: R; reason: "exclusion" | "temps" | "equipement" }[] } {
  const allowed: FilteredRecipe<R>[] = [];
  const rejected: { recipe: R; reason: "exclusion" | "temps" | "equipement" }[] = [];
  const equipment = constraints.equipment ? new Set(constraints.equipment) : null;

  for (const recipe of recipes) {
    const check = checkRecipe(recipe, ingredients, constraints.rules);
    if (!check.allowed) {
      rejected.push({ recipe, reason: "exclusion" });
      continue;
    }
    if (constraints.maxPrepMinutes && recipe.prepMinutes + recipe.cookMinutes > constraints.maxPrepMinutes) {
      rejected.push({ recipe, reason: "temps" });
      continue;
    }
    if (equipment && recipe.equipment.some((e) => !equipment.has(e))) {
      rejected.push({ recipe, reason: "equipement" });
      continue;
    }
    allowed.push({ recipe, removedOptional: check.removedOptional });
  }
  return { allowed, rejected };
}

export function describeReason(reason: ExclusionReason, ingredients: Map<string, IngredientInfo>): string {
  const name = ingredients.get(reason.ingredientId)?.name ?? "ingrédient inconnu";
  switch (reason.kind) {
    case "diet":
      return `${name} : incompatible avec « ${DIET_LABELS[reason.diet]} »`;
    case "allergen":
      return `${name} : contient ou peut contenir ${ALLERGEN_LABELS[reason.allergen].toLowerCase()}`;
    case "refused":
      return `${name} : aliment refusé par le foyer`;
  }
}

export const ALLERGY_DISCLAIMER =
  "Menus Malin écarte les recettes selon les informations de sa base d'ingrédients, mais ne peut pas garantir l'absence d'allergènes. Vérifiez toujours la liste des ingrédients et les mentions « peut contenir » sur les emballages.";
