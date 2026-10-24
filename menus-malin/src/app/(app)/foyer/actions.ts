"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { todayInParis } from "@/lib/domain/dates";
import type { MealSlot } from "@/lib/domain/types";
import { type ActionState, str, strs, toActionError, withHousehold } from "@/lib/server/action";
import { loadIngredients } from "@/lib/server/services/catalog";
import {
  createHousehold,
  getHousehold,
  inviteMember,
  markOnboarded,
  removeMember,
  revokeInvitation,
  switchHousehold,
  updateHousehold,
  updateMemberRole,
  updatePreferences,
} from "@/lib/server/services/households";
import { addPantryItem } from "@/lib/server/services/pantry";
import { generateMealPlan } from "@/lib/server/services/plans";
import { getHouseholdCtx, getSessionUser } from "@/lib/server/session";

function householdInput(fd: FormData) {
  return {
    name: str(fd, "name"),
    adults: str(fd, "adults"),
    children: str(fd, "children"),
    servings: str(fd, "servings") || undefined,
    weeklyBudgetEuros: str(fd, "weeklyBudgetEuros").replace(",", "."),
    mealSlots: strs(fd, "mealSlots") as MealSlot[],
    planDays: str(fd, "planDays") || 7,
  };
}

export async function saveHouseholdAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const next = str(fd, "next");
  try {
    const user = await getSessionUser();
    if (!user) return { ok: false, error: "Votre session a expiré.", at: Date.now() };
    const ctx = await getHouseholdCtx();
    if (ctx) {
      const res = await withHousehold("editor", async (c) => {
        await updateHousehold(c, householdInput(fd));
      });
      if (!res?.ok) return res;
    } else {
      await createHousehold(getDb(), user.id, householdInput(fd));
    }
  } catch (err) {
    return toActionError(err);
  }
  revalidatePath("/", "layout");
  if (next) redirect(next);
  return { ok: true, message: "Foyer enregistré.", at: Date.now() };
}

export async function savePreferencesAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const next = str(fd, "next");
  const res = await withHousehold("editor", async (ctx) => {
    await updatePreferences(ctx, {
      diets: strs(fd, "diets") as never,
      allergens: strs(fd, "allergens") as never,
      equipment: strs(fd, "equipment") as never,
      maxPrepMinutes: str(fd, "maxPrepMinutes") ? Number(str(fd, "maxPrepMinutes")) : null,
      excludedIngredientIds: strs(fd, "excluded"),
    });
  });
  if (!res?.ok) return res;
  revalidatePath("/", "layout");
  if (next) redirect(next);
  return { ok: true, message: "Préférences enregistrées. Elles s'appliquent aux prochains plannings et remplacements.", at: Date.now() };
}

/** Ajout rapide des produits de base cochés pendant l'accueil (quantité = un conditionnement). */
export async function quickAddBasicsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    const ids = strs(fd, "basics");
    const ingredients = await loadIngredients(ctx.db);
    let added = 0;
    for (const id of ids) {
      const ing = ingredients.get(id);
      if (!ing) continue;
      await addPantryItem(ctx, { ingredientId: id, quantity: ing.packSize ?? (ing.baseUnit === "pc" ? 1 : 500), unit: ing.baseUnit });
      added++;
    }
    revalidatePath("/placard");
    return { ok: true, message: added ? `${added} produit(s) ajouté(s) au placard.` : "Aucun produit sélectionné.", at: Date.now() };
  });
}

export async function finishOnboardingAction(_: ActionState, _fd: FormData): Promise<ActionState> {
  let ok = false;
  const res = await withHousehold("editor", async (ctx) => {
    await markOnboarded(ctx);
    const h = await getHousehold(ctx);
    await generateMealPlan(ctx, { startDate: todayInParis(), days: h.planDays, slots: h.mealSlots as MealSlot[] });
    ok = true;
  });
  if (!ok) return res;
  revalidatePath("/", "layout");
  redirect("/planning?nouveau=1");
}

export async function inviteAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("owner", async (ctx) => {
    const { url, delivered } = await inviteMember(ctx, str(fd, "email"), (str(fd, "role") || "editor") as "editor" | "shopper");
    revalidatePath("/foyer");
    return {
      ok: true,
      message: delivered ? "Invitation envoyée par e-mail." : "Invitation créée. Envoyez ce lien à la personne invitée :",
      data: delivered ? undefined : { url },
      at: Date.now(),
    };
  });
}

export async function revokeInvitationAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("owner", async (ctx) => {
    await revokeInvitation(ctx, str(fd, "id"));
    revalidatePath("/foyer");
    return "Invitation annulée.";
  });
}

export async function updateRoleAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("owner", async (ctx) => {
    await updateMemberRole(ctx, str(fd, "memberId"), str(fd, "role") as "editor" | "shopper");
    revalidatePath("/foyer");
    return "Rôle mis à jour.";
  });
}

export async function removeMemberAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let leftSelf = false;
  const res = await withHousehold("shopper", async (ctx) => {
    const memberId = str(fd, "memberId");
    const self = str(fd, "self") === "1";
    await removeMember(ctx, memberId);
    leftSelf = self;
    revalidatePath("/foyer");
    return "Membre retiré du foyer.";
  });
  if (leftSelf && res?.ok) redirect("/tableau-de-bord");
  return res;
}

export async function switchHouseholdAction(fd: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  await switchHousehold(getDb(), user.id, str(fd, "householdId"));
  revalidatePath("/", "layout");
  redirect("/tableau-de-bord");
}
