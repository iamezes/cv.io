import type { Aisle, Allergen, BaseUnit, IngredientTag } from "@/lib/domain/types";

/**
 * Référentiel d'ingrédients. Les prix sont des ESTIMATIONS indicatives (ordre de grandeur
 * en grande surface, France, 2026) et non des prix relevés en temps réel. Chaque foyer
 * peut les remplacer par ses propres prix.
 */
export interface SeedIngredient {
  id: string;
  name: string;
  aisle: Aisle;
  baseUnit: BaseUnit;
  gramsPerPiece?: number;
  densityGPerMl?: number;
  packSize?: number;
  pieceName?: string;
  tags?: IngredientTag[];
  allergens?: Allergen[];
  synonyms?: string[];
  isStaple?: boolean;
  shelfLifeDays?: number;
  /** [prix en centimes, quantité en unité de base] */
  price: [number, number];
}

const LAIT: Pick<SeedIngredient, "tags" | "allergens"> = { tags: ["laitier", "lactose"], allergens: ["lait"] };
const GLUTEN: Pick<SeedIngredient, "tags" | "allergens"> = { tags: ["gluten"], allergens: ["gluten"] };

export const SEED_INGREDIENTS: SeedIngredient[] = [
  // Fruits et légumes (vendus au poids sauf mention)
  { id: "oignon", name: "Oignon", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 110, price: [220, 1000], shelfLifeDays: 30 },
  { id: "oignon-rouge", name: "Oignon rouge", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 120, price: [300, 1000], shelfLifeDays: 30 },
  { id: "echalote", name: "Échalote", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 30, price: [600, 1000], shelfLifeDays: 30 },
  { id: "ail", name: "Ail", aisle: "fruits_legumes", baseUnit: "pc", gramsPerPiece: 5, packSize: 10, pieceName: "gousse", price: [60, 10], synonyms: ["gousse d'ail"], shelfLifeDays: 60 },
  { id: "carotte", name: "Carotte", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 120, price: [160, 1000], shelfLifeDays: 21 },
  { id: "pomme-de-terre", name: "Pommes de terre", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 150, packSize: 2500, price: [450, 2500], synonyms: ["patate"], shelfLifeDays: 30 },
  { id: "patate-douce", name: "Patate douce", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 300, price: [350, 1000], shelfLifeDays: 21 },
  { id: "courgette", name: "Courgette", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 250, price: [280, 1000], shelfLifeDays: 7 },
  { id: "aubergine", name: "Aubergine", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 300, price: [350, 1000], shelfLifeDays: 7 },
  { id: "tomate", name: "Tomate", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 120, price: [320, 1000], shelfLifeDays: 6 },
  { id: "tomate-cerise", name: "Tomates cerises", aisle: "fruits_legumes", baseUnit: "g", packSize: 250, price: [250, 250], shelfLifeDays: 6 },
  { id: "poivron", name: "Poivron", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 180, price: [450, 1000], shelfLifeDays: 8 },
  { id: "poireau", name: "Poireau", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 200, price: [280, 1000], shelfLifeDays: 10 },
  { id: "brocoli", name: "Brocoli", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 400, price: [320, 1000], shelfLifeDays: 5 },
  { id: "chou-fleur", name: "Chou-fleur", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 800, price: [310, 1000], shelfLifeDays: 6 },
  { id: "champignon", name: "Champignons de Paris", aisle: "fruits_legumes", baseUnit: "g", packSize: 250, price: [180, 250], synonyms: ["champignons"], shelfLifeDays: 4 },
  { id: "salade", name: "Salade verte", aisle: "fruits_legumes", baseUnit: "pc", gramsPerPiece: 300, pieceName: "salade", price: [110, 1], synonyms: ["laitue"], shelfLifeDays: 5 },
  { id: "concombre", name: "Concombre", aisle: "fruits_legumes", baseUnit: "pc", gramsPerPiece: 350, pieceName: "concombre", price: [90, 1], shelfLifeDays: 7 },
  { id: "citron", name: "Citron", aisle: "fruits_legumes", baseUnit: "pc", gramsPerPiece: 120, pieceName: "citron", price: [45, 1], shelfLifeDays: 21 },
  { id: "avocat", name: "Avocat", aisle: "fruits_legumes", baseUnit: "pc", gramsPerPiece: 200, pieceName: "avocat", price: [100, 1], shelfLifeDays: 5 },
  { id: "butternut", name: "Courge butternut", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 1200, price: [220, 1000], synonyms: ["courge"], shelfLifeDays: 60 },
  { id: "gingembre", name: "Gingembre frais", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 50, price: [800, 1000], shelfLifeDays: 21 },
  { id: "persil", name: "Persil", aisle: "fruits_legumes", baseUnit: "pc", gramsPerPiece: 40, pieceName: "bouquet", price: [99, 1], shelfLifeDays: 5 },
  { id: "coriandre", name: "Coriandre", aisle: "fruits_legumes", baseUnit: "pc", gramsPerPiece: 40, pieceName: "bouquet", price: [99, 1], shelfLifeDays: 5 },
  { id: "basilic", name: "Basilic", aisle: "fruits_legumes", baseUnit: "pc", gramsPerPiece: 30, pieceName: "pot", price: [199, 1], shelfLifeDays: 7 },
  { id: "pomme", name: "Pomme", aisle: "fruits_legumes", baseUnit: "g", gramsPerPiece: 180, price: [250, 1000], shelfLifeDays: 30 },

  // Boucherie, volaille
  { id: "poulet-filet", name: "Filets de poulet", aisle: "boucherie", baseUnit: "g", gramsPerPiece: 130, packSize: 500, price: [590, 500], tags: ["viande", "volaille"], synonyms: ["blanc de poulet"], shelfLifeDays: 3 },
  { id: "poulet-cuisse", name: "Cuisses de poulet", aisle: "boucherie", baseUnit: "g", gramsPerPiece: 250, packSize: 1000, price: [550, 1000], tags: ["viande", "volaille"], shelfLifeDays: 3 },
  { id: "dinde-escalope", name: "Escalopes de dinde", aisle: "boucherie", baseUnit: "g", gramsPerPiece: 125, packSize: 500, price: [620, 500], tags: ["viande", "volaille"], shelfLifeDays: 3 },
  { id: "boeuf-hache", name: "Bœuf haché 5 %", aisle: "boucherie", baseUnit: "g", gramsPerPiece: 125, packSize: 500, price: [690, 500], tags: ["viande", "boeuf"], synonyms: ["steak haché", "viande hachée"], shelfLifeDays: 2 },
  { id: "boeuf-bourguignon", name: "Bœuf à braiser", aisle: "boucherie", baseUnit: "g", packSize: 1000, price: [1390, 1000], tags: ["viande", "boeuf"], shelfLifeDays: 3 },
  { id: "porc-saute", name: "Sauté de porc", aisle: "boucherie", baseUnit: "g", packSize: 500, price: [550, 500], tags: ["viande", "porc"], shelfLifeDays: 3 },
  { id: "lardons", name: "Lardons fumés", aisle: "boucherie", baseUnit: "g", packSize: 200, price: [240, 200], tags: ["viande", "porc"], shelfLifeDays: 14 },
  { id: "jambon", name: "Jambon blanc", aisle: "boucherie", baseUnit: "pc", gramsPerPiece: 45, packSize: 4, pieceName: "tranche", price: [260, 4], tags: ["viande", "porc"], shelfLifeDays: 7 },
  { id: "saucisse", name: "Saucisses de Toulouse", aisle: "boucherie", baseUnit: "g", gramsPerPiece: 100, packSize: 500, price: [480, 500], tags: ["viande", "porc"], shelfLifeDays: 5 },

  // Poissonnerie
  { id: "saumon", name: "Pavés de saumon", aisle: "poissonnerie", baseUnit: "g", gramsPerPiece: 125, packSize: 250, price: [650, 250], tags: ["poisson"], allergens: ["poissons"], shelfLifeDays: 3 },
  { id: "crevette", name: "Crevettes cuites décortiquées", aisle: "poissonnerie", baseUnit: "g", packSize: 200, price: [490, 200], tags: ["fruits_de_mer"], allergens: ["crustaces"], shelfLifeDays: 3 },

  // Crèmerie
  { id: "oeuf", name: "Œufs", aisle: "cremerie", baseUnit: "pc", gramsPerPiece: 60, packSize: 6, pieceName: "œuf", price: [240, 6], tags: ["oeuf"], allergens: ["oeufs"], shelfLifeDays: 21 },
  { id: "lait", name: "Lait demi-écrémé", aisle: "cremerie", baseUnit: "ml", densityGPerMl: 1.03, packSize: 1000, price: [110, 1000], ...LAIT, shelfLifeDays: 60 },
  { id: "beurre", name: "Beurre doux", aisle: "cremerie", baseUnit: "g", packSize: 250, price: [280, 250], ...LAIT, shelfLifeDays: 45 },
  { id: "creme-fraiche", name: "Crème fraîche épaisse", aisle: "cremerie", baseUnit: "g", densityGPerMl: 1, packSize: 200, price: [170, 200], ...LAIT, shelfLifeDays: 20 },
  { id: "creme-liquide", name: "Crème liquide", aisle: "cremerie", baseUnit: "ml", densityGPerMl: 1, packSize: 200, price: [140, 200], ...LAIT, shelfLifeDays: 30 },
  { id: "emmental", name: "Emmental râpé", aisle: "cremerie", baseUnit: "g", packSize: 200, price: [240, 200], ...LAIT, synonyms: ["gruyère râpé", "fromage râpé"], shelfLifeDays: 30 },
  { id: "parmesan", name: "Parmesan", aisle: "cremerie", baseUnit: "g", packSize: 100, price: [320, 100], ...LAIT, shelfLifeDays: 60 },
  { id: "mozzarella", name: "Mozzarella", aisle: "cremerie", baseUnit: "g", packSize: 125, price: [120, 125], ...LAIT, shelfLifeDays: 14 },
  { id: "feta", name: "Feta", aisle: "cremerie", baseUnit: "g", packSize: 200, price: [250, 200], ...LAIT, shelfLifeDays: 30 },
  { id: "chevre", name: "Bûche de chèvre", aisle: "cremerie", baseUnit: "g", packSize: 180, price: [240, 180], ...LAIT, shelfLifeDays: 21 },
  { id: "yaourt", name: "Yaourt nature", aisle: "cremerie", baseUnit: "pc", gramsPerPiece: 125, packSize: 4, pieceName: "pot", price: [130, 4], ...LAIT, shelfLifeDays: 21 },
  { id: "tofu", name: "Tofu nature", aisle: "cremerie", baseUnit: "g", packSize: 400, price: [290, 400], allergens: ["soja"], shelfLifeDays: 20 },
  { id: "pate-brisee", name: "Pâte brisée", aisle: "cremerie", baseUnit: "pc", gramsPerPiece: 230, pieceName: "rouleau", price: [120, 1], tags: ["gluten", "laitier", "lactose"], allergens: ["gluten", "lait"], shelfLifeDays: 20 },
  { id: "pate-feuilletee", name: "Pâte feuilletée", aisle: "cremerie", baseUnit: "pc", gramsPerPiece: 230, pieceName: "rouleau", price: [130, 1], tags: ["gluten", "laitier", "lactose"], allergens: ["gluten", "lait"], shelfLifeDays: 20 },
  { id: "pate-pizza", name: "Pâte à pizza", aisle: "cremerie", baseUnit: "pc", gramsPerPiece: 260, pieceName: "rouleau", price: [160, 1], ...GLUTEN, shelfLifeDays: 20 },
  { id: "gnocchi", name: "Gnocchis", aisle: "cremerie", baseUnit: "g", packSize: 500, price: [180, 500], ...GLUTEN, shelfLifeDays: 30 },

  // Boulangerie
  { id: "baguette", name: "Baguette", aisle: "boulangerie", baseUnit: "pc", gramsPerPiece: 250, pieceName: "baguette", price: [110, 1], ...GLUTEN, synonyms: ["pain"], shelfLifeDays: 1 },
  { id: "pain-de-mie", name: "Pain de mie", aisle: "boulangerie", baseUnit: "g", packSize: 500, price: [180, 500], ...GLUTEN, shelfLifeDays: 10 },
  { id: "tortilla", name: "Galettes de blé (wraps)", aisle: "boulangerie", baseUnit: "pc", gramsPerPiece: 40, packSize: 8, pieceName: "galette", price: [220, 8], ...GLUTEN, shelfLifeDays: 30 },

  // Épicerie salée
  { id: "pates", name: "Pâtes courtes", aisle: "epicerie_salee", baseUnit: "g", packSize: 500, price: [110, 500], ...GLUTEN, synonyms: ["penne", "coquillettes", "fusilli"] },
  { id: "spaghetti", name: "Spaghetti", aisle: "epicerie_salee", baseUnit: "g", packSize: 500, price: [110, 500], ...GLUTEN },
  { id: "lasagne", name: "Feuilles de lasagnes", aisle: "epicerie_salee", baseUnit: "g", packSize: 500, price: [190, 500], ...GLUTEN },
  { id: "nouilles", name: "Nouilles aux œufs", aisle: "epicerie_salee", baseUnit: "g", packSize: 250, price: [160, 250], tags: ["gluten", "oeuf"], allergens: ["gluten", "oeufs"] },
  { id: "riz", name: "Riz long", aisle: "epicerie_salee", baseUnit: "g", packSize: 1000, price: [190, 1000], synonyms: ["riz basmati"] },
  { id: "riz-risotto", name: "Riz à risotto", aisle: "epicerie_salee", baseUnit: "g", packSize: 500, price: [210, 500], synonyms: ["arborio"] },
  { id: "semoule", name: "Semoule de blé", aisle: "epicerie_salee", baseUnit: "g", packSize: 500, price: [120, 500], ...GLUTEN, synonyms: ["couscous"] },
  { id: "quinoa", name: "Quinoa", aisle: "epicerie_salee", baseUnit: "g", packSize: 400, price: [320, 400] },
  { id: "lentilles-vertes", name: "Lentilles vertes", aisle: "epicerie_salee", baseUnit: "g", packSize: 500, price: [190, 500] },
  { id: "lentilles-corail", name: "Lentilles corail", aisle: "epicerie_salee", baseUnit: "g", packSize: 500, price: [220, 500] },
  { id: "farine", name: "Farine de blé", aisle: "epicerie_salee", baseUnit: "g", densityGPerMl: 0.55, packSize: 1000, price: [95, 1000], ...GLUTEN, isStaple: true },
  { id: "bouillon", name: "Bouillon de légumes (cube)", aisle: "epicerie_salee", baseUnit: "pc", gramsPerPiece: 10, packSize: 10, pieceName: "cube", price: [140, 10], tags: ["gluten"], allergens: ["gluten", "celeri"] },

  // Conserves
  { id: "tomates-concassees", name: "Tomates concassées (conserve)", aisle: "conserves", baseUnit: "g", packSize: 400, price: [95, 400] },
  { id: "coulis-tomate", name: "Coulis de tomate", aisle: "conserves", baseUnit: "g", densityGPerMl: 1.05, packSize: 500, price: [110, 500], synonyms: ["passata", "sauce tomate"] },
  { id: "concentre-tomate", name: "Concentré de tomate", aisle: "conserves", baseUnit: "g", packSize: 140, price: [120, 140] },
  { id: "pois-chiches", name: "Pois chiches (conserve, égouttés)", aisle: "conserves", baseUnit: "g", packSize: 265, price: [95, 265] },
  { id: "haricots-rouges", name: "Haricots rouges (conserve, égouttés)", aisle: "conserves", baseUnit: "g", packSize: 250, price: [95, 250] },
  { id: "mais", name: "Maïs doux (conserve)", aisle: "conserves", baseUnit: "g", packSize: 285, price: [95, 285] },
  { id: "thon", name: "Thon au naturel (conserve)", aisle: "conserves", baseUnit: "g", packSize: 140, price: [230, 140], tags: ["poisson"], allergens: ["poissons"] },
  { id: "sardines", name: "Sardines à l'huile (conserve)", aisle: "conserves", baseUnit: "g", packSize: 135, price: [160, 135], tags: ["poisson"], allergens: ["poissons"] },
  { id: "lait-coco", name: "Lait de coco", aisle: "conserves", baseUnit: "ml", densityGPerMl: 1, packSize: 400, price: [180, 400] },

  // Surgelés
  { id: "epinards-surgeles", name: "Épinards hachés surgelés", aisle: "surgeles", baseUnit: "g", packSize: 750, price: [220, 750] },
  { id: "haricots-verts-surgeles", name: "Haricots verts surgelés", aisle: "surgeles", baseUnit: "g", packSize: 1000, price: [260, 1000] },
  { id: "petits-pois-surgeles", name: "Petits pois surgelés", aisle: "surgeles", baseUnit: "g", packSize: 1000, price: [270, 1000] },
  { id: "colin-surgele", name: "Filets de colin surgelés", aisle: "surgeles", baseUnit: "g", gramsPerPiece: 100, packSize: 400, price: [420, 400], tags: ["poisson"], allergens: ["poissons"] },

  // Condiments, épices
  { id: "sel", name: "Sel", aisle: "condiments", baseUnit: "g", packSize: 1000, price: [60, 1000], isStaple: true },
  { id: "poivre", name: "Poivre moulu", aisle: "condiments", baseUnit: "g", packSize: 50, price: [220, 50], isStaple: true },
  { id: "huile-olive", name: "Huile d'olive", aisle: "condiments", baseUnit: "ml", densityGPerMl: 0.92, packSize: 750, price: [750, 750], isStaple: true },
  { id: "huile-tournesol", name: "Huile de tournesol", aisle: "condiments", baseUnit: "ml", densityGPerMl: 0.92, packSize: 1000, price: [220, 1000], isStaple: true },
  { id: "vinaigre", name: "Vinaigre de vin", aisle: "condiments", baseUnit: "ml", densityGPerMl: 1, packSize: 500, price: [120, 500], allergens: ["sulfites"], isStaple: true },
  { id: "moutarde", name: "Moutarde de Dijon", aisle: "condiments", baseUnit: "g", densityGPerMl: 1.1, packSize: 370, price: [140, 370], allergens: ["moutarde"] },
  { id: "sauce-soja", name: "Sauce soja", aisle: "condiments", baseUnit: "ml", densityGPerMl: 1.2, packSize: 250, price: [220, 250], tags: ["gluten"], allergens: ["soja", "gluten"] },
  { id: "cumin", name: "Cumin moulu", aisle: "condiments", baseUnit: "g", densityGPerMl: 0.5, packSize: 40, price: [160, 40] },
  { id: "curry", name: "Curry en poudre", aisle: "condiments", baseUnit: "g", densityGPerMl: 0.5, packSize: 40, price: [160, 40] },
  { id: "paprika", name: "Paprika", aisle: "condiments", baseUnit: "g", densityGPerMl: 0.5, packSize: 40, price: [160, 40] },
  { id: "herbes-provence", name: "Herbes de Provence", aisle: "condiments", baseUnit: "g", densityGPerMl: 0.3, packSize: 30, price: [150, 30], synonyms: ["thym"] },
  { id: "miel", name: "Miel", aisle: "epicerie_sucree", baseUnit: "g", densityGPerMl: 1.4, packSize: 250, price: [350, 250], tags: ["miel"] },
  { id: "sucre", name: "Sucre en poudre", aisle: "epicerie_sucree", baseUnit: "g", densityGPerMl: 0.85, packSize: 1000, price: [120, 1000], isStaple: true },
  { id: "pesto", name: "Pesto au basilic", aisle: "epicerie_salee", baseUnit: "g", packSize: 190, price: [240, 190], tags: ["laitier", "lactose"], allergens: ["lait", "fruits_a_coque"] },
  { id: "cacahuetes", name: "Cacahuètes grillées", aisle: "epicerie_salee", baseUnit: "g", packSize: 200, price: [180, 200], allergens: ["arachides"] },
  { id: "sesame", name: "Graines de sésame", aisle: "epicerie_salee", baseUnit: "g", packSize: 100, price: [190, 100], allergens: ["sesame"] },
  { id: "vin-blanc", name: "Vin blanc sec (cuisine)", aisle: "boissons", baseUnit: "ml", densityGPerMl: 1, packSize: 750, price: [400, 750], tags: ["alcool"], allergens: ["sulfites"] },
  { id: "vin-rouge", name: "Vin rouge (cuisine)", aisle: "boissons", baseUnit: "ml", densityGPerMl: 1, packSize: 750, price: [450, 750], tags: ["alcool"], allergens: ["sulfites"] },
];

