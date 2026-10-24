"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { MealSlot } from "@/lib/domain/types";
import { type ActionState, str, strs, withHousehold } from "@/lib/server/action";
import {
  applySubstitution,
  generateMealPlan,
  markMealCooked,
  moveMeal,
  removeSubstitution,
  replaceMeal,
  replacementOptions,
  setMealLocked,
  setMealServings,
  toggleFavorite,
  unmarkMealCooked,
} from "@/lib/server/services/plans";

function refresh() {
  revalidatePath("/planning");
  revalidatePath("/courses");
  revalidatePath("/tableau-de-bord");
  revalidatePath("/placard");
}

export async function generatePlanAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let done = false;
  const res = await withHousehold("editor", async (ctx) => {
    const budget = str(fd, "budgetEuros").replace(",", ".");
    await generateMealPlan(ctx, {
      startDate: str(fd, "startDate"),
      days: Number(str(fd, "days")),
      slots: strs(fd, "slots") as MealSlot[],
      budgetEuros: budget ? Number(budget) : undefined,
      keepLocked: str(fd, "keepLocked") === "on",
    });
    done = true;
  });
  if (!done) return res;
  refresh();
  redirect("/planning?nouveau=1");
}

export async function replacementOptionsAction(mealId: string) {
  return withHousehold("editor", async (ctx) => ({ ok: true, data: { options: await replacementOptions(ctx, mealId) } }));
}

export async function replaceMealAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    await replaceMeal(ctx, str(fd, "mealId"), str(fd, "recipeId") || null);
    refresh();
    return "Repas remplacé, liste de courses mise à jour.";
  });
}

export async function moveMealAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    const [date, slot] = str(fd, "target").split("|");
    await moveMeal(ctx, str(fd, "mealId"), date, slot as MealSlot);
    refresh();
    return "Repas déplacé.";
  });
}

export async function toggleLockAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    await setMealLocked(ctx, str(fd, "mealId"), str(fd, "locked") === "1");
    refresh();
  });
}

export async function servingsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    await setMealServings(ctx, str(fd, "mealId"), Number(str(fd, "servings")));
    refresh();
  });
}

export async function favoriteAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    const fav = await toggleFavorite(ctx, str(fd, "recipeId"));
    refresh();
    revalidatePath("/recettes");
    return fav ? "Ajouté aux favoris : cette recette sera proposée plus souvent." : "Retiré des favoris.";
  });
}

export async function cookedAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    if (str(fd, "undo") === "1") {
      await unmarkMealCooked(ctx, str(fd, "mealId"));
      refresh();
      return "Repas remis à cuisiner (le placard n'est pas recrédité).";
    }
    const { missing } = await markMealCooked(ctx, str(fd, "mealId"));
    refresh();
    return missing.length
      ? `Bon appétit ! Ingrédients retirés du placard. Il manquait : ${missing.map((m) => m.name).join(", ")}.`
      : "Bon appétit ! Les ingrédients ont été retirés du placard.";
  });
}

export async function substitutionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    const n = await applySubstitution(ctx, str(fd, "planId"), str(fd, "from"), str(fd, "to"));
    refresh();
    return `Remplacement appliqué à ${n} repas.`;
  });
}

export async function removeSubstitutionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    await removeSubstitution(ctx, str(fd, "mealId"), str(fd, "from"));
    refresh();
    return "Ingrédient d'origine rétabli.";
  });
}
