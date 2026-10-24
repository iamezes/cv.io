import type { Equipment, MealSlot, Unit } from "@/lib/domain/types";

export interface SeedRecipe {
  id: string;
  title: string;
  description: string;
  emoji: string;
  servings: number;
  prepMinutes: number;
  cookMinutes: number;
  difficulty: "facile" | "moyen" | "elabore";
  mealSlots: MealSlot[];
  equipment: Equipment[];
  mainCategory: string;
  tags: string[];
  /** [ingrédient, quantité (null = selon votre goût), unité, « opt » pour facultatif, note] */
  ingredients: [string, number | null, Unit, ("opt" | "")?, string?][];
  steps: string[];
}

const BOTH: MealSlot[] = ["dejeuner", "diner"];
const SP: SeedRecipe["ingredients"] = [
  ["sel", null, "g"],
  ["poivre", null, "g"],
];

export const SEED_RECIPES: SeedRecipe[] = [
  {
    id: "spaghetti-bolognaise",
    title: "Spaghetti bolognaise",
    description: "Le classique familial, sauce mijotée tomate et bœuf.",
    emoji: "🍝",
    servings: 4, prepMinutes: 15, cookMinutes: 30, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "boeuf", tags: ["familial", "batch"],
    ingredients: [
      ["spaghetti", 400, "g"], ["boeuf-hache", 400, "g"], ["tomates-concassees", 400, "g"], ["oignon", 1, "pc"],
      ["carotte", 1, "pc"], ["ail", 2, "pc"], ["huile-olive", 2, "cs"], ["herbes-provence", 1, "cc"],
      ["parmesan", 40, "g", "opt"], ...SP,
    ],
    steps: [
      "Émincez l'oignon, l'ail et râpez la carotte.",
      "Faites-les revenir 5 min dans l'huile, puis ajoutez le bœuf et faites-le dorer.",
      "Ajoutez les tomates et les herbes, salez, poivrez et laissez mijoter 20 min.",
      "Faites cuire les spaghetti, égouttez et servez avec la sauce et le parmesan.",
    ],
  },
  {
    id: "dahl-lentilles-corail",
    title: "Dahl de lentilles corail",
    description: "Lentilles fondantes au lait de coco et aux épices douces, servies avec du riz.",
    emoji: "🍛",
    servings: 4, prepMinutes: 10, cookMinutes: 25, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "legumineuses", tags: ["vegan", "economique"],
    ingredients: [
      ["lentilles-corail", 300, "g"], ["lait-coco", 400, "ml"], ["tomates-concassees", 400, "g"], ["oignon", 1, "pc"],
      ["ail", 2, "pc"], ["gingembre", 10, "g"], ["curry", 2, "cc"], ["riz", 250, "g"], ["huile-tournesol", 1, "cs"],
      ["coriandre", 0.5, "pc", "opt"], ["sel", null, "g"],
    ],
    steps: [
      "Faites revenir l'oignon, l'ail et le gingembre hachés dans l'huile avec le curry.",
      "Ajoutez les lentilles rincées, les tomates, le lait de coco et 30 cl d'eau.",
      "Laissez cuire 20 min à feu doux en remuant, jusqu'à ce que les lentilles fondent.",
      "Pendant ce temps, faites cuire le riz. Servez parsemé de coriandre.",
    ],
  },
  {
    id: "tortilla-pommes-de-terre",
    title: "Tortilla aux pommes de terre",
    description: "Omelette épaisse à l'espagnole, à servir chaude ou froide.",
    emoji: "🥔",
    servings: 4, prepMinutes: 15, cookMinutes: 25, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "oeufs", tags: ["vegetarien", "sans gluten"],
    ingredients: [
      ["oeuf", 8, "pc"], ["pomme-de-terre", 600, "g"], ["oignon", 1, "pc"], ["huile-olive", 4, "cs"],
      ["salade", 1, "pc", "opt", "en accompagnement"], ...SP,
    ],
    steps: [
      "Coupez les pommes de terre en fines rondelles et l'oignon en lamelles.",
      "Faites-les cuire 15 min à feu moyen dans l'huile, à couvert.",
      "Battez les œufs, salez, poivrez, ajoutez les pommes de terre égouttées.",
      "Versez dans la poêle, cuisez 5 min, retournez à l'aide d'une assiette et cuisez encore 3 min.",
    ],
  },
  {
    id: "poulet-curry-coco",
    title: "Poulet au curry et lait de coco",
    description: "Émincé de poulet crémeux et parfumé, avec du riz.",
    emoji: "🍗",
    servings: 4, prepMinutes: 10, cookMinutes: 25, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "volaille", tags: ["sans gluten", "sans lactose"],
    ingredients: [
      ["poulet-filet", 500, "g"], ["lait-coco", 400, "ml"], ["oignon", 1, "pc"], ["curry", 2, "cc"],
      ["courgette", 1, "pc"], ["riz", 300, "g"], ["huile-tournesol", 1, "cs"], ["coriandre", 0.5, "pc", "opt"], ["sel", null, "g"],
    ],
    steps: [
      "Coupez le poulet en morceaux, l'oignon et la courgette en dés.",
      "Faites dorer le poulet et l'oignon dans l'huile, saupoudrez de curry.",
      "Ajoutez la courgette et le lait de coco, laissez mijoter 15 min.",
      "Servez avec le riz cuit et la coriandre ciselée.",
    ],
  },
  {
    id: "gratin-pates-jambon",
    title: "Gratin de pâtes au jambon",
    description: "Pâtes gratinées à la crème, un plat réconfortant prêt en 35 minutes.",
    emoji: "🧀",
    servings: 4, prepMinutes: 10, cookMinutes: 25, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques", "four"],
    mainCategory: "porc", tags: ["enfants"],
    ingredients: [
      ["pates", 400, "g"], ["jambon", 4, "pc"], ["creme-fraiche", 200, "g"], ["emmental", 100, "g"], ["lait", 10, "cl"], ...SP,
    ],
    steps: [
      "Préchauffez le four à 200 °C et faites cuire les pâtes 2 min de moins que le temps indiqué.",
      "Mélangez les pâtes égouttées avec le jambon coupé, la crème et le lait. Salez, poivrez.",
      "Versez dans un plat, couvrez d'emmental et enfournez 15 min.",
    ],
  },
  {
    id: "quiche-lorraine",
    title: "Quiche lorraine",
    description: "Lardons, œufs et crème sur pâte brisée.",
    emoji: "🥧",
    servings: 4, prepMinutes: 15, cookMinutes: 35, difficulty: "facile", mealSlots: BOTH, equipment: ["four", "plaques"],
    mainCategory: "porc", tags: [],
    ingredients: [
      ["pate-brisee", 1, "pc"], ["lardons", 200, "g"], ["oeuf", 3, "pc"], ["creme-fraiche", 200, "g"], ["lait", 20, "cl"],
      ["emmental", 60, "g", "opt"], ["salade", 1, "pc", "opt", "en accompagnement"], ...SP,
    ],
    steps: [
      "Préchauffez le four à 180 °C. Étalez la pâte dans un moule et piquez le fond.",
      "Faites revenir les lardons à sec 5 min et répartissez-les sur la pâte.",
      "Battez les œufs avec la crème et le lait, poivrez (peu de sel), versez sur les lardons.",
      "Parsemez d'emmental et enfournez 35 min. Servez avec la salade.",
    ],
  },
  {
    id: "veloute-poireaux",
    title: "Velouté poireaux et pommes de terre",
    description: "Soupe douce et économique, idéale le soir.",
    emoji: "🥣",
    servings: 4, prepMinutes: 15, cookMinutes: 25, difficulty: "facile", mealSlots: ["diner"], equipment: ["plaques", "mixeur"],
    mainCategory: "legumes", tags: ["economique", "vegetarien"],
    ingredients: [
      ["poireau", 3, "pc"], ["pomme-de-terre", 400, "g"], ["bouillon", 1, "pc", "opt"], ["creme-fraiche", 50, "g", "opt"],
      ["baguette", 1, "pc", "opt", "en accompagnement"], ...SP,
    ],
    steps: [
      "Lavez et émincez les poireaux, épluchez et coupez les pommes de terre.",
      "Couvrez d'1 litre d'eau avec le cube de bouillon et laissez cuire 25 min.",
      "Mixez, rectifiez l'assaisonnement et ajoutez la crème au moment de servir.",
    ],
  },
  {
    id: "chili-sin-carne",
    title: "Chili sin carne",
    description: "Haricots rouges, maïs et poivron mijotés aux épices, avec du riz.",
    emoji: "🌶️",
    servings: 4, prepMinutes: 15, cookMinutes: 25, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "legumineuses", tags: ["vegan", "sans gluten", "economique"],
    ingredients: [
      ["haricots-rouges", 500, "g"], ["tomates-concassees", 400, "g"], ["mais", 285, "g"], ["oignon", 1, "pc"], ["poivron", 1, "pc"],
      ["ail", 2, "pc"], ["cumin", 1, "cc"], ["paprika", 1, "cc"], ["riz", 250, "g"], ["huile-tournesol", 1, "cs"], ["sel", null, "g"],
    ],
    steps: [
      "Faites revenir l'oignon, l'ail et le poivron émincés dans l'huile avec les épices.",
      "Ajoutez les tomates, les haricots rouges et le maïs égouttés.",
      "Laissez mijoter 20 min. Servez avec le riz.",
    ],
  },
  {
    id: "chili-con-carne",
    title: "Chili con carne",
    description: "Bœuf haché, haricots rouges et épices, un plat complet.",
    emoji: "🫘",
    servings: 4, prepMinutes: 15, cookMinutes: 30, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "boeuf", tags: ["sans gluten", "batch"],
    ingredients: [
      ["boeuf-hache", 400, "g"], ["haricots-rouges", 250, "g"], ["tomates-concassees", 400, "g"], ["oignon", 1, "pc"],
      ["poivron", 1, "pc"], ["cumin", 1, "cc"], ["paprika", 1, "cc"], ["riz", 250, "g"], ["huile-tournesol", 1, "cs"], ["sel", null, "g"],
    ],
    steps: [
      "Faites dorer l'oignon et le poivron dans l'huile, ajoutez la viande et les épices.",
      "Ajoutez les tomates et les haricots égouttés, laissez mijoter 25 min.",
      "Servez avec le riz.",
    ],
  },
  {
    id: "saumon-riz-brocoli",
    title: "Saumon, riz et brocoli au citron",
    description: "Un plat simple et équilibré prêt en 25 minutes.",
    emoji: "🐟",
    servings: 4, prepMinutes: 10, cookMinutes: 15, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "poisson", tags: ["sans gluten", "sans lactose"],
    ingredients: [
      ["saumon", 500, "g"], ["riz", 300, "g"], ["brocoli", 400, "g"], ["citron", 1, "pc"], ["huile-olive", 1, "cs"], ...SP,
    ],
    steps: [
      "Faites cuire le riz. Détaillez le brocoli en fleurettes et cuisez-le 6 min à l'eau bouillante salée.",
      "Saisissez les pavés de saumon 4 min de chaque côté dans l'huile.",
      "Arrosez de jus de citron, salez, poivrez et servez.",
    ],
  },
  {
    id: "croque-monsieur",
    title: "Croque-monsieur et salade",
    description: "Le dîner express que tout le monde aime.",
    emoji: "🥪",
    servings: 4, prepMinutes: 10, cookMinutes: 10, difficulty: "facile", mealSlots: ["diner"], equipment: ["four"],
    mainCategory: "porc", tags: ["enfants", "rapide"],
    ingredients: [
      ["pain-de-mie", 200, "g"], ["jambon", 4, "pc"], ["emmental", 100, "g"], ["beurre", 30, "g"], ["salade", 1, "pc"],
      ["vinaigre", 1, "cs"], ["huile-tournesol", 2, "cs"],
    ],
    steps: [
      "Préchauffez le four à 220 °C. Beurrez les tranches de pain sur une face.",
      "Garnissez de jambon et d'emmental, refermez et ajoutez un peu d'emmental dessus.",
      "Enfournez 10 min. Servez avec la salade assaisonnée.",
    ],
  },
  {
    id: "salade-pates-thon",
    title: "Salade de pâtes au thon",
    description: "Fraîche et rassasiante, parfaite pour le déjeuner ou la boîte à lunch.",
    emoji: "🥗",
    servings: 4, prepMinutes: 15, cookMinutes: 10, difficulty: "facile", mealSlots: ["dejeuner"], equipment: ["plaques"],
    mainCategory: "poisson", tags: ["rapide", "a emporter"],
    ingredients: [
      ["pates", 300, "g"], ["thon", 280, "g"], ["tomate", 3, "pc"], ["mais", 285, "g"], ["vinaigre", 2, "cs"],
      ["huile-olive", 3, "cs"], ["basilic", 0.5, "pc", "opt"], ...SP,
    ],
    steps: [
      "Faites cuire les pâtes, égouttez-les et passez-les sous l'eau froide.",
      "Mélangez avec le thon émietté, les tomates en dés et le maïs.",
      "Assaisonnez avec l'huile, le vinaigre, le sel, le poivre et le basilic.",
    ],
  },
  {
    id: "couscous-legumes",
    title: "Couscous de légumes aux pois chiches",
    description: "Légumes mijotés au cumin et semoule, version végétale.",
    emoji: "🥕",
    servings: 4, prepMinutes: 20, cookMinutes: 30, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "legumineuses", tags: ["vegan"],
    ingredients: [
      ["semoule", 300, "g"], ["pois-chiches", 265, "g"], ["carotte", 3, "pc"], ["courgette", 2, "pc"], ["oignon", 1, "pc"],
      ["tomates-concassees", 400, "g"], ["cumin", 2, "cc"], ["bouillon", 1, "pc", "opt"], ["huile-olive", 2, "cs"], ["sel", null, "g"],
    ],
    steps: [
      "Faites revenir l'oignon dans l'huile avec le cumin.",
      "Ajoutez les carottes et courgettes en tronçons, les tomates, le bouillon et 50 cl d'eau. Laissez cuire 25 min.",
      "Ajoutez les pois chiches 5 min avant la fin.",
      "Préparez la semoule avec le même volume d'eau bouillante salée, égrainez et servez.",
    ],
  },
  {
    id: "gnocchis-epinards-chevre",
    title: "Gnocchis poêlés, épinards et chèvre",
    description: "Gnocchis dorés, épinards crémeux et chèvre fondant.",
    emoji: "🥬",
    servings: 4, prepMinutes: 5, cookMinutes: 15, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "fromage", tags: ["vegetarien", "rapide"],
    ingredients: [
      ["gnocchi", 500, "g"], ["epinards-surgeles", 400, "g"], ["creme-fraiche", 100, "g"], ["chevre", 100, "g"], ["ail", 1, "pc"],
      ["huile-olive", 1, "cs"], ...SP,
    ],
    steps: [
      "Faites dorer les gnocchis 8 min dans l'huile.",
      "Dans une autre casserole, faites fondre les épinards avec l'ail haché, puis ajoutez la crème.",
      "Mélangez le tout et ajoutez le chèvre en morceaux juste avant de servir.",
    ],
  },
  {
    id: "risotto-champignons",
    title: "Risotto aux champignons",
    description: "Crémeux à souhait, au parmesan.",
    emoji: "🍄",
    servings: 4, prepMinutes: 10, cookMinutes: 25, difficulty: "moyen", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "fromage", tags: ["vegetarien"],
    ingredients: [
      ["riz-risotto", 300, "g"], ["champignon", 250, "g"], ["oignon", 1, "pc"], ["bouillon", 2, "pc"], ["parmesan", 50, "g"],
      ["beurre", 20, "g"], ["vin-blanc", 10, "cl", "opt"], ["huile-olive", 1, "cs"], ...SP,
    ],
    steps: [
      "Préparez 1 litre de bouillon chaud avec les cubes.",
      "Faites revenir l'oignon haché dans l'huile, ajoutez le riz et nacrez-le 2 min. Déglacez au vin blanc.",
      "Ajoutez le bouillon louche par louche en remuant, pendant 18 min. Faites sauter les champignons à part.",
      "Hors du feu, ajoutez les champignons, le beurre et le parmesan.",
    ],
  },
  {
    id: "hachis-parmentier",
    title: "Hachis parmentier",
    description: "Purée maison gratinée sur viande hachée.",
    emoji: "🥘",
    servings: 4, prepMinutes: 25, cookMinutes: 40, difficulty: "moyen", mealSlots: BOTH, equipment: ["plaques", "four"],
    mainCategory: "boeuf", tags: ["familial", "sans gluten"],
    ingredients: [
      ["boeuf-hache", 500, "g"], ["pomme-de-terre", 1000, "g"], ["lait", 20, "cl"], ["beurre", 30, "g"], ["oignon", 1, "pc"],
      ["emmental", 60, "g", "opt"], ...SP,
    ],
    steps: [
      "Faites cuire les pommes de terre 20 min à l'eau salée, écrasez-les avec le lait et le beurre.",
      "Faites revenir l'oignon et la viande hachée, salez et poivrez.",
      "Dans un plat, étalez la viande puis la purée, parsemez d'emmental.",
      "Enfournez 20 min à 200 °C.",
    ],
  },
  {
    id: "cuisses-poulet-roties",
    title: "Cuisses de poulet rôties et pommes de terre",
    description: "Tout cuit ensemble au four, sans surveillance.",
    emoji: "🍗",
    servings: 4, prepMinutes: 10, cookMinutes: 50, difficulty: "facile", mealSlots: BOTH, equipment: ["four"],
    mainCategory: "volaille", tags: ["sans gluten", "sans lactose", "familial"],
    ingredients: [
      ["poulet-cuisse", 1000, "g"], ["pomme-de-terre", 800, "g"], ["ail", 4, "pc"], ["herbes-provence", 1, "cc"],
      ["huile-olive", 2, "cs"], ...SP,
    ],
    steps: [
      "Préchauffez le four à 200 °C. Coupez les pommes de terre en quartiers.",
      "Disposez-les dans un plat avec les cuisses, l'ail en chemise, l'huile et les herbes. Salez, poivrez.",
      "Enfournez 50 min en retournant à mi-cuisson.",
    ],
  },
  {
    id: "wraps-poulet",
    title: "Wraps au poulet et crudités",
    description: "Poulet épicé, crudités et sauce yaourt dans une galette.",
    emoji: "🌯",
    servings: 4, prepMinutes: 15, cookMinutes: 10, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "volaille", tags: ["rapide", "a emporter"],
    ingredients: [
      ["tortilla", 8, "pc"], ["poulet-filet", 400, "g"], ["salade", 0.5, "pc"], ["tomate", 2, "pc"], ["yaourt", 1, "pc"],
      ["paprika", 1, "cc"], ["citron", 0.5, "pc"], ["huile-tournesol", 1, "cs"], ["sel", null, "g"],
    ],
    steps: [
      "Coupez le poulet en lanières et faites-le dorer 8 min avec le paprika.",
      "Mélangez le yaourt avec le jus de citron et une pincée de sel.",
      "Garnissez les galettes de salade, tomates, poulet et sauce, puis roulez.",
    ],
  },
  {
    id: "tarte-tomate-moutarde",
    title: "Tarte fine tomate et moutarde",
    description: "Une tarte estivale, croustillante et parfumée.",
    emoji: "🍅",
    servings: 4, prepMinutes: 15, cookMinutes: 30, difficulty: "facile", mealSlots: BOTH, equipment: ["four"],
    mainCategory: "fromage", tags: ["vegetarien"],
    ingredients: [
      ["pate-feuilletee", 1, "pc"], ["tomate", 5, "pc"], ["moutarde", 2, "cs"], ["emmental", 60, "g"], ["herbes-provence", 1, "cc"],
      ["huile-olive", 1, "cs"], ["salade", 1, "pc", "opt", "en accompagnement"], ...SP,
    ],
    steps: [
      "Préchauffez le four à 200 °C. Étalez la pâte et badigeonnez-la de moutarde.",
      "Parsemez d'emmental puis couvrez de rondelles de tomates.",
      "Arrosez d'huile, ajoutez les herbes, salez, poivrez et enfournez 30 min.",
    ],
  },
  {
    id: "shakshuka",
    title: "Shakshuka",
    description: "Œufs pochés dans une sauce tomate et poivrons épicée.",
    emoji: "🍳",
    servings: 4, prepMinutes: 10, cookMinutes: 25, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "oeufs", tags: ["vegetarien", "economique"],
    ingredients: [
      ["oeuf", 6, "pc"], ["tomates-concassees", 800, "g"], ["poivron", 2, "pc"], ["oignon", 1, "pc"], ["ail", 2, "pc"],
      ["cumin", 1, "cc"], ["paprika", 1, "cc"], ["huile-olive", 2, "cs"], ["baguette", 1, "pc", "opt", "en accompagnement"], ["sel", null, "g"],
    ],
    steps: [
      "Faites revenir l'oignon, l'ail et les poivrons émincés dans l'huile 10 min.",
      "Ajoutez les tomates et les épices, laissez réduire 10 min.",
      "Creusez des puits, cassez-y les œufs, couvrez et laissez cuire 6 à 8 min.",
    ],
  },
  {
    id: "curry-pois-chiches-epinards",
    title: "Curry de pois chiches aux épinards",
    description: "Un curry végétal doux et nourrissant.",
    emoji: "🍲",
    servings: 4, prepMinutes: 10, cookMinutes: 20, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "legumineuses", tags: ["vegan", "sans gluten"],
    ingredients: [
      ["pois-chiches", 530, "g"], ["epinards-surgeles", 400, "g"], ["lait-coco", 400, "ml"], ["oignon", 1, "pc"], ["curry", 2, "cc"],
      ["riz", 250, "g"], ["huile-tournesol", 1, "cs"], ["sel", null, "g"],
    ],
    steps: [
      "Faites revenir l'oignon haché avec le curry dans l'huile.",
      "Ajoutez les épinards, le lait de coco et les pois chiches égouttés.",
      "Laissez mijoter 15 min et servez avec le riz.",
    ],
  },
  {
    id: "nouilles-sautees",
    title: "Nouilles sautées aux légumes et à l'œuf",
    description: "Un wok rapide et coloré.",
    emoji: "🍜",
    servings: 4, prepMinutes: 15, cookMinutes: 10, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "oeufs", tags: ["vegetarien", "rapide"],
    ingredients: [
      ["nouilles", 250, "g"], ["oeuf", 3, "pc"], ["carotte", 2, "pc"], ["poivron", 1, "pc"], ["sauce-soja", 3, "cs"],
      ["huile-tournesol", 2, "cs"], ["cacahuetes", 40, "g", "opt"],
    ],
    steps: [
      "Faites cuire les nouilles selon le paquet et égouttez-les.",
      "Faites sauter les carottes et le poivron en lanières 5 min dans l'huile.",
      "Poussez les légumes, brouillez les œufs, puis ajoutez nouilles et sauce soja. Parsemez de cacahuètes.",
    ],
  },
  {
    id: "steak-hache-puree",
    title: "Steak haché, purée et haricots verts",
    description: "Le menu de cantine en mieux, fait maison.",
    emoji: "🥩",
    servings: 4, prepMinutes: 15, cookMinutes: 25, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "boeuf", tags: ["enfants", "sans gluten"],
    ingredients: [
      ["boeuf-hache", 500, "g"], ["pomme-de-terre", 1000, "g"], ["lait", 20, "cl"], ["beurre", 30, "g"],
      ["haricots-verts-surgeles", 400, "g"], ...SP,
    ],
    steps: [
      "Faites cuire les pommes de terre 20 min, écrasez-les avec le lait chaud et le beurre.",
      "Faites cuire les haricots verts 10 min à l'eau bouillante salée.",
      "Façonnez 4 steaks et faites-les cuire 3 min de chaque côté.",
    ],
  },
  {
    id: "pates-pesto-haricots",
    title: "Pâtes au pesto et haricots verts",
    description: "Prêt en 15 minutes, plein de saveur.",
    emoji: "🌿",
    servings: 4, prepMinutes: 5, cookMinutes: 12, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "cereales", tags: ["vegetarien", "rapide"],
    ingredients: [
      ["pates", 400, "g"], ["pesto", 190, "g"], ["haricots-verts-surgeles", 300, "g"], ["parmesan", 30, "g", "opt"], ["sel", null, "g"],
    ],
    steps: [
      "Faites cuire les pâtes avec les haricots verts dans la même eau salée.",
      "Égouttez en gardant un peu d'eau de cuisson.",
      "Mélangez avec le pesto et un filet d'eau de cuisson, servez avec le parmesan.",
    ],
  },
  {
    id: "lasagnes-bolognaise",
    title: "Lasagnes à la bolognaise",
    description: "Le plat du dimanche, à préparer à l'avance.",
    emoji: "🫕",
    servings: 6, prepMinutes: 30, cookMinutes: 45, difficulty: "moyen", mealSlots: BOTH, equipment: ["plaques", "four"],
    mainCategory: "boeuf", tags: ["familial", "batch"],
    ingredients: [
      ["lasagne", 250, "g"], ["boeuf-hache", 500, "g"], ["tomates-concassees", 800, "g"], ["oignon", 1, "pc"], ["lait", 50, "cl"],
      ["beurre", 40, "g"], ["farine", 40, "g"], ["emmental", 100, "g"], ...SP,
    ],
    steps: [
      "Préparez la sauce : oignon et viande revenus, puis tomates, 15 min de cuisson.",
      "Béchamel : faites fondre le beurre, ajoutez la farine puis le lait en fouettant jusqu'à épaississement.",
      "Alternez feuilles, sauce et béchamel dans un plat, terminez par l'emmental.",
      "Enfournez 45 min à 180 °C.",
    ],
  },
  {
    id: "porc-caramel",
    title: "Sauté de porc caramélisé",
    description: "Sauce soja et miel, gingembre et riz.",
    emoji: "🥢",
    servings: 4, prepMinutes: 10, cookMinutes: 25, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "porc", tags: ["sans lactose"],
    ingredients: [
      ["porc-saute", 500, "g"], ["sauce-soja", 3, "cs"], ["miel", 2, "cs"], ["ail", 2, "pc"], ["gingembre", 10, "g"], ["riz", 300, "g"],
      ["huile-tournesol", 1, "cs"], ["sesame", 10, "g", "opt"],
    ],
    steps: [
      "Faites dorer le porc en morceaux dans l'huile.",
      "Ajoutez l'ail et le gingembre hachés, la sauce soja, le miel et 10 cl d'eau.",
      "Laissez caraméliser 20 min à feu doux. Servez avec le riz et le sésame.",
    ],
  },
  {
    id: "colin-puree-carottes",
    title: "Colin, purée de carottes au beurre",
    description: "Poisson blanc et purée douce, apprécié des enfants.",
    emoji: "🐠",
    servings: 4, prepMinutes: 15, cookMinutes: 25, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "poisson", tags: ["enfants", "sans gluten"],
    ingredients: [
      ["colin-surgele", 400, "g"], ["carotte", 800, "g"], ["pomme-de-terre", 300, "g"], ["beurre", 20, "g"], ["citron", 1, "pc"], ...SP,
    ],
    steps: [
      "Faites cuire carottes et pommes de terre 20 min à l'eau salée, puis écrasez-les avec le beurre.",
      "Faites cuire le colin 8 min à la poêle ou à la vapeur, arrosez de citron.",
    ],
  },
  {
    id: "soupe-lentilles-carottes",
    title: "Soupe lentilles corail et carottes",
    description: "Une soupe complète, riche en protéines végétales.",
    emoji: "🥕",
    servings: 4, prepMinutes: 10, cookMinutes: 25, difficulty: "facile", mealSlots: ["diner"], equipment: ["plaques", "mixeur"],
    mainCategory: "legumineuses", tags: ["vegan", "economique"],
    ingredients: [
      ["lentilles-corail", 200, "g"], ["carotte", 500, "g"], ["oignon", 1, "pc"], ["lait-coco", 200, "ml"], ["cumin", 1, "cc"],
      ["bouillon", 1, "pc", "opt"], ["huile-olive", 1, "cs"], ["sel", null, "g"],
    ],
    steps: [
      "Faites revenir l'oignon dans l'huile avec le cumin.",
      "Ajoutez carottes en rondelles, lentilles, bouillon et 1 litre d'eau. Cuisez 25 min.",
      "Mixez avec le lait de coco.",
    ],
  },
  {
    id: "pizza-maison",
    title: "Pizza maison champignons et mozzarella",
    description: "Une pizza à garnir en famille.",
    emoji: "🍕",
    servings: 4, prepMinutes: 15, cookMinutes: 15, difficulty: "facile", mealSlots: ["diner"], equipment: ["four"],
    mainCategory: "fromage", tags: ["vegetarien", "enfants"],
    ingredients: [
      ["pate-pizza", 1, "pc"], ["coulis-tomate", 200, "g"], ["mozzarella", 125, "g"], ["champignon", 125, "g"],
      ["herbes-provence", 1, "cc"], ["salade", 1, "pc", "opt", "en accompagnement"],
    ],
    steps: [
      "Préchauffez le four à 240 °C et étalez la pâte sur la plaque.",
      "Étalez le coulis, ajoutez champignons émincés et mozzarella, saupoudrez d'herbes.",
      "Enfournez 12 à 15 min.",
    ],
  },
  {
    id: "tian-quinoa",
    title: "Tian de légumes et quinoa",
    description: "Légumes du soleil rôtis au four, servis avec du quinoa.",
    emoji: "🫑",
    servings: 4, prepMinutes: 20, cookMinutes: 45, difficulty: "facile", mealSlots: BOTH, equipment: ["four", "plaques"],
    mainCategory: "legumes", tags: ["vegan", "sans gluten"],
    ingredients: [
      ["courgette", 2, "pc"], ["tomate", 4, "pc"], ["aubergine", 1, "pc"], ["oignon", 1, "pc"], ["huile-olive", 3, "cs"],
      ["herbes-provence", 1, "cc"], ["quinoa", 200, "g"], ...SP,
    ],
    steps: [
      "Préchauffez le four à 180 °C. Coupez les légumes en rondelles fines.",
      "Disposez-les en alternance dans un plat, arrosez d'huile, salez, ajoutez les herbes.",
      "Enfournez 45 min. Faites cuire le quinoa 12 min à l'eau salée.",
    ],
  },
  {
    id: "salade-lentilles-oeuf",
    title: "Salade de lentilles, œuf mollet et échalote",
    description: "Une salade complète et économique.",
    emoji: "🥚",
    servings: 4, prepMinutes: 15, cookMinutes: 25, difficulty: "facile", mealSlots: ["dejeuner"], equipment: ["plaques"],
    mainCategory: "legumineuses", tags: ["vegetarien", "sans gluten", "economique"],
    ingredients: [
      ["lentilles-vertes", 300, "g"], ["oeuf", 4, "pc"], ["echalote", 2, "pc"], ["moutarde", 1, "cs"], ["vinaigre", 2, "cs"],
      ["huile-tournesol", 3, "cs"], ["persil", 0.5, "pc", "opt"], ...SP,
    ],
    steps: [
      "Faites cuire les lentilles 25 min dans l'eau froide non salée portée à ébullition, salez en fin de cuisson.",
      "Faites cuire les œufs 6 min, refroidissez-les et écalez-les.",
      "Préparez la vinaigrette moutarde, mélangez aux lentilles tièdes avec l'échalote hachée et le persil.",
    ],
  },
  {
    id: "riz-cantonais",
    title: "Riz cantonais",
    description: "Riz sauté au jambon, œuf et petits pois.",
    emoji: "🍚",
    servings: 4, prepMinutes: 10, cookMinutes: 20, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "porc", tags: ["enfants", "anti-gaspi"],
    ingredients: [
      ["riz", 300, "g"], ["oeuf", 3, "pc"], ["jambon", 3, "pc"], ["petits-pois-surgeles", 200, "g"], ["sauce-soja", 2, "cs"],
      ["huile-tournesol", 2, "cs"],
    ],
    steps: [
      "Faites cuire le riz (idéalement la veille) et les petits pois.",
      "Faites une omelette fine, coupez-la en lanières avec le jambon.",
      "Faites sauter le riz dans l'huile, ajoutez le reste et la sauce soja.",
    ],
  },
  {
    id: "dinde-creme-champignons",
    title: "Escalopes de dinde à la crème et aux champignons",
    description: "Sauce crémeuse, servie avec des pâtes.",
    emoji: "🍄",
    servings: 4, prepMinutes: 10, cookMinutes: 20, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "volaille", tags: [],
    ingredients: [
      ["dinde-escalope", 500, "g"], ["champignon", 250, "g"], ["creme-fraiche", 200, "g"], ["pates", 300, "g"], ["echalote", 1, "pc"],
      ["huile-tournesol", 1, "cs"], ...SP,
    ],
    steps: [
      "Faites dorer les escalopes 4 min de chaque côté, réservez.",
      "Faites revenir l'échalote et les champignons, ajoutez la crème et remettez la dinde 5 min.",
      "Servez avec les pâtes cuites.",
    ],
  },
  {
    id: "veloute-butternut",
    title: "Velouté de butternut",
    description: "Doux et onctueux, la soupe d'automne par excellence.",
    emoji: "🎃",
    servings: 4, prepMinutes: 15, cookMinutes: 25, difficulty: "facile", mealSlots: ["diner"], equipment: ["plaques", "mixeur"],
    mainCategory: "legumes", tags: ["vegetarien", "economique"],
    ingredients: [
      ["butternut", 1, "pc"], ["pomme-de-terre", 300, "g"], ["oignon", 1, "pc"], ["bouillon", 1, "pc", "opt"],
      ["creme-fraiche", 50, "g", "opt"], ["baguette", 1, "pc", "opt", "en accompagnement"], ...SP,
    ],
    steps: [
      "Épluchez et coupez la courge, les pommes de terre et l'oignon.",
      "Couvrez d'eau avec le bouillon et laissez cuire 25 min.",
      "Mixez et ajoutez la crème.",
    ],
  },
  {
    id: "spaghetti-sardines-citron",
    title: "Spaghetti aux sardines et au citron",
    description: "Une recette du placard, rapide et pleine d'oméga‑3.",
    emoji: "🍋",
    servings: 4, prepMinutes: 10, cookMinutes: 12, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "poisson", tags: ["placard", "rapide", "economique"],
    ingredients: [
      ["spaghetti", 400, "g"], ["sardines", 270, "g"], ["citron", 1, "pc"], ["ail", 2, "pc"], ["persil", 0.5, "pc", "opt"],
      ["huile-olive", 2, "cs"], ...SP,
    ],
    steps: [
      "Faites cuire les spaghetti.",
      "Faites revenir l'ail dans l'huile, ajoutez les sardines émiettées et le zeste du citron.",
      "Mélangez avec les pâtes, le jus du citron et le persil.",
    ],
  },
  {
    id: "saucisses-lentilles",
    title: "Saucisses aux lentilles",
    description: "Un plat mijoté traditionnel, simple et généreux.",
    emoji: "🌭",
    servings: 4, prepMinutes: 10, cookMinutes: 35, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "porc", tags: ["familial", "sans lactose"],
    ingredients: [
      ["saucisse", 500, "g"], ["lentilles-vertes", 300, "g"], ["carotte", 2, "pc"], ["oignon", 1, "pc"], ["bouillon", 1, "pc", "opt"], ...SP,
    ],
    steps: [
      "Faites dorer les saucisses dans une cocotte, réservez.",
      "Faites revenir l'oignon et les carottes en rondelles.",
      "Ajoutez les lentilles, le bouillon et 1 litre d'eau, remettez les saucisses et laissez cuire 30 min.",
    ],
  },
  {
    id: "bowl-tofu",
    title: "Bowl tofu, quinoa et patate douce",
    description: "Tofu croustillant, légumes rôtis et avocat.",
    emoji: "🥑",
    servings: 4, prepMinutes: 15, cookMinutes: 30, difficulty: "facile", mealSlots: BOTH, equipment: ["four", "plaques"],
    mainCategory: "legumineuses", tags: ["vegan", "sans lactose"],
    ingredients: [
      ["tofu", 400, "g"], ["quinoa", 200, "g"], ["patate-douce", 300, "g"], ["avocat", 1, "pc"], ["carotte", 1, "pc"],
      ["sauce-soja", 2, "cs"], ["huile-olive", 2, "cs"], ["sesame", 10, "g", "opt"],
    ],
    steps: [
      "Rôtissez la patate douce en cubes 25 min à 200 °C avec la moitié de l'huile.",
      "Faites cuire le quinoa. Faites dorer le tofu en dés avec le reste d'huile et la sauce soja.",
      "Composez les bols avec carotte râpée, avocat et sésame.",
    ],
  },
  {
    id: "poulet-basquaise",
    title: "Poulet basquaise",
    description: "Poulet mijoté aux poivrons et tomates.",
    emoji: "🫑",
    servings: 4, prepMinutes: 15, cookMinutes: 45, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "volaille", tags: ["sans gluten", "sans lactose"],
    ingredients: [
      ["poulet-cuisse", 1000, "g"], ["poivron", 3, "pc"], ["tomates-concassees", 400, "g"], ["oignon", 1, "pc"], ["ail", 2, "pc"],
      ["paprika", 1, "cc"], ["riz", 250, "g"], ["huile-olive", 2, "cs"], ...SP,
    ],
    steps: [
      "Faites dorer les cuisses dans l'huile, réservez.",
      "Faites revenir oignon, ail et poivrons en lanières 10 min.",
      "Ajoutez tomates, paprika et le poulet, couvrez et laissez mijoter 35 min. Servez avec le riz.",
    ],
  },
  {
    id: "chou-fleur-roti",
    title: "Chou-fleur rôti, pois chiches et sauce yaourt",
    description: "Rôti aux épices, accompagné de semoule.",
    emoji: "🥦",
    servings: 4, prepMinutes: 15, cookMinutes: 30, difficulty: "facile", mealSlots: BOTH, equipment: ["four"],
    mainCategory: "legumineuses", tags: ["vegetarien"],
    ingredients: [
      ["chou-fleur", 1, "pc"], ["pois-chiches", 265, "g"], ["yaourt", 2, "pc"], ["cumin", 2, "cc"], ["huile-olive", 3, "cs"],
      ["semoule", 200, "g"], ["citron", 0.5, "pc"], ...SP,
    ],
    steps: [
      "Préchauffez le four à 210 °C. Détaillez le chou-fleur, mélangez-le avec les pois chiches, l'huile et le cumin.",
      "Rôtissez 30 min. Préparez la semoule.",
      "Servez avec le yaourt mélangé au citron et au sel.",
    ],
  },
  {
    id: "gratin-dauphinois",
    title: "Gratin dauphinois et salade",
    description: "Pommes de terre fondantes cuites dans le lait et la crème.",
    emoji: "🥔",
    servings: 4, prepMinutes: 20, cookMinutes: 60, difficulty: "facile", mealSlots: BOTH, equipment: ["four"],
    mainCategory: "legumes", tags: ["vegetarien", "sans gluten"],
    ingredients: [
      ["pomme-de-terre", 1200, "g"], ["lait", 50, "cl"], ["creme-liquide", 20, "cl"], ["ail", 1, "pc"], ["salade", 1, "pc"],
      ["vinaigre", 1, "cs"], ["huile-tournesol", 2, "cs"], ...SP,
    ],
    steps: [
      "Préchauffez le four à 160 °C. Frottez un plat avec l'ail.",
      "Coupez les pommes de terre en fines rondelles et disposez-les dans le plat.",
      "Versez le lait et la crème salés et poivrés, enfournez 1 h. Servez avec la salade.",
    ],
  },
  {
    id: "omelette-champignons",
    title: "Omelette aux champignons et salade",
    description: "Le dîner prêt en 15 minutes.",
    emoji: "🍳",
    servings: 4, prepMinutes: 5, cookMinutes: 10, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "oeufs", tags: ["vegetarien", "rapide", "sans gluten"],
    ingredients: [
      ["oeuf", 8, "pc"], ["champignon", 250, "g"], ["emmental", 50, "g", "opt"], ["salade", 1, "pc"], ["beurre", 15, "g"],
      ["vinaigre", 1, "cs"], ["huile-tournesol", 2, "cs"], ...SP,
    ],
    steps: [
      "Faites sauter les champignons émincés dans le beurre.",
      "Versez les œufs battus salés et poivrés, ajoutez l'emmental.",
      "Pliez l'omelette et servez avec la salade assaisonnée.",
    ],
  },
  {
    id: "boeuf-bourguignon",
    title: "Bœuf bourguignon",
    description: "Le grand classique mijoté, encore meilleur réchauffé.",
    emoji: "🍷",
    servings: 6, prepMinutes: 30, cookMinutes: 150, difficulty: "elabore", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "boeuf", tags: ["batch", "week-end"],
    ingredients: [
      ["boeuf-bourguignon", 1000, "g"], ["carotte", 4, "pc"], ["champignon", 250, "g"], ["oignon", 2, "pc"], ["vin-rouge", 50, "cl"],
      ["lardons", 100, "g", "opt"], ["farine", 2, "cs"], ["pates", 400, "g"], ["huile-tournesol", 2, "cs"], ...SP,
    ],
    steps: [
      "Faites dorer la viande en morceaux dans l'huile, saupoudrez de farine.",
      "Ajoutez oignons, lardons et carottes, puis le vin et autant d'eau.",
      "Laissez mijoter 2 h 30 à couvert, ajoutez les champignons 30 min avant la fin.",
      "Servez avec les pâtes.",
    ],
  },
  {
    id: "tartines-avocat-oeuf",
    title: "Tartines avocat et œuf mollet",
    description: "Un déjeuner frais et rapide.",
    emoji: "🥑",
    servings: 4, prepMinutes: 10, cookMinutes: 6, difficulty: "facile", mealSlots: ["dejeuner"], equipment: ["plaques"],
    mainCategory: "oeufs", tags: ["vegetarien", "rapide"],
    ingredients: [
      ["baguette", 1, "pc"], ["avocat", 2, "pc"], ["oeuf", 4, "pc"], ["citron", 0.5, "pc"], ["tomate-cerise", 250, "g", "opt"], ...SP,
    ],
    steps: [
      "Faites cuire les œufs 6 min, refroidissez et écalez.",
      "Écrasez les avocats avec le citron, le sel et le poivre.",
      "Tartinez le pain, ajoutez l'œuf coupé et les tomates cerises.",
    ],
  },
  {
    id: "crevettes-ail-riz",
    title: "Crevettes sautées à l'ail et courgettes",
    description: "Un wok parfumé servi avec du riz.",
    emoji: "🦐",
    servings: 4, prepMinutes: 10, cookMinutes: 15, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "fruits_de_mer", tags: ["sans lactose", "rapide"],
    ingredients: [
      ["crevette", 300, "g"], ["riz", 300, "g"], ["ail", 3, "pc"], ["courgette", 2, "pc"], ["sauce-soja", 2, "cs"], ["citron", 1, "pc"],
      ["huile-tournesol", 2, "cs"],
    ],
    steps: [
      "Faites cuire le riz.",
      "Faites sauter les courgettes en dés 5 min, ajoutez l'ail et les crevettes 3 min.",
      "Déglacez à la sauce soja et au citron.",
    ],
  },
  {
    id: "pates-feta-tomates",
    title: "Pâtes à la feta et tomates cerises rôties",
    description: "La feta fond au four avec les tomates : il suffit de mélanger.",
    emoji: "🍅",
    servings: 4, prepMinutes: 5, cookMinutes: 30, difficulty: "facile", mealSlots: BOTH, equipment: ["four", "plaques"],
    mainCategory: "fromage", tags: ["vegetarien"],
    ingredients: [
      ["pates", 400, "g"], ["feta", 200, "g"], ["tomate-cerise", 500, "g"], ["ail", 2, "pc"], ["huile-olive", 3, "cs"],
      ["basilic", 0.5, "pc", "opt"], ...SP,
    ],
    steps: [
      "Préchauffez le four à 200 °C. Mettez la feta au centre d'un plat, entourée des tomates et de l'ail, arrosez d'huile.",
      "Enfournez 30 min et faites cuire les pâtes.",
      "Écrasez feta et tomates, mélangez aux pâtes et au basilic.",
    ],
  },
  {
    id: "patates-douces-haricots",
    title: "Patates douces rôties et haricots rouges épicés",
    description: "Un plat végétal coloré et sans gluten.",
    emoji: "🍠",
    servings: 4, prepMinutes: 15, cookMinutes: 35, difficulty: "facile", mealSlots: BOTH, equipment: ["four", "plaques"],
    mainCategory: "legumineuses", tags: ["vegan", "sans gluten"],
    ingredients: [
      ["patate-douce", 900, "g"], ["haricots-rouges", 500, "g"], ["oignon-rouge", 1, "pc"], ["avocat", 1, "pc", "opt"],
      ["paprika", 1, "cc"], ["cumin", 1, "cc"], ["huile-olive", 3, "cs"], ["citron", 0.5, "pc"], ["sel", null, "g"],
    ],
    steps: [
      "Rôtissez la patate douce en cubes avec la moitié de l'huile et le paprika 35 min à 200 °C.",
      "Faites revenir l'oignon avec le cumin, ajoutez les haricots égouttés et réchauffez.",
      "Servez avec l'avocat en dés et un filet de citron.",
    ],
  },
  {
    id: "soupe-pistou-rapide",
    title: "Minestrone express",
    description: "Soupe-repas aux légumes, pâtes et haricots.",
    emoji: "🍲",
    servings: 4, prepMinutes: 15, cookMinutes: 25, difficulty: "facile", mealSlots: ["diner"], equipment: ["plaques"],
    mainCategory: "legumes", tags: ["vegetarien", "economique", "anti-gaspi"],
    ingredients: [
      ["carotte", 2, "pc"], ["courgette", 1, "pc"], ["poireau", 1, "pc"], ["tomates-concassees", 400, "g"], ["haricots-rouges", 250, "g"],
      ["pates", 100, "g"], ["bouillon", 1, "pc", "opt"], ["pesto", 60, "g", "opt"], ["huile-olive", 1, "cs"], ...SP,
    ],
    steps: [
      "Faites revenir les légumes en petits dés dans l'huile 5 min.",
      "Ajoutez tomates, bouillon et 1,2 litre d'eau, laissez cuire 15 min.",
      "Ajoutez pâtes et haricots, cuisez 10 min. Servez avec une cuillère de pesto.",
    ],
  },
  {
    id: "poelee-pommes-terre-oeuf",
    title: "Poêlée de pommes de terre, lardons et œuf au plat",
    description: "Façon montagnarde, très économique.",
    emoji: "🍳",
    servings: 4, prepMinutes: 10, cookMinutes: 25, difficulty: "facile", mealSlots: BOTH, equipment: ["plaques"],
    mainCategory: "porc", tags: ["economique", "sans gluten"],
    ingredients: [
      ["pomme-de-terre", 1000, "g"], ["lardons", 200, "g"], ["oeuf", 4, "pc"], ["oignon", 1, "pc"], ["huile-tournesol", 2, "cs"],
      ["salade", 1, "pc", "opt", "en accompagnement"], ...SP,
    ],
    steps: [
      "Faites cuire les pommes de terre en dés 20 min à la poêle dans l'huile.",
      "Ajoutez l'oignon et les lardons, poursuivez 5 min.",
      "Faites cuire les œufs au plat et servez par-dessus.",
    ],
  },
];
