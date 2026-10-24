import Link from "next/link";
import { BasicsForm, FinishOnboarding } from "@/components/OnboardingFinish";
import { HouseholdForm, PreferencesForm } from "@/components/HouseholdForms";
import { getDb } from "@/db";
import { loadIngredients } from "@/lib/server/services/catalog";
import { getHousehold, getPreferences } from "@/lib/server/services/households";
import { listPantry } from "@/lib/server/services/pantry";
import { getHouseholdCtx, requireUser } from "@/lib/server/session";
import { pickerIngredients } from "@/lib/server/view";

export const metadata = { title: "Bienvenue" };

const BASICS = ["sel", "poivre", "huile-olive", "huile-tournesol", "vinaigre", "farine", "sucre", "riz", "pates", "spaghetti", "moutarde", "tomates-concassees", "lentilles-vertes", "cumin", "curry", "herbes-provence", "bouillon", "oeuf", "oignon", "ail", "beurre", "lait"];

const STEPS = ["Votre foyer", "Vos préférences", "Vos placards"];

export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ etape?: string }> }) {
  const user = await requireUser();
  const ctx = await getHouseholdCtx();
  const requested = Number((await searchParams).etape ?? 1);
  const step = !ctx ? 1 : Math.min(3, Math.max(1, requested));
  const household = ctx ? await getHousehold(ctx) : null;
  const canEdit = !ctx || ctx.role !== "shopper";

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold sm:text-3xl">Bienvenue {user.name} 👋</h1>
      <p className="mt-1 text-ink-soft">Trois petites étapes et votre premier planning est prêt.</p>

      <ol className="my-6 grid grid-cols-3 gap-2" aria-label="Étapes">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={step === i + 1 ? "step" : undefined} className={`rounded-full px-3 py-2 text-center text-xs font-bold sm:text-sm ${step === i + 1 ? "bg-brand text-white" : step > i + 1 ? "bg-herb-soft text-herb" : "bg-sand text-muted"}`}>
            <span className="sr-only">Étape {i + 1} : </span>
            {s}
          </li>
        ))}
      </ol>

      <section className="card">
        {step === 1 ? (
          <>
            <h2 className="mb-4 text-xl font-bold">Votre foyer et votre budget</h2>
            <HouseholdForm values={household ?? undefined} next="/bienvenue?etape=2" submitLabel="Continuer" disabled={!canEdit} />
          </>
        ) : null}
        {step === 2 && ctx ? (
          <>
            <h2 className="mb-1 text-xl font-bold">Ce que vous mangez (ou pas)</h2>
            <p className="mb-5 text-ink-soft">Ces règles sont appliquées avant chaque proposition de recette.</p>
            <PreferencesForm values={await getPreferences(ctx)} ingredients={pickerIngredients(await loadIngredients(getDb()))} next="/bienvenue?etape=3" submitLabel="Continuer" disabled={!canEdit} />
            <p className="mt-4 text-sm">
              <Link href="/bienvenue?etape=1" className="text-brand underline">
                ← Revenir au foyer
              </Link>
            </p>
          </>
        ) : null}
        {step === 3 && ctx ? <PantryStep ctx={ctx} /> : null}
      </section>
    </div>
  );
}

async function PantryStep({ ctx }: { ctx: NonNullable<Awaited<ReturnType<typeof getHouseholdCtx>>> }) {
  const [ingredients, pantry] = await Promise.all([loadIngredients(getDb()), listPantry(ctx)]);
  const owned = new Set(pantry.map((p) => p.ingredientId));
  const basics = BASICS.filter((id) => ingredients.has(id) && !owned.has(id)).map((id) => ({ id, name: ingredients.get(id)!.name }));
  return (
    <>
      <h2 className="mb-1 text-xl font-bold">Ce que vous avez déjà</h2>
      <p className="mb-5 text-ink-soft">
        Tout ce qui est dans vos placards sera déduit de la liste de courses. Vous pourrez préciser les quantités et les dates limites ensuite.
      </p>
      {pantry.length > 0 ? <p className="mb-4 text-sm font-semibold text-herb">✓ {pantry.length} produit(s) déjà dans votre placard.</p> : null}
      <BasicsForm basics={basics} />
      <p className="mt-4 text-sm text-ink-soft">
        Des produits frais à écouler ?{" "}
        <Link href="/placard" className="font-semibold text-brand underline">
          Ajoutez-les avec leur date limite
        </Link>
        , ils seront utilisés en priorité.
      </p>
      <hr className="my-6 border-line" />
      <FinishOnboarding />
      <p className="mt-4 text-sm">
        <Link href="/bienvenue?etape=2" className="text-brand underline">
          ← Revenir aux préférences
        </Link>
      </p>
    </>
  );
}
