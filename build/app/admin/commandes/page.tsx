import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHeader } from "@/components/ui";
import { Pagination, pageOf } from "@/components/pagination";
import { SearchForm } from "@/features/admin/search-form";
import { OrderStatus, orderStatuses } from "@/features/offers/status";
import { formatDate, formatPrice } from "@/lib/utils";
import { listOrders, PAGE_SIZE } from "@/services/admin";

export const metadata: Metadata = { title: "Commandes et paiements" };

export default async function Orders({ searchParams }: PageProps<"/admin/commandes">) {
  const params = await searchParams;
  const q = String(params.q ?? ""), status = String(params.status ?? ""), page = pageOf(params.page);
  const rows = await listOrders({ q, status, page });
  return (
    <>
      <PageHeader title="Commandes et paiements">Les remboursements se font dans Stripe. Un remboursement total retire automatiquement les accès de la commande. Un litige les suspend, et les rétablit s&apos;il est gagné.</PageHeader>
      <SearchForm q={q} placeholder="Email du client"><select name="status" defaultValue={status} aria-label="Statut" className="field w-auto"><option value="">Tous les statuts</option>{orderStatuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></SearchForm>
      {rows.length ? <div className="card overflow-x-auto"><table className="table"><thead><tr><th>Date</th><th>Client</th><th>Offre</th><th>Montant</th><th>Statut</th><th>Paiement Stripe</th></tr></thead><tbody>
        {rows.slice(0, PAGE_SIZE).map((o) => <tr key={o.id}><td className="whitespace-nowrap">{formatDate(o.created_at, true)}</td><td>{o.user_id ? <Link href={`/admin/utilisateurs/${o.user_id}`} className="hover:underline">{o.email}</Link> : o.email}</td><td>{o.offer_name}</td><td className="whitespace-nowrap">{formatPrice(o.amount_cents, o.currency)}{o.deducted_cents > 0 && <p className="text-sm text-ink-3">{formatPrice(o.deducted_cents, o.currency)} déduits</p>}</td><td><OrderStatus status={o.status} /></td><td className="text-sm">{o.payments.map((p) => <p key={p.id}>{p.receipt_url ? <a href={p.receipt_url} target="_blank" rel="noopener noreferrer" className="underline">{p.stripe_payment_intent_id}</a> : p.stripe_payment_intent_id}{p.refunded_cents > 0 && <span className="text-warn"> {formatPrice(p.refunded_cents, p.currency)} remboursés</span>}{p.dispute_status && <span className="text-warn"> Litige {{ open: "ouvert, à traiter dans Stripe", won: "gagné", lost: "perdu" }[p.dispute_status]}</span>}</p>)}</td></tr>)}
      </tbody></table></div> : <Empty title="Aucune commande ne correspond." />}
      <Pagination page={page} hasNext={rows.length > PAGE_SIZE} href={(p) => `/admin/commandes?${new URLSearchParams({ q, status, page: String(p) })}`} />
    </>
  );
}
