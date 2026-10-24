import { describe, expect, it } from "vitest";
import { computeBasket, formatEuros, pantryAvailability, purchaseCost } from "@/lib/domain/basket";
import { consumeFromPantry, expiringSoon, mergeShoppingList, buildShoppingList, recipesUsingExpiring } from "@/lib/domain/shopping";
import { INGREDIENT_MAP, PRICES, RECIPES, RECIPE_MAP } from "./fixtures";

describe("déduction des stocks du placard", () => {
  it("agrège les lots du placard en convertissant les unités compatibles", () => {
    const { available, unconvertible } = pantryAvailability(
      [
        { ingredientId: "pates", quantity: 0.5, unit: "kg" },
        { ingredientId: "pates", quantity: 250, unit: "g" },
        { ingredientId: "tomate", quantity: 2, unit: "pc" },
        { ingredientId: "tomate", quantity: 100, unit: "g" },
        { ingredientId: "pates", quantity: 3, unit: "pc" }, // inconvertible
      ],
      INGREDIENT_MAP,
    );
    expect(available.get("pates")).toBe(750);
    expect(available.get("tomate")).toBe(340);
    expect(unconvertible).toHaveLength(1);
  });

  it("n'achète que le manque, arrondi au conditionnement", () => {
    const basket = computeBasket(
      new Map([
        ["pates", 600],
        ["oeuf", 7],
        ["tomate", 480],
      ]),
      new Map([
        ["pates", 250],
        ["oeuf", 1],
      ]),
      INGREDIENT_MAP,
      PRICES,
    );
    const pates = basket.lines.find((l) => l.ingredientId === "pates")!;
    expect(pates.fromPantryBase).toBe(250);
    expect(pates.shortfallBase).toBe(350);
    expect(pates.packs).toBe(1);
    expect(pates.purchaseBase).toBe(500);
    expect(pates.costCents).toBe(100);
    expect(pates.leftoverBase).toBe(150);

    const oeuf = basket.lines.find((l) => l.ingredientId === "oeuf")!;
    expect(oeuf.shortfallBase).toBe(6);
    expect(oeuf.packs).toBe(1);
    expect(oeuf.costCents).toBe(210);

    const tomate = basket.lines.find((l) => l.ingredientId === "tomate")!;
    expect(tomate.packs).toBeNull();
    expect(tomate.purchaseBase).toBe(480);
    expect(tomate.costCents).toBe(144);

    expect(basket.totalCents).toBe(100 + 210 + 144);
    expect(basket.pantryValueUsedCents).toBe(50 + 35);
  });

  it("ne compte rien quand le placard couvre tout", () => {
    const basket = computeBasket(new Map([["riz", 300]]), new Map([["riz", 1000]]), INGREDIENT_MAP, PRICES);
    expect(basket.totalCents).toBe(0);
    expect(basket.lines[0].purchaseBase).toBe(0);
  });

  it("signale les prix inconnus au lieu d'inventer un prix", () => {
    const basket = computeBasket(new Map([["riz", 300]]), new Map(), INGREDIENT_MAP, new Map());
    expect(basket.lines[0].costCents).toBeNull();
    expect(basket.unknownPriceIngredientIds).toEqual(["riz"]);
    expect(basket.totalCents).toBe(0);
  });

  it("calcule plusieurs conditionnements si nécessaire", () => {
    const r = purchaseCost(1001, INGREDIENT_MAP.get("pates")!, PRICES.get("pates"));
    expect(r.packs).toBe(3);
    expect(r.costCents).toBe(300);
  });

  it("retire du placard en commençant par la date limite la plus proche, dans l'unité de chaque lot", () => {
    const res = consumeFromPantry(
      [
        { id: "a", ingredientId: "pates", quantity: 1, unit: "kg", expiresOn: null },
        { id: "b", ingredientId: "pates", quantity: 200, unit: "g", expiresOn: "2026-11-03" },
        { id: "c", ingredientId: "oeuf", quantity: 2, unit: "pc", expiresOn: "2026-11-10" },
      ],
      [
        { ingredientId: "pates", quantityBase: 500 },
        { ingredientId: "oeuf", quantityBase: 3 },
      ],
      INGREDIENT_MAP,
    );
    const byId = Object.fromEntries(res.updates.map((u) => [u.id, u.quantity]));
    expect(byId.b).toBe(0); // lot le plus urgent épuisé en premier
    expect(byId.a).toBe(0.7); // reste 700 g, exprimé en kg
    expect(byId.c).toBe(0);
    expect(res.missing).toEqual([{ ingredientId: "oeuf", quantityBase: 1 }]);
  });

  it("liste les produits proches de leur date limite et les recettes qui les utilisent", () => {
    const stocks = [
      { ingredientId: "tomate", quantity: 3, unit: "pc" as const, expiresOn: "2026-11-03" },
      { ingredientId: "riz", quantity: 500, unit: "g" as const, expiresOn: "2027-06-01" },
      { ingredientId: "oeuf", quantity: 4, unit: "pc" as const, expiresOn: "2026-11-01" },
    ];
    const soon = expiringSoon(stocks, "2026-11-02");
    expect(soon.map((s) => s.ingredientId)).toEqual(["oeuf", "tomate"]);
    expect(soon[0].daysLeft).toBe(-1);
    const recipes = recipesUsingExpiring(RECIPES, ["tomate", "oeuf"]);
    expect(recipes.length).toBeGreaterThan(0);
    expect(recipes[0].matches.length).toBeGreaterThanOrEqual(1);
  });
});

