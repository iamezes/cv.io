"use server";

import { revalidatePath } from "next/cache";
import { type ActionState, str, withHousehold } from "@/lib/server/action";
import { resetHouseholdPrice, setHouseholdPrice } from "@/lib/server/services/prices";

export async function setPriceAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("shopper", async (ctx) => {
    await setHouseholdPrice(ctx, {
      ingredientId: str(fd, "ingredientId"),
      priceEuros: str(fd, "priceEuros").replace(",", "."),
      quantity: str(fd, "quantity").replace(",", "."),
      unit: str(fd, "unit") as never,
    });
    revalidatePath("/prix");
    revalidatePath("/courses");
    revalidatePath("/planning");
    return "Prix enregistré pour votre foyer. Les estimations sont recalculées.";
  });
}

export async function resetPriceAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("shopper", async (ctx) => {
    await resetHouseholdPrice(ctx, str(fd, "ingredientId"));
    revalidatePath("/prix");
    revalidatePath("/courses");
    revalidatePath("/planning");
    return "Estimation par défaut rétablie.";
  });
}
