"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { type ActionState, str, withHousehold } from "@/lib/server/action";
import { toggleFavorite } from "@/lib/server/services/plans";
import { createCustomRecipe, deleteCustomRecipe } from "@/lib/server/services/recipes";

export async function toggleFavoriteAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return withHousehold("editor", async (ctx) => {
    const fav = await toggleFavorite(ctx, str(fd, "recipeId"));
    revalidatePath("/recettes");
    revalidatePath(`/recettes/${str(fd, "recipeId")}`);
    return fav ? "Ajoutée aux favoris." : "Retirée des favoris.";
  });
}

export async function createRecipeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let id = "";
  const res = await withHousehold("editor", async (ctx) => {
    let payload: unknown;
    try {
      payload = JSON.parse(str(fd, "payload"));
    } catch {
      return { ok: false, error: "Formulaire invalide.", at: Date.now() };
    }
    id = await createCustomRecipe(ctx, payload as never);
  });
  if (!id) return res;
  revalidatePath("/recettes");
  redirect(`/recettes/${id}`);
}

export async function deleteRecipeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let ok = false;
  const res = await withHousehold("editor", async (ctx) => {
    await deleteCustomRecipe(ctx, str(fd, "recipeId"));
    ok = true;
  });
  if (!ok) return res;
  revalidatePath("/recettes");
  redirect("/recettes");
}
