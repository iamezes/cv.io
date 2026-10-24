import { PriceRow } from "@/components/PriceRow";
import { Notice, PageHeader, PRICE_DISCLAIMER } from "@/components/ui";
import { formatEuros } from "@/lib/domain/basket";
import { compatibleUnits, formatBaseQuantity } from "@/lib/domain/units";
import { loadIngredients, loadPrices } from "@/lib/server/services/catalog";
import { getCurrentList } from "@/lib/server/services/shopping";
import { requireHouseholdCtx } from "@/lib/server/session";

export const metadata = { title: "Mes prix" };

export default async function PricesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const ctx = await requireHouseholdCtx();
  const { q } = await searchParams;
  const [ingredients, prices, current] = await Promise.all([loadIngredients(ctx.db), loadPrices(ctx.db, ctx.householdId), getCurrentList(ctx)]);
  const inList = new Set((current?.items ?? []).map((i) => i.ingredientId).filter(Boolean) as string[]);
  const term = (q ?? "").trim().toLowerCase();
  const rows = [...ingredients.values()]
    .filter((i) => !term || i.name.toLowerCase().includes(term))
    .sort((a, b) => Number(inList.has(b.id)) - Number(inList.has(a.id)) || a.name.localeCompare(b.name, "fr"));

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Mes prix" subtitle="Saisissez les prix de votre magasin : vos estimations de budget deviennent plus justes." />
      <div className="mb-4">
        <Notice title="Des prix estimés, jamais « en temps réel »">{PRICE_DISCLAIMER} Vos prix ne s'appliquent qu'à votre foyer.</Notice>
      </div>
      <form className="mb-4 flex gap-2" role="search">
        <label htmlFor="q" className="sr-only">
          Rechercher un aliment
        </label>
        <input id="q" name="q" defaultValue={q} placeholder="Rechercher un aliment" className="field max-w-sm" />
        <button className="btn-secondary">Rechercher</button>
      </form>
      <ul className="card divide-y divide-line">
        {rows.map((i) => {
          const p = prices.get(i.id);
          const ref = i.packSize ?? (i.baseUnit === "pc" ? 1 : 1000);
          const label = p ? `${formatEuros(Math.round((p.priceCents / p.perQuantity) * ref))} / ${formatBaseQuantity(ref, i) || "pièce"}` : "—";
          const defaultUnit = i.baseUnit === "g" && !i.packSize ? "kg" : i.baseUnit;
          const defaultQuantity = i.baseUnit === "g" && !i.packSize ? 1 : ref;
          return (
            <PriceRow
              key={i.id}
              ingredientId={i.id}
              name={i.name}
              priceLabel={label}
              source={p?.source ?? null}
              units={compatibleUnits(i)}
              defaultQuantity={defaultQuantity}
              defaultUnit={defaultUnit}
              inList={inList.has(i.id)}
            />
          );
        })}
      </ul>
    </div>
  );
}
