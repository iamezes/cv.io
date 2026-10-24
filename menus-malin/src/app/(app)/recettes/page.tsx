import { Clock, Heart, Plus } from "lucide-react";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/ui";
import { formatEuros, usedIngredientsCost } from "@/lib/domain/basket";
import { filterRecipes } from "@/lib/domain/exclusions";
import { needsForMeal } from "@/lib/domain/planner";
import { getDb } from "@/db";
import { hasRole } from "@/lib/server/access";
import { getEntitlements } from "@/lib/server/services/entitlements";
import { listFavoriteIds, loadPlanningData } from "@/lib/server/services/plans";
import { requireHouseholdCtx } from "@/lib/server/session";

export const metadata = { title: "Recettes" };

const CATEGORIES: Record<string, string> = {
  legumineuses: "Légumineuses",
  oeufs: "Œufs",
  volaille: "Volaille",
  boeuf: "Bœuf",
  porc: "Porc",
  poisson: "Poisson",
  fruits_de_mer: "Fruits de mer",
  fromage: "Végétarien gourmand",
  legumes: "Légumes",
  cereales: "Pâtes et céréales",
  maison: "Mes recettes",
};

export default async function RecipesPage({ searchParams }: { searchParams: Promise<{ q?: string; categorie?: string; favoris?: string; toutes?: string }> }) {
  const ctx = await requireHouseholdCtx();
  const sp = await searchParams;
  const [pd, favorites, ent] = await Promise.all([loadPlanningData(ctx), listFavoriteIds(ctx), getEntitlements(getDb(), ctx.householdId)]);
  const allowedIds = new Set(filterRecipes(pd.recipes, pd.ingredients, pd.input.constraints).allowed.map((a) => a.recipe.id));
  const q = (sp.q ?? "").trim().toLowerCase();
  const showAll = sp.toutes === "1";

  const recipes = pd.recipes
    .filter((r) => showAll || allowedIds.has(r.id))
    .filter((r) => !sp.categorie || r.mainCategory === sp.categorie)
    .filter((r) => sp.favoris !== "1" || favorites.has(r.id))
    .filter((r) => !q || r.title.toLowerCase().includes(q) || r.ingredients.some((l) => pd.ingredients.get(l.ingredientId)?.name.toLowerCase().includes(q)))
    .map((r) => {
      const cost = usedIngredientsCost(needsForMeal(r, { servings: r.servings }, pd.ingredients), pd.input.prices);
      return { r, perServing: Math.round(cost.cents / r.servings), allowed: allowedIds.has(r.id) };
    });

  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { q: sp.q, categorie: sp.categorie, favoris: sp.favoris, toutes: sp.toutes, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/recettes?${s}` : "/recettes";
  };

  return (
    <div>
      <PageHeader
        title="Recettes"
        subtitle={`${allowedIds.size} recettes compatibles avec les préférences de votre foyer.`}
        actions={
          hasRole(ctx.role, "editor") ? (
            ent.customRecipes ? (
              <Link href="/recettes/nouvelle" className="btn-primary">
                <Plus className="h-4 w-4" aria-hidden="true" /> Ma recette
              </Link>
            ) : (
              <Link href="/abonnement" className="btn-secondary">
                Mes recettes · Premium
              </Link>
            )
          ) : null
        }
      />

      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <label htmlFor="q" className="sr-only">
          Rechercher une recette ou un ingrédient
        </label>
        <input id="q" name="q" defaultValue={sp.q} placeholder="Rechercher (ex. lentilles, poulet…)" className="field max-w-sm" />
        {sp.categorie ? <input type="hidden" name="categorie" value={sp.categorie} /> : null}
        {sp.favoris ? <input type="hidden" name="favoris" value={sp.favoris} /> : null}
        <button className="btn-secondary">Rechercher</button>
      </form>

      <nav aria-label="Filtres" className="mb-6 flex flex-wrap gap-2">
        <Link href={qs({ categorie: undefined })} className={`chip ${!sp.categorie ? "border-brand bg-brand-soft text-brand-strong" : ""}`} aria-current={!sp.categorie ? "true" : undefined}>
          Toutes catégories
        </Link>
        {Object.entries(CATEGORIES).map(([k, l]) => (
          <Link key={k} href={qs({ categorie: k })} className={`chip ${sp.categorie === k ? "border-brand bg-brand-soft text-brand-strong" : ""}`} aria-current={sp.categorie === k ? "true" : undefined}>
            {l}
          </Link>
        ))}
        <Link href={qs({ favoris: sp.favoris === "1" ? undefined : "1" })} className={`chip ${sp.favoris === "1" ? "border-honey bg-honey-soft text-honey" : ""}`} aria-pressed={sp.favoris === "1"}>
          <Heart className="h-3.5 w-3.5" aria-hidden="true" /> Favoris
        </Link>
        <Link href={qs({ toutes: showAll ? undefined : "1" })} className="chip" aria-pressed={showAll}>
          {showAll ? "Masquer les incompatibles" : "Voir aussi les incompatibles"}
        </Link>
      </nav>

      {recipes.length === 0 ? (
        <EmptyState icon="🔎" title="Aucune recette trouvée">
          Modifiez votre recherche ou vos filtres.
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map(({ r, perServing, allowed }) => (
            <li key={r.id}>
              <Link href={`/recettes/${r.id}`} className={`card flex h-full gap-3 hover:border-brand/50 ${allowed ? "" : "opacity-70"}`}>
                <span className="text-4xl" aria-hidden="true">
                  {r.emoji}
                </span>
                <span className="min-w-0">
                  <span className="block font-bold leading-snug">{r.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {r.prepMinutes + r.cookMinutes} min
                    </span>
                    <span>≈ {formatEuros(perServing)}/portion</span>
                    {favorites.has(r.id) ? <span className="badge bg-honey-soft text-honey">Favori</span> : null}
                    {!allowed ? <span className="badge bg-danger-soft text-danger">Incompatible</span> : null}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-xs text-muted">Coût par portion estimé sur les quantités utilisées, à partir de prix indicatifs.</p>
    </div>
  );
}
