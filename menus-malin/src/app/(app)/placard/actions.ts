"use server";

import { revalidatePath } from "next/cache";
import { type ActionState, str, withHousehold } from "@/lib/server/action";
import { addPantryItem, deletePantryItem, updatePantryItem, usePantryItem } from "@/lib/server/services/pantry";
import { getActivePlan, refreshPlan } from "@/lib/server/services/plans";
import type { HouseholdCtx } from "@/lib/server/access";

function input(fd: FormData) {
  return {
    ingredientId: str(fd, "ingredientId"),
    quantity: str(fd, "quantity").replace(",", "."),
    unit: str(fd, "unit") as never,
    expiresOn: str(fd, "expiresOn"),
    location: (str(fd, "location") || "placard") as never,
  };
}

/** Le placard change : la liste de courses du planning en cours est recalculée. */
async function afterPantryChange(ctx: HouseholdCtx) {
  const active = await getActivePlan(ctx);
  if (active) await refreshPlan(ctx, active.plan.id);
  revalidatePath("/placard");
  revalidatePath("/courses");
  revalidatePath("/tableau-de-bord");
}

export async function addPantryAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    const row = await addPantryItem(ctx, input(fd));
    await afterPantryChange(ctx);
    return { ok: true, message: "Ajouté au placard. La liste de courses est mise à jour.", data: { id: row.id }, at: Date.now() };
  });
}

export async function updatePantryAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    await updatePantryItem(ctx, str(fd, "id"), input(fd));
    await afterPantryChange(ctx);
    return "Modifié.";
  });
}

export async function usePantryAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    await usePantryItem(ctx, str(fd, "id"), Number(str(fd, "quantity").replace(",", ".")));
    await afterPantryChange(ctx);
    return "Stock mis à jour.";
  });
}

export async function deletePantryAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    await deletePantryItem(ctx, str(fd, "id"));
    await afterPantryChange(ctx);
    return "Retiré du placard.";
  });
}
