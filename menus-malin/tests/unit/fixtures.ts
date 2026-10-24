import type { IngredientInfo, PriceInfo, RecipeForPlanning } from "@/lib/domain/types";

const ing = (i: Partial<IngredientInfo> & Pick<IngredientInfo, "id" | "name" | "baseUnit">): IngredientInfo => ({
  aisle: "epicerie_salee",
  tags: [],
  allergens: [],
  ...i,
});

export const INGREDIENTS: IngredientInfo[] = [
  ing({ id: "pates", name: "Pâtes", baseUnit: "g", packSize: 500, tags: ["gluten"], allergens: ["gluten"] }),
  ing({ id: "riz", name: "Riz", baseUnit: "g", packSize: 1000 }),
  ing({ id: "tomate", name: "Tomate", baseUnit: "g", gramsPerPiece: 120, aisle: "fruits_legumes" }),
  ing({ id: "oignon", name: "Oignon", baseUnit: "g", gramsPerPiece: 100, aisle: "fruits_legumes" }),
  ing({ id: "oeuf", name: "Œuf", baseUnit: "pc", gramsPerPiece: 60, packSize: 6, aisle: "cremerie", tags: ["oeuf"], allergens: ["oeufs"], pieceName: "œuf" }),
  ing({ id: "lait", name: "Lait", baseUnit: "ml", densityGPerMl: 1.03, packSize: 1000, aisle: "cremerie", tags: ["laitier", "lactose"], allergens: ["lait"] }),
  ing({ id: "boeuf", name: "Bœuf haché", baseUnit: "g", packSize: 500, aisle: "boucherie", tags: ["viande", "boeuf"] }),
  ing({ id: "lentilles", name: "Lentilles vertes", baseUnit: "g", packSize: 500 }),
  ing({ id: "lardons", name: "Lardons", baseUnit: "g", packSize: 200, aisle: "boucherie", tags: ["viande", "porc"] }),
  ing({ id: "parmesan", name: "Parmesan", baseUnit: "g", packSize: 100, aisle: "cremerie", tags: ["laitier", "lactose"], allergens: ["lait"] }),
  ing({ id: "huile", name: "Huile d'olive", baseUnit: "ml", densityGPerMl: 0.92, packSize: 750, aisle: "condiments" }),
  ing({ id: "sel", name: "Sel", baseUnit: "g", packSize: 1000, aisle: "condiments", isStaple: true }),
  ing({ id: "saumon", name: "Saumon", baseUnit: "g", packSize: 250, aisle: "poissonnerie", tags: ["poisson"], allergens: ["poissons"] }),
  ing({ id: "pdt", name: "Pommes de terre", baseUnit: "g", gramsPerPiece: 150, packSize: 2500, aisle: "fruits_legumes" }),
  ing({ id: "noix", name: "Noix", baseUnit: "g", packSize: 125, allergens: ["fruits_a_coque"] }),
];

export const INGREDIENT_MAP = new Map(INGREDIENTS.map((i) => [i.id, i]));

const price = (ingredientId: string, priceCents: number, perQuantity: number): PriceInfo => ({
  ingredientId,
  priceCents,
  perQuantity,
  source: "estimation",
});

export const PRICES = new Map<string, PriceInfo>(
  [
    price("pates", 100, 500),
    price("riz", 200, 1000),
    price("tomate", 300, 1000),
    price("oignon", 200, 1000),
    price("oeuf", 210, 6),
    price("lait", 110, 1000),
    price("boeuf", 650, 500),
    price("lentilles", 180, 500),
    price("lardons", 250, 200),
    price("parmesan", 350, 100),
    price("huile", 750, 750),
    price("sel", 60, 1000),
    price("saumon", 800, 250),
    price("pdt", 375, 2500),
    price("noix", 300, 125),
  ].map((p) => [p.ingredientId, p]),
);

const recipe = (r: Partial<RecipeForPlanning> & Pick<RecipeForPlanning, "id" | "title" | "ingredients">): RecipeForPlanning => ({
  servings: 4,
  prepMinutes: 15,
  cookMinutes: 15,
  equipment: ["plaques"],
  mealSlots: ["dejeuner", "diner"],
  mainCategory: "autre",
  ...r,
});

