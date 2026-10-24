import Link from "next/link";
import { notFound } from "next/navigation";
import { Estimate, PageHeader } from "@/components/ui";
import { addDays, formatDate, formatDayLong } from "@/lib/domain/dates";
import { AppError } from "@/lib/server/errors";
import { getPlan, loadPlanningData } from "@/lib/server/services/plans";
import { requireHouseholdCtx } from "@/lib/server/session";

export const metadata = { title: "Planning archivé" };

export default async function PlanDetail({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireHouseholdCtx();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  let data;
  try {
    data = await getPlan(ctx, id);
  } catch (e) {
    if (e instanceof AppError && e.code === "not_found") notFound();
    throw e;
  }
  const pd = await loadPlanningData(ctx);
  const { plan, meals } = data;
  return (
    <div>
      <PageHeader
        title={`Planning du ${formatDate(plan.startDate)}`}
        subtitle={
          <>
            {plan.days} jours jusqu'au {formatDate(addDays(plan.startDate, plan.days - 1))} · <Estimate cents={plan.estimatedCostCents} />
          </>
        }
        actions={
          <Link href="/planning/historique" className="btn-secondary">
            ← Historique
          </Link>
        }
      />
      <ul className="card divide-y divide-line">
        {meals.map((m) => {
          const r = pd.recipesById.get(m.recipeId);
          return (
            <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="w-48 text-sm text-muted">
                {formatDayLong(m.date)} · {m.slot === "dejeuner" ? "déjeuner" : "dîner"}
              </span>
              <span aria-hidden="true">{r?.emoji}</span>
              <Link href={`/recettes/${m.recipeId}?portions=${m.servings}`} className="font-semibold hover:text-brand hover:underline">
                {r?.title ?? "Recette retirée"}
              </Link>
              {m.cookedAt ? <span className="badge bg-herb-soft text-herb">Cuisiné</span> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
