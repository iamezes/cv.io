import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { LogList } from "@/features/admin/log-list";
import { Stat } from "@/features/admin/stat";
import { formatPrice, plural } from "@/lib/utils";
import { getStats, listLogs } from "@/services/admin";

export default async function AdminHome() {
  const [s, logs] = await Promise.all([getStats(), listLogs({ page: 1, all: true, size: 11 })]);
  const revenue = Object.entries(s.revenue);
  return (
    <>
      <PageHeader title="Vue d'ensemble" actions={<><Link href="/admin/ressources/nouveau" className="btn btn-ghost btn-sm">Ajouter une ressource</Link><Link href="/admin/formations/nouveau" className="btn btn-accent btn-sm">Créer une formation</Link></>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat label="Chiffre d'affaires" value={revenue.length ? revenue.map(([c, v]) => formatPrice(v, c)).join(" + ") : formatPrice(0)} note="Paiements confirmés, remboursements et litiges perdus déduits" />
        <Stat label="Commandes payées" value={s.orders_paid} note={`${s.orders_pending} en attente, ${plural(s.disputes_open, "litige ouvert", "litiges ouverts")}`} />
        <Stat label="Utilisateurs" value={s.users} />
        <Stat label="Membres actifs" value={s.active_members} note="Venus dans les 30 derniers jours" />
        <Stat label="Formations publiées" value={s.courses} note={plural(s.courses_draft, "brouillon")} />
        <Stat label="Ressources publiées" value={s.resources} note={plural(s.resources_draft, "brouillon")} />
      </div>
      <section className="mt-10"><div className="mb-4 flex justify-between"><h2 className="title-sm">Activité récente</h2><Link href="/admin/journal" className="text-accent-soft hover:underline">Journal d&apos;administration</Link></div><div className="card px-6 py-3"><LogList logs={logs.slice(0, 10)} /></div></section>
    </>
  );
}
