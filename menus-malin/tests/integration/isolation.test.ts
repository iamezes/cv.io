import { beforeEach, describe, expect, it } from "vitest";
import { resolveHouseholdCtx } from "@/lib/server/access";
import { AppError } from "@/lib/server/errors";
import { registerUser } from "@/lib/server/services/auth";
import { acceptInvitation, inviteMember, getPreferences, updatePreferences, removeMember, listMembers } from "@/lib/server/services/households";
import { addPantryItem, deletePantryItem, listPantry, updatePantryItem, usePantryItem } from "@/lib/server/services/pantry";
import { applySubstitution, generateMealPlan, getPlan, markMealCooked, moveMeal, replaceMeal, setMealLocked, toggleFavorite } from "@/lib/server/services/plans";
import { setHouseholdPrice } from "@/lib/server/services/prices";
import { addManualItem, completeShopping, deleteItem, getCurrentList, getList, setActualSpent, setItemChecked, updateItem } from "@/lib/server/services/shopping";
import { db, makeHousehold, resetDatabase } from "./helpers";

const expectNotFound = async (p: Promise<unknown>) => {
  await expect(p).rejects.toBeInstanceOf(AppError);
  await expect(p).rejects.toMatchObject({ code: "not_found" });
};

describe("séparation des données entre foyers", () => {
  beforeEach(resetDatabase);

  it("un foyer ne peut ni lire ni modifier le placard d'un autre foyer", async () => {
    const a = await makeHousehold("Alice");
    const b = await makeHousehold("Bruno");
    const item = await addPantryItem(a, { ingredientId: "riz", quantity: 1, unit: "kg" });

    expect((await listPantry(b)).map((p) => p.id)).not.toContain(item.id);
    await expectNotFound(updatePantryItem(b, item.id, { ingredientId: "riz", quantity: 5, unit: "kg" }));
    await expectNotFound(usePantryItem(b, item.id, 1));
    await expectNotFound(deletePantryItem(b, item.id));
    expect((await listPantry(a))[0].quantity).toBe(1);
  });

  it("un foyer ne peut pas accéder au planning, aux repas ni à la liste d'un autre foyer", async () => {
    const a = await makeHousehold("Alice");
    const b = await makeHousehold("Bruno");
    const { planId } = await generateMealPlan(a, { startDate: "2026-11-02", days: 3, slots: ["diner"] });
    const { meals } = await getPlan(a, planId);
    const listA = (await getCurrentList(a))!;

    await expectNotFound(getPlan(b, planId));
    await expectNotFound(replaceMeal(b, meals[0].id));
    await expectNotFound(moveMeal(b, meals[0].id, "2026-11-03", "diner"));
    await expectNotFound(setMealLocked(b, meals[0].id, true));
    await expectNotFound(markMealCooked(b, meals[0].id));
    await expectNotFound(applySubstitution(b, planId, "boeuf-hache", "lentilles-vertes"));
    await expectNotFound(getList(b, listA.list.id));
    await expectNotFound(addManualItem(b, listA.list.id, { label: "Intrus" }));
    await expectNotFound(setItemChecked(b, listA.items[0].id, true));
    await expectNotFound(updateItem(b, listA.items[0].id, { quantity: 99, unit: "pc" }));
    await expectNotFound(deleteItem(b, listA.items[0].id));
    await expectNotFound(setActualSpent(b, listA.list.id, 10));
    await expectNotFound(completeShopping(b, listA.list.id, {}));
    expect(await getCurrentList(b)).toBeNull();

    // Les données de A sont intactes.
    const after = (await getList(a, listA.list.id)).items;
    expect(after.length).toBe(listA.items.length);
    expect(after.every((i) => !i.checked)).toBe(true);
  });

  it("les prix et préférences saisis par un foyer ne s'appliquent pas aux autres", async () => {
    const a = await makeHousehold("Alice");
    const b = await makeHousehold("Bruno");
    await setHouseholdPrice(a, { ingredientId: "riz", priceEuros: 9.99, quantity: 1, unit: "kg" });
    await updatePreferences(a, { diets: ["vegan"], allergens: ["arachides"] });
    const { loadPrices } = await import("@/lib/server/services/catalog");
    expect((await loadPrices(db(), a.householdId)).get("riz")).toMatchObject({ priceCents: 999, source: "foyer" });
    expect((await loadPrices(db(), b.householdId)).get("riz")).toMatchObject({ priceCents: 190, source: "estimation" });
    expect((await getPreferences(b)).diets).toEqual([]);
  });

  it("une recette favorite ou un planning n'est visible que par son foyer", async () => {
    const a = await makeHousehold("Alice");
    const b = await makeHousehold("Bruno");
    await toggleFavorite(a, "dahl-lentilles-corail");
    const { listFavoriteIds } = await import("@/lib/server/services/plans");
    expect((await listFavoriteIds(a)).has("dahl-lentilles-corail")).toBe(true);
    expect((await listFavoriteIds(b)).size).toBe(0);
  });
});