describe("liste de courses", () => {
  it("regroupe les ingrédients de plusieurs repas, déduit le placard et classe par rayon", () => {
    const list = buildShoppingList(
      [
        { recipeId: "bolo", servings: 4 },
        { recipeId: "dahl", servings: 4 },
        { recipeId: "carbo", servings: 2 },
        { recipeId: "omelette", servings: 4, cooked: true }, // déjà cuisiné : ignoré
      ],
      RECIPE_MAP,
      INGREDIENT_MAP,
      [
        { ingredientId: "tomate", quantity: 2, unit: "pc" },
        { ingredientId: "huile", quantity: 1, unit: "l" },
      ],
      PRICES,
    );
    const byId = Object.fromEntries(list.items.map((i) => [`${i.ingredientId}:${i.kind}`, i]));
    // tomates : 4 + 3 = 7 pièces = 840 g, dont 240 g au placard
    expect(byId["tomate:achat"].neededQuantity).toBe(840);
    expect(byId["tomate:achat"].fromPantryQuantity).toBe(240);
    expect(byId["tomate:achat"].quantity).toBe(600);
    // pâtes : 400 + 200 = 600 g → 2 paquets de 500 g
    expect(byId["pates:achat"].quantity).toBe(1000);
    expect(byId["pates:achat"].packs).toBe(2);
    // huile entièrement couverte par le placard → pas sur la liste
    expect(byId["huile:achat"]).toBeUndefined();
    // l'omelette cuisinée n'ajoute pas de pommes de terre
    expect(byId["pdt:achat"]).toBeUndefined();
    // sel « selon votre goût » absent du placard → à vérifier, sans prix
    expect(byId["sel:a_verifier"].estimatedCostCents).toBeNull();
    // tri par rayon
    const aisles = list.items.map((i) => i.aisle);
    expect(aisles.indexOf("fruits_legumes")).toBeLessThan(aisles.indexOf("epicerie_salee"));
    // le total de la liste = somme des lignes
    expect(list.totalCents).toBe(list.items.reduce((s, i) => s + (i.estimatedCostCents ?? 0), 0));
  });

  it("conserve les ajouts manuels, les modifications et les cases cochées lors d'un recalcul", () => {
    const existing = [
      { id: "1", ingredientId: "pates", isManual: false, userModified: false, checked: true, kind: "achat" as const, quantity: 500, unit: "g" as const },
      { id: "2", ingredientId: "riz", isManual: false, userModified: true, checked: false, kind: "achat" as const, quantity: 2000, unit: "g" as const },
      { id: "3", ingredientId: null, isManual: true, userModified: false, checked: false, kind: "achat" as const, quantity: 1, unit: "pc" as const },
      { id: "4", ingredientId: "lardons", isManual: false, userModified: false, checked: false, kind: "achat" as const, quantity: 200, unit: "g" as const },
      { id: "5", ingredientId: "saumon", isManual: false, userModified: false, checked: true, kind: "achat" as const, quantity: 250, unit: "g" as const },
    ];
    const computed = buildShoppingList([{ recipeId: "dahl", servings: 4 }, { recipeId: "bolo", servings: 4 }], RECIPE_MAP, INGREDIENT_MAP, [], PRICES).items;
    const merge = mergeShoppingList(existing, computed);
    expect(merge.update.map((u) => u.existing.id)).toContain("1");
    expect(merge.keep.map((k) => k.id).sort()).toEqual(["2", "3", "5"]);
    expect(merge.remove.map((r) => r.id)).toEqual(["4"]);
    expect(merge.insert.map((i) => i.ingredientId)).toContain("lentilles");
    expect(merge.insert.map((i) => i.ingredientId)).not.toContain("pates");
  });

  it("formate les montants en euros", () => {
    expect(formatEuros(1234).replace(/\s/g, " ")).toBe("12,34 €");
    expect(formatEuros(-500).replace(/\s/g, " ")).toBe("−5,00 €");
  });
});
