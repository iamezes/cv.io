import { CalendarDays, ChefHat, Refrigerator, ShoppingBasket, Wallet } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState, Estimate, Money, Notice } from "@/components/ui";
import { formatEuros } from "@/lib/domain/basket";
import { addDays, daysBetween, formatDayLong, todayInParis } from "@/lib/domain/dates";
import { expiringSoon } from "@/lib/domain/shopping";
import { hasRole } from "@/lib/server/access";
import { getActivePlan, loadPlanningData } from "@/lib/server/services/plans";
import { getCurrentList, spentThisWeek } from "@/lib/server/services/shopping";
import { requireHouseholdCtx } from "@/lib/server/session";

export const metadata = { title: "Tableau de bord" };

export default async function Dashboard() {
  const ctx = await requireHouseholdCtx();
  const [pd, active, current, spent] = await Promise.all([loadPlanningData(ctx), getActivePlan(ctx), getCurrentList(ctx), spentThisWeek(ctx)]);
  const h = pd.household;
  if (!h.onboardedAt && hasRole(ctx.role, "owner") && !active) redirect("/bienvenue?etape=1");

  const today = todayInParis();
  const canEdit = hasRole(ctx.role, "editor");
  const openList = current && current.list.status === "open" ? current : null;
  const toBuy = openList ? openList.items.filter((i) => !i.checked) : [];
  const toBuyCents = toBuy.reduce((s, i) => s + (i.estimatedCostCents ?? 0), 0);
  const remaining = h.weeklyBudgetCents - spent - toBuyCents;
  const upcoming = (active?.meals ?? []).filter((m) => m.date >= today && !m.cookedAt).slice(0, 4);
  const soon = expiringSoon(pd.input.pantry, today, 3);
  const firstName = ctx.user.name.split(" ")[0];

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm font-semibold text-muted">{formatDayLong(today)}</p>
        <h1 className="text-2xl font-bold sm:text-3xl">Bonjour {firstName} !</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <section className={`card ${remaining < 0 ? "border-honey/50" : ""}`} aria-labelledby="stat-budget">
          <h2 id="stat-budget" className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted">
            <Wallet className="h-4 w-4 text-brand" aria-hidden="true" /> Budget restant
          </h2>
          <p className={`mt-2 text-4xl font-extrabold tabular-nums ${remaining < 0 ? "text-honey" : "text-herb"}`}>
            {remaining < 0 ? "−" : ""}
            {formatEuros(Math.abs(remaining))}
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            sur <Money cents={h.weeklyBudgetCents} /> cette semaine
          </p>
          <dl className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-soft">Dépensé (saisi)</dt>
              <dd className="font-semibold">
                <Money cents={spent} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-soft">Reste à acheter</dt>
              <dd className="font-semibold">
                <Estimate cents={toBuyCents} />
              </dd>
            </div>
          </dl>
        </section>

        <section className="card" aria-labelledby="stat-repas">
          <h2 id="stat-repas" className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted">
            <CalendarDays className="h-4 w-4 text-brand" aria-hidden="true" /> Repas prévus
          </h2>
          {active ? (
            <>
              <p className="mt-2 text-4xl font-extrabold tabular-nums">{active.meals.filter((m) => !m.cookedAt && m.date >= today).length}</p>
              <p className="mt-1 text-sm text-ink-soft">
                à venir jusqu'au {formatDayLong(addDays(active.plan.startDate, active.plan.days - 1)).toLowerCase()}
              </p>
              <Link href="/planning" className="btn-secondary btn-sm mt-3">
                Voir le planning
              </Link>
            </>
          ) : (
            <>
              <p className="mt-2 text-ink-soft">Aucun planning en cours.</p>
              {canEdit ? (
                <Link href="/planning" className="btn-primary btn-sm mt-3">
                  Créer mon planning
                </Link>
              ) : null}
            </>
          )}
        </section>

        <section className="card" aria-labelledby="stat-courses">
          <h2 id="stat-courses" className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted">
            <ShoppingBasket className="h-4 w-4 text-brand" aria-hidden="true" /> Courses à faire
          </h2>
          {openList ? (
            <>
              <p className="mt-2 text-4xl font-extrabold tabular-nums">{toBuy.length}</p>
              <p className="mt-1 text-sm text-ink-soft">
                article{toBuy.length > 1 ? "s" : ""} à acheter · <Estimate cents={toBuyCents} />
              </p>
              <Link href="/courses" className="btn-primary btn-sm mt-3">
                Ouvrir la liste
              </Link>
            </>
          ) : (
            <p className="mt-2 text-ink-soft">{current ? "Courses terminées ✓" : "Pas de liste en cours."}</p>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section className="card" aria-labelledby="prochains">
          <h2 id="prochains" className="mb-3 flex items-center gap-2 text-lg font-bold">
            <ChefHat className="h-5 w-5 text-brand" aria-hidden="true" /> Prochains repas
          </h2>
          {upcoming.length === 0 ? (
            <EmptyState icon="🍽️" title="Rien de prévu">
              {canEdit ? (
                <Link href="/planning" className="font-semibold text-brand underline">
                  Générer un planning en 1 clic
                </Link>
              ) : (
                "Le planning n'a pas encore été préparé."
              )}
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.map((m) => {
                const r = pd.recipesById.get(m.recipeId);
                const d = daysBetween(today, m.date);
                const when = d === 0 ? "Aujourd'hui" : d === 1 ? "Demain" : formatDayLong(m.date);
                return (
                  <li key={m.id}>
                    <Link href={`/recettes/${m.recipeId}?portions=${m.servings}&repas=${m.id}`} className="flex items-center gap-3 py-3 hover:text-brand">
                      <span className="text-2xl" aria-hidden="true">
                        {r?.emoji}
                      </span>
                      <span className="flex-1">
                        <span className="block text-sm text-muted">
                          {when} · {m.slot === "dejeuner" ? "déjeuner" : "dîner"}
                        </span>
                        <span className="font-semibold">{r?.title}</span>
                      </span>
                      <span className="text-sm text-muted">{(r?.prepMinutes ?? 0) + (r?.cookMinutes ?? 0)} min</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card" aria-labelledby="placard-resume">
          <h2 id="placard-resume" className="mb-3 flex items-center gap-2 text-lg font-bold">
            <Refrigerator className="h-5 w-5 text-brand" aria-hidden="true" /> Placard
          </h2>
          {pd.input.pantry.length === 0 ? (
            <Notice>
              Votre placard est vide. <Link href="/placard">Ajoutez ce que vous avez déjà</Link> pour acheter moins.
            </Notice>
          ) : soon.length > 0 ? (
            <>
              <p className="mb-2 text-sm text-ink-soft">À consommer rapidement :</p>
              <ul className="space-y-1.5">
                {soon.slice(0, 5).map((s, i) => (
                  <li key={i} className="flex justify-between text-sm">
                    <span className="font-semibold">{pd.ingredients.get(s.ingredientId)?.name}</span>
                    <span className={s.daysLeft <= 0 ? "text-danger" : "text-honey"}>
                      {s.daysLeft < 0 ? "dépassée" : s.daysLeft === 0 ? "aujourd'hui" : s.daysLeft === 1 ? "demain" : `${s.daysLeft} jours`}
                    </span>
                  </li>
                ))}
              </ul>
              <Link href="/placard" className="mt-3 inline-block text-sm font-semibold text-brand underline">
                Idées de recettes anti-gaspi
              </Link>
            </>
          ) : (
            <p className="text-sm text-ink-soft">
              {pd.input.pantry.length} produit(s) en stock, aucune date limite proche.{" "}
              <Link href="/placard" className="font-semibold text-brand underline">
                Gérer le placard
              </Link>
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
