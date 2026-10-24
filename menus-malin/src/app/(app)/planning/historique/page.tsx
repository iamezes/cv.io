import Link from "next/link";
import { EmptyState, Estimate, Money, Notice, PageHeader, PremiumLink } from "@/components/ui";
import { addDays, formatDate } from "@/lib/domain/dates";
import { listPlans } from "@/lib/server/services/plans";
import { listShoppingHistory } from "@/lib/server/services/shopping";
import { requireHouseholdCtx } from "@/lib/server/session";

export const metadata = { title: "Historique des plannings" };

export default async function HistoryPage() {
  const ctx = await requireHouseholdCtx();
  const [{ plans, limited, historyLimit }, lists] = await Promise.all([listPlans(ctx), listShoppingHistory(ctx, 50)]);
  const listByPlan = new Map(lists.filter((l) => l.planId).map((l) => [l.planId!, l]));
  return (
    <div>
      <PageHeader title="Historique" subtitle="Vos plannings précédents et ce que vous avez réellement dépensé." />
      {limited ? (
        <div className="mb-4">
          <Notice>
            L'offre gratuite affiche vos {historyLimit} derniers plannings. <PremiumLink>Passez à Premium</PremiumLink> pour l'historique complet.
          </Notice>
        </div>
      ) : null}
      {plans.length === 0 ? (
        <EmptyState icon="📚" title="Pas encore d'historique" action={<Link href="/planning" className="btn-primary">Créer un planning</Link>} />
      ) : (
        <ul className="space-y-3">
          {plans.map((p) => {
            const list = listByPlan.get(p.id);
            return (
              <li key={p.id}>
                <Link href={`/planning/${p.id}`} className="card flex flex-wrap items-center justify-between gap-3 hover:border-brand/50">
                  <span>
                    <span className="block font-bold">
                      {formatDate(p.startDate)} → {formatDate(addDays(p.startDate, p.days - 1))}
                      {p.status === "active" ? <span className="badge ml-2 bg-brand-soft text-brand-strong">En cours</span> : null}
                    </span>
                    <span className="text-sm text-ink-soft">
                      {p.days} jours · {p.servings} portions · budget <Money cents={p.budgetCents} />
                    </span>
                  </span>
                  <span className="text-right text-sm">
                    <span className="block">
                      Estimé <Estimate cents={p.estimatedCostCents} className="font-semibold" />
                    </span>
                    {list?.actualSpentCents != null ? (
                      <span className="block text-herb">
                        Dépensé <Money cents={list.actualSpentCents} className="font-semibold" />
                      </span>
                    ) : (
                      <span className="block text-muted">Dépense réelle non saisie</span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
