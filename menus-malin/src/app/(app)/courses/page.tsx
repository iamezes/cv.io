import { and, count, eq } from "drizzle-orm";
import Link from "next/link";
import { CompleteShoppingForm, NewListButton, RestoreDismissed, SpentForm } from "@/components/ShoppingForms";
import { ShoppingList, type ItemView } from "@/components/ShoppingList";
import { EmptyState, Estimate, Money, Notice, PRICE_DISCLAIMER, PageHeader } from "@/components/ui";
import { shoppingListItems } from "@/db/schema";
import { formatEuros } from "@/lib/domain/basket";
import { AISLE_LABELS } from "@/lib/domain/shopping";
import type { Aisle, Unit } from "@/lib/domain/types";
import { compatibleUnits, formatBaseQuantity, formatQuantity, unitOptions } from "@/lib/domain/units";
import { hasRole } from "@/lib/server/access";
import { loadIngredients, loadPrices } from "@/lib/server/services/catalog";
import { getHousehold } from "@/lib/server/services/households";
import { getCurrentList, spentThisWeek } from "@/lib/server/services/shopping";
import { requireHouseholdCtx } from "@/lib/server/session";

export const metadata = { title: "Liste de courses" };

export default async function ShoppingPage() {
  const ctx = await requireHouseholdCtx();
  const [current, ingredients, prices, household, spent] = await Promise.all([getCurrentList(ctx), loadIngredients(ctx.db), loadPrices(ctx.db, ctx.householdId), getHousehold(ctx), spentThisWeek(ctx)]);
  const canEdit = hasRole(ctx.role, "editor");

  if (!current) {
    return (
      <div>
        <PageHeader title="Liste de courses" />
        <EmptyState icon="🛒" title="Pas encore de liste" action={<Link href="/planning" className="btn-primary">Créer un planning</Link>}>
          Générez un planning : la liste est calculée automatiquement, placard déduit. Vous pouvez aussi créer une liste libre.
        </EmptyState>
        <div className="mt-4 flex justify-center">
          <NewListButton />
        </div>
      </div>
    );
  }

  const { list, items } = current;
  const [{ value: dismissedCount }] = await ctx.db
    .select({ value: count() })
    .from(shoppingListItems)
    .where(and(eq(shoppingListItems.listId, list.id), eq(shoppingListItems.dismissed, true)));
  const allUnits = unitOptions().map((u) => u.value);

  const views: ItemView[] = items.map((i) => {
    const ing = i.ingredientId ? ingredients.get(i.ingredientId) : undefined;
    const unit = i.unit as Unit;
    let quantityLabel = "";
    if (i.kind === "a_verifier" && i.quantity === 0) quantityLabel = "";
    else if (ing && unit === ing.baseUnit) quantityLabel = formatBaseQuantity(i.quantity, ing);
    else quantityLabel = formatQuantity(i.quantity, unit, ing?.pieceName);
    const details: string[] = [];
    if (i.packs && i.packs > 1 && ing?.packSize && !i.userModified) details.push(`${i.packs} × ${formatBaseQuantity(ing.packSize, ing)}`);
    if (!i.isManual && i.kind === "achat" && i.fromPantryQuantity > 0 && ing) {
      details.push(`besoin ${formatBaseQuantity(i.neededQuantity, ing)}, dont ${formatBaseQuantity(i.fromPantryQuantity, ing)} au placard`);
    }
    if (i.note) details.push(i.note);
    if (i.userModified && !i.isManual) details.push("quantité modifiée");
    return {
      id: i.id,
      label: i.label,
      aisle: i.aisle,
      aisleLabel: AISLE_LABELS[i.aisle as Aisle] ?? "Autres",
      quantity: i.quantity,
      unit: i.unit,
      units: ing ? compatibleUnits(ing) : allUnits,
      quantityLabel,
      detail: details.join(" · ") || null,
      costCents: i.estimatedCostCents,
      checked: i.checked,
      kind: i.kind,
      isManual: i.isManual,
      userModified: i.userModified,
      priceSource: i.ingredientId ? (prices.get(i.ingredientId)?.source ?? null) : null,
    };
  });

  const done = list.status === "done";
  const budget = household.weeklyBudgetCents;
  const remaining = budget - spent - (done ? 0 : list.estimatedCostCents);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div>
        <PageHeader
          title="Liste de courses"
          subtitle={
            <>
              {list.title} · partagée avec tout le foyer
              {done ? " · terminée" : ""}
            </>
          }
        />
        {done ? (
          <div className="mb-4">
            <Notice tone="success" title="Courses terminées">
              Les articles cochés ont été ajoutés au placard. Les prochains changements de planning créeront une nouvelle liste.
            </Notice>
          </div>
        ) : null}
        {views.length === 0 ? (
          <EmptyState icon="🎉" title="Rien à acheter !">
            Votre placard couvre tout le planning. Ajoutez un article ci-dessous si besoin.
          </EmptyState>
        ) : null}
        <ShoppingList listId={list.id} items={views} canEdit={canEdit} readOnly={done} />
        {dismissedCount > 0 && canEdit && !done ? (
          <div className="mt-3">
            <RestoreDismissed listId={list.id} />
          </div>
        ) : null}
      </div>

      <aside className="space-y-4 lg:pt-16" aria-label="Budget des courses">
        <section className="card">
          <h2 className="text-lg font-bold">Coût estimé</h2>
          <p className="mt-1">
            <Estimate cents={list.estimatedCostCents} className="text-3xl font-extrabold" />
          </p>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-soft">Budget de la semaine</dt>
              <dd>
                <Money cents={budget} className="font-semibold" />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-soft">Déjà dépensé cette semaine</dt>
              <dd>
                <Money cents={spent} className="font-semibold" />
              </dd>
            </div>
            {!done ? (
              <div className="flex justify-between">
                <dt className="text-ink-soft">Cette liste (estimation)</dt>
                <dd>
                  <Estimate cents={list.estimatedCostCents} className="font-semibold" />
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-line pt-1.5">
              <dt className="font-semibold">{remaining >= 0 ? "Reste du budget" : "Dépassement"}</dt>
              <dd className={`font-bold ${remaining >= 0 ? "text-herb" : "text-honey"}`}>{formatEuros(Math.abs(remaining))}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted">
            {PRICE_DISCLAIMER}{" "}
            <Link href="/prix" className="font-semibold text-brand underline">
              Modifier mes prix
            </Link>
          </p>
        </section>
        <section className="card">
          {done ? (
            <>
              <h2 className="mb-2 text-lg font-bold">Dépense réelle</h2>
              <SpentForm listId={list.id} actualCents={list.actualSpentCents} />
              <div className="mt-4">
                <NewListButton />
              </div>
            </>
          ) : (
            <>
              <h2 className="mb-2 text-lg font-bold">Après les courses</h2>
              <CompleteShoppingForm listId={list.id} estimatedCents={list.estimatedCostCents} />
            </>
          )}
        </section>
      </aside>
    </div>
  );
}
