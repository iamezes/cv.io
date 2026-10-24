import Link from "next/link";
import { PantryAddForm, PantryRow, type PantryRowView } from "@/components/PantryForms";
import { EmptyState, Notice, PageHeader } from "@/components/ui";
import { daysBetween, todayInParis } from "@/lib/domain/dates";
import { filterRecipes } from "@/lib/domain/exclusions";
import { expiringSoon, recipesUsingExpiring } from "@/lib/domain/shopping";
import type { Unit } from "@/lib/domain/types";
import { formatQuantity } from "@/lib/domain/units";
import { hasRole } from "@/lib/server/access";
import { LOCATIONS, LOCATION_LABELS, listPantry } from "@/lib/server/services/pantry";
import { loadPlanningData } from "@/lib/server/services/plans";
import { requireHouseholdCtx } from "@/lib/server/session";
import { pickerIngredients } from "@/lib/server/view";

export const metadata = { title: "Placard et réfrigérateur" };

export default async function PantryPage() {
  const ctx = await requireHouseholdCtx();
  const pd = await loadPlanningData(ctx);
  const canEdit = hasRole(ctx.role, "editor");
  const today = todayInParis();
  const picker = pickerIngredients(pd.ingredients);
  const pickerById = new Map(picker.map((p) => [p.id, p]));
  const stocks = pd.input.pantry;

  const rows: PantryRowView[] = (await listPantry(ctx)).map((r) => {
        const ing = pd.ingredients.get(r.ingredientId);
        return {
          id: r.id,
          ingredientId: r.ingredientId,
          name: ing?.name ?? r.ingredientId,
          quantity: r.quantity,
          unit: r.unit,
          quantityLabel: formatQuantity(r.quantity, r.unit as Unit, ing?.pieceName),
          expiresOn: r.expiresOn,
          location: r.location,
          daysLeft: r.expiresOn ? daysBetween(today, r.expiresOn) : null,
        };
      });

  const soon = expiringSoon(stocks, today, 3);
  const allowed = filterRecipes(pd.recipes, pd.ingredients, pd.input.constraints).allowed.map((a) => a.recipe);
  const ideas = recipesUsingExpiring(allowed, [...new Set(soon.map((s) => s.ingredientId))]);

  return (
    <div>
      <PageHeader title="Placard et réfrigérateur" subtitle="Ce que vous avez déjà est déduit automatiquement de vos courses." />

      {canEdit ? (
        <section className="card mb-6" aria-labelledby="ajout">
          <h2 id="ajout" className="mb-4 text-lg font-bold">
            Ajouter un aliment
          </h2>
          <PantryAddForm ingredients={picker} />
        </section>
      ) : (
        <div className="mb-6">
          <Notice>Votre rôle permet de consulter le placard. Demandez au responsable du foyer pour le modifier.</Notice>
        </div>
      )}

      {soon.length > 0 ? (
        <section className="card mb-6 border-honey/40 bg-honey-soft/50" aria-labelledby="urgent">
          <h2 id="urgent" className="text-lg font-bold">
            À consommer rapidement
          </h2>
          <p className="mt-1 text-ink-soft">
            {soon.map((s) => pd.ingredients.get(s.ingredientId)?.name).filter(Boolean).join(", ")}. Ils sont utilisés en priorité lors de la génération du planning.
          </p>
          {ideas.length > 0 ? (
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {ideas.map(({ recipe, matches }) => (
                <li key={recipe.id}>
                  <Link href={`/recettes/${recipe.id}`} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 hover:bg-sand">
                    <span className="text-2xl" aria-hidden="true">
                      {pd.recipesById.get(recipe.id)?.emoji}
                    </span>
                    <span>
                      <span className="block font-semibold">{recipe.title}</span>
                      <span className="text-sm text-ink-soft">Utilise : {matches.map((m) => pd.ingredients.get(m)?.name).join(", ")}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState icon="🧺" title="Votre placard est vide">
          Ajoutez ce que vous avez déjà (pâtes, riz, œufs, légumes…) : vous n'achèterez que ce qui manque.
        </EmptyState>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {LOCATIONS.map((loc) => {
            const list = rows.filter((r) => r.location === loc).sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999) || a.name.localeCompare(b.name, "fr"));
            return (
              <section key={loc} className="card" aria-labelledby={`loc-${loc}`}>
                <h2 id={`loc-${loc}`} className="text-lg font-bold">
                  {LOCATION_LABELS[loc]} <span className="text-sm font-semibold text-muted">({list.length})</span>
                </h2>
                {list.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">Rien ici pour l'instant.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {list.map((r) => (
                      <PantryRow key={r.id} row={r} ingredient={pickerById.get(r.ingredientId)} canEdit={canEdit} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
