"use server";

import { revalidatePath } from "next/cache";
import { type ActionState, str, withHousehold } from "@/lib/server/action";
import {
  addManualItem,
  completeShopping,
  createEmptyList,
  deleteItem,
  restoreDismissed,
  setActualSpent,
  setItemChecked,
  updateItem,
} from "@/lib/server/services/shopping";

function refresh() {
  revalidatePath("/courses");
  revalidatePath("/tableau-de-bord");
}

export async function toggleItemAction(itemId: string, checked: boolean): Promise<ActionState> {
  return withHousehold("shopper", async (ctx) => {
    await setItemChecked(ctx, itemId, checked);
    refresh();
  });
}

export async function addItemAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("shopper", async (ctx) => {
    await addManualItem(ctx, str(fd, "listId"), {
      label: str(fd, "label"),
      quantity: str(fd, "quantity").replace(",", ".") || 1,
      unit: (str(fd, "unit") || "pc") as never,
      ingredientId: str(fd, "ingredientId") || undefined,
    });
    refresh();
    return "Article ajouté.";
  });
}

export async function updateItemAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    await updateItem(ctx, str(fd, "itemId"), { quantity: str(fd, "quantity").replace(",", "."), unit: str(fd, "unit") as never, label: str(fd, "label") || undefined });
    refresh();
    return "Article modifié.";
  });
}

export async function deleteItemAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    await deleteItem(ctx, str(fd, "itemId"));
    refresh();
    return "Article retiré de la liste.";
  });
}

export async function restoreDismissedAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    await restoreDismissed(ctx, str(fd, "listId"));
    refresh();
    return "Articles retirés réaffichés.";
  });
}

export async function completeShoppingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("shopper", async (ctx) => {
    const { addedToPantry, remainingItems } = await completeShopping(ctx, str(fd, "listId"), {
      actualSpentEuros: str(fd, "actualSpentEuros").replace(",", "."),
      addToPantry: str(fd, "addToPantry") === "on",
    });
    refresh();
    revalidatePath("/placard");
    const parts = ["Courses terminées !"];
    if (addedToPantry) parts.push(`${addedToPantry} article(s) ajouté(s) au placard.`);
    if (remainingItems) parts.push(`${remainingItems} article(s) restent à acheter dans une liste complémentaire.`);
    return parts.join(" ");
  });
}

export async function setSpentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("shopper", async (ctx) => {
    const v = str(fd, "actualSpentEuros").replace(",", ".");
    await setActualSpent(ctx, str(fd, "listId"), v === "" ? null : Number(v));
    refresh();
    return "Montant enregistré.";
  });
}

export async function newListAction(_: ActionState, _fd: FormData): Promise<ActionState> {
  return withHousehold("shopper", async (ctx) => {
    await createEmptyList(ctx);
    refresh();
    return "Nouvelle liste créée.";
  });
}
