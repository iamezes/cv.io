import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, Progress } from "@/components/ui";
import { AccessToggle, DeleteUserButton, RoleForm } from "@/features/admin/user-controls";
import { ActivityList } from "@/features/member/activity";
import { OrderStatus } from "@/features/offers/status";
import { formatDate, formatPrice, plural } from "@/lib/utils";
import { getUserDetail } from "@/services/admin";
import { requireAdmin } from "@/services/auth";

export const metadata: Metadata = { title: "Utilisateur" };

export default async function UserPage({ params }: PageProps<"/admin/utilisateurs/[id]">) {
  const { id } = await params;
  const u = /^[0-9a-f-]{36}$/.test(id) ? await getUserDetail(id) : null;
  if (!u) notFound();
  const me = await requireAdmin();
  return (
    <>
      <Link href="/admin/utilisateurs" className="text-accent-soft hover:underline">Utilisateurs</Link>
      <div className="mt-4"><PageHeader title={u.profile.full_name || u.profile.email}>{u.profile.email}, inscrit le {formatDate(u.profile.created_at)}</PageHeader></div>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className="card p-6"><h2 className="title-sm mb-3">Accès</h2><ul className="divide-y divide-line">{u.products.map((p) => {
          const active = u.entitlements.filter((e) => e.product_id === p.id && !e.revoked_at);
          return <li key={p.id} className="flex items-center justify-between gap-4 py-3.5"><div><p className="font-medium">{p.name}</p><p className="text-sm text-ink-3">{active.length ? active.map((e) => `${e.order_id ? "Achat" : "Accordé"} le ${formatDate(e.granted_at)}`).join(", ") : "Aucun accès"}</p></div><AccessToggle userId={id} product={p} granted={active.length > 0} /></li>;
        })}</ul></section>
        <section className="card p-6"><h2 className="title-sm mb-5">Rôle</h2><RoleForm userId={id} role={u.profile.role_id} /></section>
        <section className="card p-6"><h2 className="title-sm mb-5">Achats</h2>{u.orders.length ? <ul className="divide-y divide-line">{u.orders.map((o) => <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span>{o.offer_name}<span className="ml-2 text-sm text-ink-3">{formatDate(o.created_at)}</span></span><span className="flex items-center gap-3">{formatPrice(o.amount_cents, o.currency)}<OrderStatus status={o.status} /></span></li>)}</ul> : <p className="text-ink-2">Aucun achat.</p>}</section>
        <section className="card p-6"><h2 className="title-sm mb-5">Progression</h2>{u.progress.length ? <ul className="space-y-5">{u.progress.map((p) => <li key={p.course_id}><p className="mb-2">{p.title} <span className="text-sm text-ink-3">{p.completed} sur {plural(p.total, "chapitre")}</span></p><Progress done={p.completed} total={p.total} label={p.title} /></li>)}</ul> : <p className="text-ink-2">Aucune formation commencée.</p>}</section>
        <section className="card p-6 xl:col-span-2"><h2 className="title-sm mb-3">Activité récente</h2>{u.activity.length ? <ActivityList items={u.activity} /> : <p className="text-ink-2">Aucune activité.</p>}</section>
        {id !== me.id && <section className="card p-6 xl:col-span-2"><h2 className="title-sm mb-3">Suppression</h2><p className="mb-5 max-w-2xl text-ink-2">Efface le profil, la progression et l&apos;historique. Les commandes payées et l&apos;email d&apos;achat sont conservés pour la comptabilité.</p><DeleteUserButton userId={id} email={u.profile.email} /></section>}
      </div>
    </>
  );
}
