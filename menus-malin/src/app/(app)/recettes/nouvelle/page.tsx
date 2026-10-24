import { CustomRecipeForm } from "@/components/RecipeForms";
import { Notice, PageHeader, PremiumLink } from "@/components/ui";
import { getDb } from "@/db";
import { loadIngredients } from "@/lib/server/services/catalog";
import { getEntitlements } from "@/lib/server/services/entitlements";
import { requireHouseholdCtx } from "@/lib/server/session";
import { pickerIngredients } from "@/lib/server/view";

export const metadata = { title: "Nouvelle recette" };

export default async function NewRecipePage() {
  const ctx = await requireHouseholdCtx("editor");
  const ent = await getEntitlements(getDb(), ctx.householdId);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Ajouter une recette du foyer" subtitle="Elle sera proposée dans vos plannings, avec les mêmes règles de budget et d'exclusion." />
      {ent.customRecipes ? (
        <div className="card">
          <CustomRecipeForm ingredients={pickerIngredients(await loadIngredients(getDb()))} />
        </div>
      ) : (
        <Notice title="Fonction Premium">
          Les recettes personnelles font partie de l'offre Premium. <PremiumLink />
        </Notice>
      )}
    </div>
  );
}