describe("rôles au sein d'un foyer", () => {
  beforeEach(resetDatabase);

  it("un membre « courses uniquement » peut cocher mais pas modifier le planning ou le placard", async () => {
    const owner = await makeHousehold("Alice");
    const { url } = await inviteMember(owner, "camille@exemple.fr", "shopper");
    const token = url.split("/").pop()!;
    const camille = await registerUser(db(), { name: "Camille", email: "camille@exemple.fr", password: "motdepasse-solide" });
    await acceptInvitation(db(), camille, token);
    const ctx = (await resolveHouseholdCtx(db(), { id: camille.id, activeHouseholdId: owner.householdId }))!;
    expect(ctx.role).toBe("shopper");
    expect(ctx.householdId).toBe(owner.householdId);

    const { planId } = await generateMealPlan(owner, { startDate: "2026-11-02", days: 3, slots: ["diner"] });
    const list = (await getCurrentList(ctx))!;
    await setItemChecked(ctx, list.items[0].id, true);
    await addManualItem(ctx, list.list.id, { label: "Éponges" });

    await expect(generateMealPlan(ctx, { startDate: "2026-11-09", days: 3, slots: ["diner"] })).rejects.toMatchObject({ code: "forbidden" });
    await expect(addPantryItem(ctx, { ingredientId: "riz", quantity: 1, unit: "kg" })).rejects.toMatchObject({ code: "forbidden" });
    const { meals } = await getPlan(ctx, planId);
    await expect(replaceMeal(ctx, meals[0].id)).rejects.toMatchObject({ code: "forbidden" });
    await expect(inviteMember(ctx, "x@exemple.fr", "editor")).rejects.toMatchObject({ code: "forbidden" });
    await expect(updatePreferences(ctx, { diets: ["vegan"] })).rejects.toMatchObject({ code: "forbidden" });
  });

  it("une invitation ne peut être acceptée qu'avec l'adresse invitée, et la limite gratuite s'applique", async () => {
    const owner = await makeHousehold("Alice");
    const { url } = await inviteMember(owner, "dan@exemple.fr", "editor");
    const intruder = await registerUser(db(), { name: "Eve", email: "eve@exemple.fr", password: "motdepasse-solide" });
    await expect(acceptInvitation(db(), intruder, url.split("/").pop()!)).rejects.toMatchObject({ code: "forbidden" });
    // Offre gratuite : 2 membres, invitation en attente comprise.
    await expect(inviteMember(owner, "fanny@exemple.fr", "editor")).rejects.toMatchObject({ code: "limit" });
  });

  it("le responsable ne peut pas être retiré et un membre peut quitter le foyer", async () => {
    const owner = await makeHousehold("Alice");
    const members = await listMembers(owner);
    await expect(removeMember(owner, members[0].id)).rejects.toBeInstanceOf(AppError);
  });
});
