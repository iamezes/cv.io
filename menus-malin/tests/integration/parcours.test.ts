import { beforeEach, describe, expect, it } from "vitest";
import { subscriptions } from "@/db/schema";
import { checkRecipe } from "@/lib/domain/exclusions";
import { authenticate, createSession, requestPasswordReset, resetPassword, validateSession } from "@/lib/server/services/auth";
import { loadIngredients, loadRecipes } from "@/lib/server/services/catalog";
import { getEntitlements } from "@/lib/server/services/entitlements";
import { updatePreferences } from "@/lib/server/services/households";
import { addPantryItem, listPantry } from "@/lib/server/services/pantry";
import {
  applySubstitution,
  budgetAnalysisForPlan,
  generateMealPlan,
  getPlan,
  markMealCooked,
  moveMeal,
  replaceMeal,
  replacementOptions,
  setMealLocked,
  setMealServings,
} from "@/lib/server/services/plans";
import { setHouseholdPrice } from "@/lib/server/services/prices";
import { addManualItem, completeShopping, deleteItem, getCurrentList, setItemChecked, spentThisWeek, updateItem } from "@/lib/server/services/shopping";
import { db, makeHousehold, resetDatabase } from "./helpers";

describe("parcours complet", () => {
  beforeEach(resetDatabase);

  it("compte → foyer → placard → planning dans le budget → liste cohérente → courses → cuisine", async () => {
    const ctx = await makeHousehold("Famille Martin", { budget: 70 });
    await updatePreferences(ctx, { diets: ["sans_porc"], allergens: ["arachides"], excludedIngredientIds: ["champignon"] });
    await addPantryItem(ctx, { ingredientId: "riz", quantity: 1, unit: "kg" });
    await addPantryItem(ctx, { ingredientId: "huile-tournesol", quantity: 1, unit: "l" });
    await addPantryItem(ctx, { ingredientId: "sel", quantity: 500, unit: "g" });
    await addPantryItem(ctx, { ingredientId: "oignon", quantity: 3, unit: "pc", expiresOn: "2026-11-04" });

    const { planId, withinBudget, estimatedCents, budgetCents } = await generateMealPlan(ctx, {
      startDate: "2026-11-02",
      days: 7,
      slots: ["diner"],
    });
    expect(budgetCents).toBe(7000);
    expect(withinBudget).toBe(true);
    expect(estimatedCents).toBeLessThanOrEqual(7000);

    // Exclusions respectées
    const { meals } = await getPlan(ctx, planId);
    expect(meals).toHaveLength(7);
    const ingredients = await loadIngredients(db());
    const recipes = new Map((await loadRecipes(db(), ctx.householdId)).map((r) => [r.id, r]));
    const rules = { diets: ["sans_porc" as const], allergens: ["arachides" as const], excludedIngredientIds: ["champignon"] };
    for (const m of meals) expect(checkRecipe(recipes.get(m.recipeId)!, ingredients, rules).allowed).toBe(true);

    // Liste de courses : total = estimation du planning, placard déduit
    const current = (await getCurrentList(ctx))!;
    expect(current.list.estimatedCostCents).toBe(estimatedCents);
    const riz = current.items.find((i) => i.ingredientId === "riz");
    if (riz) expect(riz.fromPantryQuantity).toBeGreaterThan(0);
    expect(current.items.find((i) => i.ingredientId === "sel")).toBeUndefined();
    for (const item of current.items.filter((i) => i.kind === "achat")) {
      expect(item.quantity + item.fromPantryQuantity).toBeGreaterThanOrEqual(item.neededQuantity - 0.001);
    }

    // Modifier le planning : remplacer, déplacer, verrouiller, ajuster les portions
    const options = await replacementOptions(ctx, meals[0].id);
    expect(options.length).toBeGreaterThan(0);
    await replaceMeal(ctx, meals[0].id, options[0].recipeId);
    await moveMeal(ctx, meals[0].id, meals[1].date, "diner");
    await setMealLocked(ctx, meals[2].id, true);
    await setMealServings(ctx, meals[3].id, 6);
    const after = await getPlan(ctx, planId);
    expect(after.meals.find((m) => m.id === meals[0].id)).toMatchObject({ recipeId: options[0].recipeId, date: meals[1].date });
    expect(after.meals.find((m) => m.id === meals[1].id)!.date).toBe(meals[0].date);
    expect(after.meals.find((m) => m.id === meals[2].id)!.locked).toBe(true);
    expect(after.plan.estimatedCostCents).toBe((await getCurrentList(ctx))!.list.estimatedCostCents);

    // Régénération : le repas verrouillé est conservé
    const regenerated = await generateMealPlan(ctx, { startDate: "2026-11-02", days: 7, slots: ["diner"] });
    const kept = (await getPlan(ctx, regenerated.planId)).meals.find((m) => m.date === meals[2].date)!;
    expect(kept.recipeId).toBe(meals[2].recipeId);
    expect(kept.locked).toBe(true);

    // Courses : modifier, ajouter, supprimer, cocher, terminer avec montant réel
    let list = (await getCurrentList(ctx))!;
    const achats = list.items.filter((i) => i.kind === "achat");
    await updateItem(ctx, achats[0].id, { quantity: achats[0].quantity * 2, unit: achats[0].unit as "g" });
    await addManualItem(ctx, list.list.id, { label: "Papier toilette", quantity: 1, unit: "pc" });
    await deleteItem(ctx, achats[1].id);
    for (const item of achats.slice(2)) await setItemChecked(ctx, item.id, true);
    await setItemChecked(ctx, achats[0].id, true);

    // Un recalcul conserve les modifications de l'utilisateur
    await setMealServings(ctx, (await getPlan(ctx, regenerated.planId)).meals[4].id, 5);
    list = (await getCurrentList(ctx))!;
    expect(list.items.find((i) => i.id === achats[0].id)!.quantity).toBe(achats[0].quantity * 2);
    expect(list.items.find((i) => i.label === "Papier toilette")).toBeDefined();
    expect(list.items.find((i) => i.id === achats[1].id)).toBeUndefined();

    const pantryBefore = (await listPantry(ctx)).length;
    const { addedToPantry } = await completeShopping(ctx, list.list.id, { actualSpentEuros: 58.4, addToPantry: true });
    expect(addedToPantry).toBe(achats.length - 1);
    expect((await listPantry(ctx)).length).toBeGreaterThan(pantryBefore);
    expect(await spentThisWeek(ctx)).toBe(5840);

    // Les articles non achetés passent dans une liste complémentaire, sans ce qui a été acheté
    const follow = (await getCurrentList(ctx))!;
    expect(follow.list.id).not.toBe(list.list.id);
    expect(follow.list.status).toBe("open");
    expect(follow.items.map((i) => i.ingredientId)).toContain(achats[1].ingredientId);
    for (const bought of achats.slice(2)) expect(follow.items.map((i) => i.ingredientId)).not.toContain(bought.ingredientId);

    // Cuisiner un repas déduit les ingrédients du placard
    const plan = await getPlan(ctx, regenerated.planId);
    const target = plan.meals.find((m) => m.recipeId !== "x")!;
    const stockBefore = await listPantry(ctx);
    await markMealCooked(ctx, target.id);
    const stockAfter = await listPantry(ctx);
    const total = (rows: typeof stockBefore) => rows.reduce((s, r) => s + r.quantity, 0);
    expect(total(stockAfter)).toBeLessThan(total(stockBefore));
    expect((await getPlan(ctx, regenerated.planId)).meals.find((m) => m.id === target.id)!.cookedAt).not.toBeNull();
  });

  it("un budget trop faible est signalé avec une explication et des substitutions applicables", async () => {
    const ctx = await makeHousehold("Petit budget", { budget: 10 });
    const { planId, withinBudget } = await generateMealPlan(ctx, { startDate: "2026-11-02", days: 7, slots: ["dejeuner", "diner"] });
    expect(withinBudget).toBe(false);
    const analysis = await budgetAnalysisForPlan(ctx, planId);
    expect(analysis.withinBudget).toBe(false);
    expect(analysis.minimumCents).toBeGreaterThan(1000);
    expect(analysis.reasons.length).toBeGreaterThan(0);
    expect(analysis.cheaperRecipes.length).toBeGreaterThan(0);

    if (analysis.substitutions.length > 0) {
      const s = analysis.substitutions[0];
      const before = (await getPlan(ctx, planId)).plan.estimatedCostCents;
      await applySubstitution(ctx, planId, s.fromIngredientId, s.toIngredientId);
      expect((await getPlan(ctx, planId)).plan.estimatedCostCents).toBeLessThan(before);
    }
  });

  it("modifier un prix met à jour l'estimation du panier", async () => {
    const ctx = await makeHousehold("Prix");
    await generateMealPlan(ctx, { startDate: "2026-11-02", days: 3, slots: ["diner"] });
    const list = (await getCurrentList(ctx))!;
    const item = list.items.find((i) => i.kind === "achat" && i.ingredientId && (i.estimatedCostCents ?? 0) > 0)!;
    await setHouseholdPrice(ctx, { ingredientId: item.ingredientId!, priceEuros: 50, quantity: 1, unit: item.unit === "pc" ? "pc" : item.unit === "ml" ? "l" : "kg" });
    const after = (await getCurrentList(ctx))!;
    expect(after.list.estimatedCostCents).toBeGreaterThan(list.list.estimatedCostCents);
  });

  it("l'offre gratuite limite le nombre de plannings par mois, pas Premium", async () => {
    const ctx = await makeHousehold("Limites");
    for (let i = 0; i < 4; i++) await generateMealPlan(ctx, { startDate: "2026-11-02", days: 3, slots: ["diner"] });
    await expect(generateMealPlan(ctx, { startDate: "2026-11-02", days: 3, slots: ["diner"] })).rejects.toMatchObject({ code: "limit" });
    await db().insert(subscriptions).values({ householdId: ctx.householdId, status: "active", source: "manual" });
    expect((await getEntitlements(db(), ctx.householdId)).premium).toBe(true);
    await generateMealPlan(ctx, { startDate: "2026-11-02", days: 3, slots: ["diner"] });
  });
});