/** Substitutions économiques ou alternatives. ratio = quantité de remplacement par unité de base d'origine. */
export const SEED_SUBSTITUTIONS: { from: string; to: string; ratio: number; note?: string }[] = [
  { from: "boeuf-hache", to: "lentilles-vertes", ratio: 0.5, note: "Lentilles sèches, cuites dans la sauce : moitié du poids de viande." },
  { from: "boeuf-hache", to: "lentilles-corail", ratio: 0.5, note: "Elles fondent dans la sauce : idéal en bolognaise." },
  { from: "boeuf-bourguignon", to: "porc-saute", ratio: 1, note: "Cuisson plus courte (1 h)." },
  { from: "poulet-filet", to: "pois-chiches", ratio: 1, note: "Version végétarienne, même quantité égouttée." },
  { from: "poulet-filet", to: "dinde-escalope", ratio: 1 },
  { from: "poulet-cuisse", to: "pois-chiches", ratio: 0.6 },
  { from: "dinde-escalope", to: "poulet-cuisse", ratio: 1.3, note: "Cuisses désossées après cuisson." },
  { from: "saumon", to: "colin-surgele", ratio: 1, note: "Poisson blanc surgelé, moins cher." },
  { from: "saumon", to: "sardines", ratio: 0.6, note: "Riche en oméga‑3, à ajouter en fin de cuisson." },
  { from: "crevette", to: "colin-surgele", ratio: 1.2 },
  { from: "parmesan", to: "emmental", ratio: 1 },
  { from: "mozzarella", to: "emmental", ratio: 0.8 },
  { from: "chevre", to: "feta", ratio: 1 },
  { from: "feta", to: "emmental", ratio: 0.8 },
  { from: "creme-liquide", to: "lait", ratio: 1, note: "Plus léger : ajoutez une noix de beurre si besoin." },
  { from: "creme-fraiche", to: "yaourt", ratio: 0.008, note: "1 pot de yaourt pour 125 g de crème, hors du feu." },
  { from: "huile-olive", to: "huile-tournesol", ratio: 1 },
  { from: "tomate", to: "tomates-concassees", ratio: 1, note: "Conserve : moins chère hors saison." },
  { from: "tomate-cerise", to: "tomates-concassees", ratio: 1 },
  { from: "champignon", to: "poireau", ratio: 1 },
  { from: "brocoli", to: "haricots-verts-surgeles", ratio: 1 },
  { from: "courgette", to: "carotte", ratio: 1 },
  { from: "poivron", to: "carotte", ratio: 1 },
  { from: "aubergine", to: "courgette", ratio: 1 },
  { from: "patate-douce", to: "pomme-de-terre", ratio: 1 },
  { from: "butternut", to: "carotte", ratio: 0.8 },
  { from: "quinoa", to: "riz", ratio: 1 },
  { from: "riz-risotto", to: "riz", ratio: 1, note: "Moins crémeux mais fonctionne." },
  { from: "pain-de-mie", to: "baguette", ratio: 0.004 },
  { from: "lardons", to: "jambon", ratio: 0.022 },
  { from: "vin-blanc", to: "bouillon", ratio: 0.004, note: "Un demi-cube dilué remplace 12 cl de vin." },
  { from: "vin-rouge", to: "bouillon", ratio: 0.004 },
  { from: "tofu", to: "pois-chiches", ratio: 1 },
  { from: "spaghetti", to: "pates", ratio: 1 },
];