export const RECIPES: RecipeForPlanning[] = [
  recipe({
    id: "bolo",
    title: "Pâtes bolognaise",
    mainCategory: "boeuf",
    ingredients: [
      { ingredientId: "pates", quantity: 400, unit: "g" },
      { ingredientId: "boeuf", quantity: 400, unit: "g" },
      { ingredientId: "tomate", quantity: 4, unit: "pc" },
      { ingredientId: "oignon", quantity: 1, unit: "pc" },
      { ingredientId: "huile", quantity: 2, unit: "cs" },
      { ingredientId: "parmesan", quantity: 40, unit: "g", optional: true },
    ],
  }),
  recipe({
    id: "carbo",
    title: "Pâtes carbonara",
    mainCategory: "porc",
    ingredients: [
      { ingredientId: "pates", quantity: 400, unit: "g" },
      { ingredientId: "lardons", quantity: 200, unit: "g" },
      { ingredientId: "oeuf", quantity: 3, unit: "pc" },
      { ingredientId: "parmesan", quantity: 50, unit: "g" },
      { ingredientId: "sel", quantity: null, unit: "g" },
    ],
  }),
  recipe({
    id: "dahl",
    title: "Dahl de lentilles",
    mainCategory: "legumineuses",
    ingredients: [
      { ingredientId: "lentilles", quantity: 300, unit: "g" },
      { ingredientId: "tomate", quantity: 3, unit: "pc" },
      { ingredientId: "oignon", quantity: 1, unit: "pc" },
      { ingredientId: "riz", quantity: 250, unit: "g" },
      { ingredientId: "huile", quantity: 1, unit: "cs" },
    ],
  }),
  recipe({
    id: "omelette",
    title: "Omelette aux pommes de terre",
    mainCategory: "oeufs",
    ingredients: [
      { ingredientId: "oeuf", quantity: 8, unit: "pc" },
      { ingredientId: "pdt", quantity: 600, unit: "g" },
      { ingredientId: "oignon", quantity: 1, unit: "pc" },
      { ingredientId: "huile", quantity: 3, unit: "cs" },
    ],
  }),
  recipe({
    id: "saumon-riz",
    title: "Saumon et riz",
    mainCategory: "poisson",
    equipment: ["four"],
    ingredients: [
      { ingredientId: "saumon", quantity: 500, unit: "g" },
      { ingredientId: "riz", quantity: 300, unit: "g" },
      { ingredientId: "huile", quantity: 1, unit: "cs" },
    ],
  }),
  recipe({
    id: "pdt-sautees",
    title: "Pommes de terre sautées, œuf au plat",
    mainCategory: "oeufs",
    ingredients: [
      { ingredientId: "pdt", quantity: 1000, unit: "g" },
      { ingredientId: "oeuf", quantity: 4, unit: "pc" },
      { ingredientId: "oignon", quantity: 1, unit: "pc" },
      { ingredientId: "noix", quantity: 30, unit: "g", optional: true },
    ],
  }),
  recipe({
    id: "riz-tomate",
    title: "Riz à la tomate",
    mainCategory: "cereales",
    prepMinutes: 10,
    cookMinutes: 20,
    ingredients: [
      { ingredientId: "riz", quantity: 300, unit: "g" },
      { ingredientId: "tomate", quantity: 5, unit: "pc" },
      { ingredientId: "oignon", quantity: 1, unit: "pc" },
    ],
  }),
  recipe({
    id: "gratin",
    title: "Gratin long",
    mainCategory: "legumes",
    prepMinutes: 30,
    cookMinutes: 60,
    equipment: ["four"],
    ingredients: [
      { ingredientId: "pdt", quantity: 1200, unit: "g" },
      { ingredientId: "lait", quantity: 50, unit: "cl" },
    ],
  }),
];

export const RECIPE_MAP = new Map(RECIPES.map((r) => [r.id, r]));

export const NO_RULES = { diets: [], allergens: [], excludedIngredientIds: [] };
