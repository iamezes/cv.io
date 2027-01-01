import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHeader } from "@/components/ui";
import { OrderStatus } from "@/features/offers/status";
import { OrderWatcher } from "@/features/offers/order-watcher";
import { formatDate, formatPrice } from "@/lib/utils";
import { getSettings } from "@/services/content";
import { getOrders } from "@/services/member";

export const metadata: Metadata = { title: "Achats" };

export default async function Purchases({ searchParams }: PageProps<"/espace/achats">) {
  const [{ commande }, orders, settings] = await Promise.all([searchParams, getOrders(), getSettings()]);
  const current = orders.find((o) => o.id === commande);
  return (
    <>
      <PageHeader title="Achats">Tes commandes, tes paiements et tes justificatifs.</PageHeader>
      {current && <div className="mb-6 space-y-4"><OrderWatcher status={current.status} contact={settings.contact_email} />{current.status === "paid" && <Link href="/espace/formations" className="btn btn-primary">Ouvrir mes formations</Link>}</div>}
      {orders.length ? (
        <ul className="space-y-4">{orders.map((o) => {
          const refunded = o.payments.reduce((n, p) => n + p.refunded_cents, 0);
          const receipt = o.payments.find((p) => p.receipt_url)?.receipt_url;
          return (
            <li key={o.id} className="card flex flex-wrap items-center justify-between gap-5 p-6">
              <div><div className="flex flex-wrap items-center gap-3"><h2 className="title-sm">{o.offer_name}</h2><OrderStatus status={o.status} /></div>
                <p className="mt-2 text-sm text-ink-3">{o.paid_at ? `Payée le ${formatDate(o.paid_at, true)}` : `Créée le ${formatDate(o.created_at, true)}`}, commande {o.id.slice(0, 8)}</p>
                {o.status === "disputed" && <p className="mt-1 text-sm text-warn">Ce paiement est contesté auprès de ta banque. L&apos;accès lié à cette commande est suspendu.</p>}
                {refunded > 0 && <p className="mt-1 text-sm text-warn">{formatPrice(refunded, o.currency)} remboursés</p>}</div>
              <div className="flex items-center gap-5"><span className="font-display text-2xl font-bold">{formatPrice(o.amount_cents, o.currency)}</span>{receipt && <a href={receipt} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">Justificatif</a>}</div>
            </li>);
        })}</ul>
      ) : <Empty title="Aucun achat pour l'instant." action={{ href: "/tarifs", label: "Voir les offres" }} />}
    </>
  );
}