describe("authentification", () => {
  beforeEach(resetDatabase);

  it("connexion, session et réinitialisation du mot de passe", async () => {
    const ctx = await makeHousehold("Auth");
    await expect(authenticate(db(), ctx.email, "mauvais-mot-de-passe", "test")).rejects.toThrow("incorrect");
    const user = await authenticate(db(), ctx.email.toUpperCase(), "motdepasse-solide", "test");
    const { token } = await createSession(db(), user.id);
    expect((await validateSession(db(), token))?.id).toBe(user.id);
    expect(await validateSession(db(), "jeton-invalide")).toBeNull();

    // Pas de fuite d'information pour une adresse inconnue
    expect(await requestPasswordReset(db(), "inconnu@exemple.fr", "test")).toEqual({});
    const { resetUrl } = await requestPasswordReset(db(), ctx.email, "test");
    const resetToken = new URL(resetUrl!).searchParams.get("token")!;
    await resetPassword(db(), resetToken, "nouveau-mot-de-passe");
    // Les sessions existantes sont révoquées et le lien n'est utilisable qu'une fois
    expect(await validateSession(db(), token)).toBeNull();
    await expect(resetPassword(db(), resetToken, "encore-un-autre-mdp")).rejects.toThrow("plus valable");
    await authenticate(db(), ctx.email, "nouveau-mot-de-passe", "test2");
  });

  it("limite les tentatives de connexion", async () => {
    const ctx = await makeHousehold("Brute force");
    for (let i = 0; i < 8; i++) await authenticate(db(), ctx.email, "faux", `ip-${i}`).catch(() => undefined);
    await expect(authenticate(db(), ctx.email, "motdepasse-solide", "ip-x")).rejects.toMatchObject({ code: "rate_limited" });
  });
});
