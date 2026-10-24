import { CalendarDays, History, Lightbulb, PiggyBank } from "lucide-react";
import Link from "next/link";
import { MealCard, type MealView } from "@/components/MealCard";
import { ApplySubstitution, GeneratePlanForm } from "@/components/PlanningForms";
import { Badge, EmptyState, Estimate, Money, Notice, PRICE_DISCLAIMER, PageHeader, PremiumLink } from "@/components/ui";
import { getDb } from "@/db";
import { formatEuros } from "@/lib/domain/basket";
import { addDays, formatDayLong, formatDayShort, todayInParis } from "@/lib/domain/dates";
import { MEAL_SLOTS, type MealSlot } from "@/lib/domain/types";
import { hasRole } from "@/lib/server/access";
import { getEntitlements } from "@/lib/server/services/entitlements";
import { budgetAnalysisForPlan, getActivePlan, listFavoriteIds, loadPlanningData } from "@/lib/server/services/plans";
import { requireHouseholdCtx } from "@/lib/server/session";

export const metadata = { title: "Planning des repas" };

export default async function PlanningPage({ searchParams }: { searchParams: Promise<{ nouveau?: string }> }) {
  const ctx = await requireHouseholdCtx();
  const { nouveau } = await searchParams;
  const [active, pd, ent, favorites] = await Promise.all([getActivePlan(ctx), loadPlanningData(ctx), getEntitlements(getDb(), ctx.householdId), listFavoriteIds(ctx)]);
  const canEdit = hasRole(ctx.role, "editor");
  const remaining = ent.plansPerMonth === null ? null : Math.max(0, ent.plansPerMonth - ent.plansThisMonth);
  const h = pd.household;
  const defaults = {
    startDate: active ? addDays(active.plan.startDate, active.plan.days) : todayInParis(),
    days: h.planDays,
    slots: h.mealSlots,
    budgetEuros: h.weeklyBudgetCents / 100,
  };

  if (!active) {
    return (
      <div>
        <PageHeader title="Planning des repas" />
        <EmptyState icon="🗓️" title="Aucun planning pour l'instant">
          Menus Malin choisit des recettes adaptées à votre foyer, à votre budget et à vos placards. Vous pourrez ensuite tout ajuster.
        </EmptyState>
        {canEdit ? (
          <section className="card mt-6">
            <h2 className="mb-4 text-lg font-bold">Préparer un planning</h2>
            <GeneratePlanForm defaults={defaults} hasActivePlan={false} remaining={remaining} />
          </section>
        ) : null}
      </div>
    );
  }

  const { plan, meals } = active;
  const analysis = await budgetAnalysisForPlan(ctx, plan.id);
  const days = Array.from({ length: plan.days }, (_, i) => addDays(plan.startDate, i));
  const planSlots = plan.slots as MealSlot[];
  const slots: MealSlot[] = planSlots.length ? MEAL_SLOTS.filter((s) => planSlots.includes(s)) : ["diner"];
  const positions = days.flatMap((d) => ["dejeuner", "diner"].map((s) => ({ value: `${d}|${s}`, label: `${formatDayShort(d)} · ${s === "dejeuner" ? "déjeuner" : "dîner"}` })));
  const views: MealView[] = meals.map((m) => {
    const r = pd.recipesById.get(m.recipeId);
    return {
      id: m.id,
      date: m.date,
      slot: m.slot,
      recipeId: m.recipeId,
      title: r?.title ?? "Recette retirée",
      emoji: r?.emoji ?? "🍽️",
      servings: m.servings,
      locked: m.locked,
      cooked: Boolean(m.cookedAt),
      totalMinutes: (r?.prepMinutes ?? 0) + (r?.cookMinutes ?? 0),
      favorite: favorites.has(m.recipeId),
      substitutions: m.substitutions.map((s) => ({
        from: s.fromIngredientId,
        fromName: pd.ingredients.get(s.fromIngredientId)?.name ?? s.fromIngredientId,
        toName: pd.ingredients.get(s.toIngredientId)?.name ?? s.toIngredientId,
      })),
      removedOptional: m.removedOptional,
    };
  });
  const over = !analysis.withinBudget;

  return (
    <div>
      <PageHeader
        title="Planning des repas"
        subtitle={`Du ${formatDayLong(plan.startDate).toLowerCase()} au ${formatDayLong(addDays(plan.startDate, plan.days - 1)).toLowerCase()} · ${plan.servings} portions`}
        actions={
          <>
            <Link href="/courses" className="btn-primary">
              Voir la liste de courses
            </Link>
            <Link href="/planning/historique" className="btn-secondary">
              <History className="h-4 w-4" aria-hidden="true" /> Historique
            </Link>
          </>
        }
      />

      {nouveau ? (
        <div className="mb-4">
          <Notice tone="success" title="Votre planning est prêt !">
            Remplacez, déplacez ou verrouillez les repas comme vous le souhaitez : la liste de courses se met à jour automatiquement.
          </Notice>
        </div>
      ) : null}

      <section className={`card mb-6 ${over ? "border-honey/50" : "border-herb/40"}`} aria-labelledby="budget-titre">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="budget-titre" className="flex items-center gap-2 text-lg font-bold">
              <PiggyBank className="h-5 w-5 text-brand" aria-hidden="true" /> Budget du panier
            </h2>
            <p className="mt-1 text-ink-soft">
              <Estimate cents={analysis.estimatedCents} className="text-2xl font-extrabold text-ink" /> estimés pour un budget de <Money cents={analysis.budgetCents} className="font-semibold" />
            </p>
            {analysis.pantryValueUsedCents > 0 ? (
              <p className="text-sm text-herb">Votre placard couvre déjà environ {formatEuros(analysis.pantryValueUsedCents)} d'ingrédients.</p>
            ) : null}
          </div>
          {over ? <Badge tone="honey">Dépassement estimé : {formatEuros(analysis.overByCents)}</Badge> : <Badge tone="herb">Dans le budget ✓</Badge>}
        </div>
        <p className="mt-2 text-xs text-muted">{PRICE_DISCLAIMER}</p>

        {over ? (
          <div className="mt-4 space-y-4 border-t border-line pt-4">
            <div>
              <h3 className="font-bold">Pourquoi ?</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-ink-soft">
                {analysis.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
            {analysis.substitutions.length > 0 ? (
              <div>
                <h3 className="font-bold">Remplacements moins chers</h3>
                <ul className="mt-2 space-y-2">
                  {analysis.substitutions.map((s) => (
                    <li key={`${s.fromIngredientId}-${s.toIngredientId}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sand px-3 py-2">
                      <span>
                        {s.fromName} → <strong>{s.toName}</strong> <span className="text-herb">(≈ −{formatEuros(s.savingCents)})</span>
                        {s.note ? <span className="block text-sm text-muted">{s.note}</span> : null}
                      </span>
                      {canEdit ? <ApplySubstitution planId={plan.id} from={s.fromIngredientId} to={s.toIngredientId} label="Appliquer" /> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {analysis.cheaperRecipes.length > 0 ? (
              <div>
                <h3 className="font-bold">Recettes parmi les plus économiques pour vous</h3>
                <p className="text-sm text-ink-soft">Utilisez « Remplacer » sur un repas coûteux : elles apparaissent en tête des suggestions.</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {analysis.cheaperRecipes.map((r) => (
                    <li key={r.recipeId}>
                      <Link href={`/recettes/${r.recipeId}`} className="chip hover:bg-sand">
                        {r.title} · ≈ {formatEuros(r.costPerServingCents)}/portion
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {analysis.tips.length > 0 ? (
              <ul className="space-y-1 text-sm text-ink-soft">
                {analysis.tips.map((t) => (
                  <li key={t} className="flex gap-2">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-honey" aria-hidden="true" /> {t}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </section>

      {plan.warnings.length > 0 ? (
        <div className="mb-6 space-y-2">
          {plan.warnings.map((w) => (
            <Notice key={w} tone="warning">
              {w}
            </Notice>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {days.map((d) => (
          <section key={d} className="card" aria-labelledby={`jour-${d}`}>
            <h2 id={`jour-${d}`} className="mb-3 flex items-center gap-2 font-bold">
              <CalendarDays className="h-4 w-4 text-brand" aria-hidden="true" />
              {formatDayLong(d)}
              {d === todayInParis() ? <Badge tone="brand">Aujourd'hui</Badge> : null}
            </h2>
            <div className="space-y-3">
              {slots.map((s) => {
                const meal = views.find((m) => m.date === d && m.slot === s);
                return meal ? (
                  <MealCard key={meal.id} meal={meal} positions={positions} canEdit={canEdit} />
                ) : (
                  <p key={s} className="rounded-2xl border border-dashed border-line px-3 py-4 text-center text-sm text-muted">
                    {s === "dejeuner" ? "Déjeuner" : "Dîner"} libre
                  </p>
                );
              })}
              {views
                .filter((m) => m.date === d && !slots.includes(m.slot))
                .map((meal) => (
                  <MealCard key={meal.id} meal={meal} positions={positions} canEdit={canEdit} />
                ))}
            </div>
          </section>
        ))}
      </div>

      {canEdit ? (
        <section className="card mt-8" aria-labelledby="nouveau-planning">
          <h2 id="nouveau-planning" className="mb-1 text-lg font-bold">
            Nouveau planning
          </h2>
          <p className="mb-4 text-sm text-ink-soft">
            Le planning actuel sera archivé dans l'historique.
            {remaining !== null ? (
              <>
                {" "}
                Plannings illimités avec <PremiumLink>Premium</PremiumLink>.
              </>
            ) : null}
          </p>
          <GeneratePlanForm defaults={defaults} hasActivePlan remaining={remaining} />
        </section>
      ) : null}
    </div>
  );
}
