import { describe, expect, it } from "vitest";
import { mealNeeds, scaleFactor, scaleIngredients, suggestedServings, sumNeeds } from "@/lib/domain/portions";
import { compatibleUnits, formatBaseQuantity, formatQuantity, fromBase, roundUpForPurchase, toBase } from "@/lib/domain/units";
import { INGREDIENT_MAP, RECIPE_MAP } from "./fixtures";

const get = (id: string) => INGREDIENT_MAP.get(id)!;

describe("conversion d'unités", () => {
  it("convertit les masses et volumes de même nature", () => {
    expect(toBase(1.5, "kg", get("pates"))).toBe(1500);
    expect(toBase(25, "cl", get("lait"))).toBe(250);
    expect(toBase(2, "cs", get("huile"))).toBe(30);
    expect(toBase(3, "cc", get("huile"))).toBe(15);
    expect(toBase(1, "l", get("lait"))).toBe(1000);
  });

  it("convertit pièces ↔ grammes grâce au poids moyen", () => {
    expect(toBase(2, "pc", get("tomate"))).toBe(240);
    expect(fromBase(360, "pc", get("tomate"))).toBe(3);
    expect(toBase(120, "g", get("oeuf"))).toBe(2);
  });

  it("convertit volume ↔ masse grâce à la masse volumique", () => {
    expect(toBase(103, "g", get("lait"))).toBeCloseTo(100, 6);
    expect(fromBase(1000, "kg", get("lait"))).toBeCloseTo(1.03, 6);
  });

  it("refuse les conversions sans facteur connu", () => {
    expect(toBase(1, "pc", get("pates"))).toBeNull();
    expect(toBase(1, "l", get("tomate"))).toBeNull();
    expect(compatibleUnits(get("pates"))).not.toContain("pc");
    expect(compatibleUnits(get("tomate"))).toContain("pc");
  });

  it("arrondit les achats vers le haut", () => {
    expect(roundUpForPurchase(2.1, "pc")).toBe(3);
    expect(roundUpForPurchase(3, "pc")).toBe(3);
    expect(roundUpForPurchase(42, "g")).toBe(45);
    expect(roundUpForPurchase(342, "g")).toBe(350);
    expect(roundUpForPurchase(1210, "g")).toBe(1250);
    expect(roundUpForPurchase(0, "g")).toBe(0);
    // pas d'arrondi parasite dû aux flottants
    expect(roundUpForPurchase(0.1 + 0.2 + 2.7, "pc")).toBe(3);
  });

  it("formate les quantités en français", () => {
    expect(formatQuantity(1.5, "kg")).toBe("1,5 kg");
    expect(formatQuantity(2, "pc", "gousse")).toBe("2 gousses");
    expect(formatQuantity(1, "pc", "œuf")).toBe("1 œuf");
    expect(formatBaseQuantity(1500, get("pates"))).toBe("1,5 kg");
    expect(formatBaseQuantity(250, get("lait"))).toBe("25 cl");
    expect(formatQuantity(2, "cs")).toBe("2 c. à soupe");
  });
});

describe("calcul des portions", () => {
  it("calcule le coefficient et refuse les valeurs invalides", () => {
    expect(scaleFactor(4, 6)).toBe(1.5);
    expect(scaleFactor(4, 2)).toBe(0.5);
    expect(() => scaleFactor(0, 4)).toThrow();
    expect(() => scaleFactor(4, -1)).toThrow();
    expect(() => scaleFactor(4, Number.NaN)).toThrow();
  });

  it("ajuste chaque ingrédient proportionnellement et conserve « selon votre goût »", () => {
    const carbo = RECIPE_MAP.get("carbo")!;
    const scaled = scaleIngredients(carbo.ingredients, carbo.servings, 6);
    expect(scaled.find((l) => l.ingredientId === "pates")!.quantity).toBe(600);
    expect(scaled.find((l) => l.ingredientId === "oeuf")!.quantity).toBe(4.5);
    expect(scaled.find((l) => l.ingredientId === "sel")!.quantity).toBeNull();
  });

  it("est réversible : 4 → 3 → 4 portions redonne les quantités d'origine", () => {
    const bolo = RECIPE_MAP.get("bolo")!;
    const three = scaleIngredients(bolo.ingredients, 4, 3);
    const back = scaleIngredients(three, 3, 4);
    back.forEach((l, i) => expect(l.quantity).toBeCloseTo(bolo.ingredients[i].quantity!, 2));
  });

  it("calcule les besoins en unité de base pour un repas", () => {
    const bolo = RECIPE_MAP.get("bolo")!;
    const { needs, toTaste } = mealNeeds(bolo.ingredients, bolo.servings, 2, INGREDIENT_MAP);
    const byId = Object.fromEntries(needs.map((n) => [n.ingredientId, n.quantityBase]));
    expect(byId.pates).toBe(200);
    expect(byId.tomate).toBe(240); // 2 tomates × 120 g
    expect(byId.oignon).toBe(50);
    expect(byId.huile).toBe(15); // 1 c. à soupe
    expect(toTaste).toEqual([]);
  });

  it("applique les substitutions avec leur ratio", () => {
    const bolo = RECIPE_MAP.get("bolo")!;
    const { needs } = mealNeeds(bolo.ingredients, 4, 4, INGREDIENT_MAP, {
      substitutions: [{ fromIngredientId: "boeuf", toIngredientId: "lentilles", ratio: 0.5 }],
    });
    expect(needs.find((n) => n.ingredientId === "boeuf")).toBeUndefined();
    expect(needs.find((n) => n.ingredientId === "lentilles")!.quantityBase).toBe(200);
  });

  it("additionne les besoins identiques de plusieurs repas", () => {
    const a = mealNeeds(RECIPE_MAP.get("bolo")!.ingredients, 4, 4, INGREDIENT_MAP).needs;
    const b = mealNeeds(RECIPE_MAP.get("carbo")!.ingredients, 4, 2, INGREDIENT_MAP).needs;
    const total = sumNeeds([a, b]);
    expect(total.get("pates")).toBe(600);
    expect(total.get("parmesan")).toBe(65);
  });

  it("suggère un nombre de portions selon la composition du foyer", () => {
    expect(suggestedServings(2, 0)).toBe(2);
    expect(suggestedServings(2, 2)).toBe(4); // 2 + 1,5 → 4
    expect(suggestedServings(1, 1)).toBe(2);
    expect(suggestedServings(0, 0)).toBe(1);
    expect(suggestedServings(40, 0)).toBe(20);
  });
});
