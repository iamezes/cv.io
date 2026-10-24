import { Clock, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteRecipeButton, FavoriteButton } from "@/components/RecipeForms";
import { Badge, Notice, PageHeader } from "@/components/ui";
import { and, eq } from "drizzle-orm";
import { plannedMeals } from "@/db/schema";
import { formatEuros, usedIngredientsCost } from "@/lib/domain/basket";
import { ALLERGEN_LABELS, ALLERGY_DISCLAIMER, checkRecipe, describeReason } from "@/lib/domain/exclusions";
import { needsForMeal } from "@/lib/domain/planner";
import { MAX_SERVINGS, scaleIngredients } from "@/lib/domain/portions";
import type { Allergen } from "@/lib/domain/types";
import { formatQuantity } from "@/lib/domain/units";
import { hasRole } from "@/lib/server/access";
import { loadRecipeSteps, loadRecipes } from "@/lib/server/services/catalog";
import { listFavoriteIds, loadPlanningData } from "@/lib/server/services/plans";
import { requireHouseholdCtx } from "@/lib/server/session";

export default async function RecipePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ portions?: string; repas?: string }> }) {
  const ctx = await requireHouseholdCtx();
  const { id } = await params;
  const sp = await searchParams;
  const [pd, favorites] = await Promise.all([loadPlanningData(ctx), listFavoriteIds(ctx)]);
  const recipe = pd.recipesById.get(id) ?? (await loadRecipes(ctx.db, ctx.householdId, [id]))[0];
  if (!recipe) notFound();
  const steps = await loadRecipeSteps(ctx.db, recipe.id);

  const requested = Number(sp.portions);
  const servings = Number.isInteger(requested) && requested >= 1 && requested <= MAX_SERVINGS ? requested : pd.household.servings;
  const scaled = scaleIngredients(recipe.ingredients, recipe.servings, servings);
  const check = checkRecipe(recipe, pd.ingredients, pd.input.constraints.rules);
  const removed = new Set(check.removedOptional);

  // Substitutions du repas planifié, si l'on vient du planning.
  let substitutions: { fromIngredientId: string; toIngredientId: string; ratio: number }[] = [];
  if (sp.repas && /^[0-9a-f-]{36}$/.test(sp.repas)) {
    const meal = await ctx.db.query.plannedMeals.findFirst({ where: and(eq(plannedMeals.id, sp.repas), eq(plannedMeals.householdId, ctx.householdId)) });
    if (meal?.recipeId === recipe.id) substitutions = meal.substitutions;
  }
  const subByFrom = new Map(substitutions.map((s) => [s.fromIngredientId, s]));
  const cost = usedIngredientsCost(needsForMeal(recipe, { servings, substitutions }, pd.ingredients, removed), pd.input.prices);
  const allergens = [...new Set(recipe.ingredients.filter((l) => !removed.has(l.ingredientId)).flatMap((l) => pd.ingredients.get(l.ingredientId)?.allergens ?? []))] as Allergen[];

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={`${recipe.emoji} ${recipe.title}`}
        subtitle={recipe.description}
        actions={
          hasRole(ctx.role, "editor") ? (
            <>
              <FavoriteButton recipeId={recipe.id} favorite={favorites.has(recipe.id)} />
              {recipe.householdId ? <DeleteRecipeButton recipeId={recipe.id} /> : null}
            </>
          ) : null
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <Badge>
          <Clock className="h-3 w-3" aria-hidden="true" /> Préparation {recipe.prepMinutes} min · cuisson {recipe.cookMinutes} min
        </Badge>
        <Badge>{recipe.difficulty === "facile" ? "Facile" : recipe.difficulty === "moyen" ? "Intermédiaire" : "Élaboré"}</Badge>
        <Badge tone="herb">≈ {formatEuros(Math.round(cost.cents / servings))} / portion</Badge>
        {!check.allowed ? <Badge tone="danger">Incompatible avec vos préférences</Badge> : null}
      </div>

      {!check.allowed ? (
        <div className="mb-6">
          <Notice tone="danger" title="Cette recette ne sera pas proposée dans vos plannings">
            <ul className="list-disc pl-5">
              {check.reasons.map((r, i) => (
                <li key={i}>{describeReason(r, pd.ingredients)}</li>
              ))}
            </ul>
          </Notice>
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-[1fr_1.4fr]">
        <section className="card" aria-labelledby="ingredients">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="ingredients" className="text-lg font-bold">
              Ingrédients
            </h2>
            <form className="flex items-center gap-1" aria-label="Changer le nombre de portions">
              {sp.repas ? <input type="hidden" name="repas" value={sp.repas} /> : null}
              <Users className="h-4 w-4 text-muted" aria-hidden="true" />
              <label htmlFor="portions" className="sr-only">
                Portions
              </label>
              <select id="portions" name="portions" defaultValue={servings} className="rounded-full border border-line bg-white px-2 py-1 text-sm">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} portion{n > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
              <button className="btn-ghost btn-sm">OK</button>
            </form>
          </div>
          <ul className="space-y-2">
            {scaled.map((l) => {
              const ing = pd.ingredients.get(l.ingredientId);
              const sub = subByFrom.get(l.ingredientId);
              const isRemoved = removed.has(l.ingredientId);
              return (
                <li key={l.ingredientId} className={`flex justify-between gap-3 ${isRemoved ? "text-muted line-through" : ""}`}>
                  <span>
                    {ing?.name ?? l.ingredientId}
                    {l.optional ? <span className="text-sm text-muted"> (facultatif)</span> : null}
                    {l.note ? <span className="text-sm text-muted"> — {l.note}</span> : null}
                    {sub ? <span className="block text-sm text-herb no-underline">remplacé par {pd.ingredients.get(sub.toIngredientId)?.name}</span> : null}
                  </span>
                  <span className="shrink-0 tabular-nums font-semibold">{l.quantity === null ? "selon goût" : formatQuantity(l.quantity, l.unit, ing?.pieceName)}</span>
                  {isRemoved ? <span className="sr-only">retiré car incompatible avec vos préférences</span> : null}
                </li>
              );
            })}
          </ul>
          {removed.size > 0 ? <p className="mt-3 text-sm text-muted">Les ingrédients barrés sont retirés car incompatibles avec vos préférences.</p> : null}
        </section>

        <section className="card" aria-labelledby="etapes">
          <h2 id="etapes" className="mb-3 text-lg font-bold">
            Préparation
          </h2>
          <ol className="space-y-3">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand-strong" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="mt-6">
        <Notice tone="warning" title="Allergènes">
          {allergens.length > 0 ? <p>Peut contenir d'après notre base : {allergens.map((a) => ALLERGEN_LABELS[a].toLowerCase()).join(", ")}.</p> : null}
          <p>{ALLERGY_DISCLAIMER}</p>
        </Notice>
      </div>

      <p className="mt-6">
        <Link href="/recettes" className="font-semibold text-brand underline">
          ← Toutes les recettes
        </Link>
      </p>
    </div>
  );
}
