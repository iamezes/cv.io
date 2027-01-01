import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHeader } from "@/components/ui";
import { Pagination, pageOf } from "@/components/pagination";
import { SearchForm } from "@/features/admin/search-form";
import { formatDate } from "@/lib/utils";
import { listUsers, PAGE_SIZE } from "@/services/admin";

export const metadata: Metadata = { title: "Utilisateurs" };

export default async function Users({ searchParams }: PageProps<"/admin/utilisateurs">) {
  const params = await searchParams;
  const q = String(params.q ?? ""), role = String(params.role ?? ""), page = pageOf(params.page);
  const rows = await listUsers({ q, role, page });
  return (
    <>
      <PageHeader title="Utilisateurs" />
      <SearchForm q={q} placeholder="Nom ou email"><select name="role" defaultValue={role} aria-label="Rôle" className="field w-auto"><option value="">Tous les rôles</option><option value="member">Membres</option><option value="admin">Administrateurs</option></select></SearchForm>
      {rows.length ? <div className="card overflow-x-auto"><table className="table"><thead><tr><th>Utilisateur</th><th>Rôle</th><th>Accès</th><th>Inscription</th><th>Dernière visite</th></tr></thead><tbody>
        {rows.slice(0, PAGE_SIZE).map((u) => {
          const access = [...new Set(u.user_entitlements.filter((e) => !e.revoked_at).map((e) => e.products.name))];
          return <tr key={u.id}><td><Link href={`/admin/utilisateurs/${u.id}`} className="font-medium hover:underline">{u.full_name || u.email}</Link><p className="text-sm text-ink-3">{u.email}</p></td><td>{u.role_id === "admin" ? <span className="badge badge-accent">Administrateur</span> : "Membre"}</td><td className="text-sm text-ink-2">{access.join(", ") || "Gratuit"}</td><td className="whitespace-nowrap">{formatDate(u.created_at)}</td><td className="whitespace-nowrap">{u.last_seen_at ? formatDate(u.last_seen_at) : "Jamais"}</td></tr>;
        })}</tbody></table></div> : <Empty title="Aucun utilisateur ne correspond." />}
      <Pagination page={page} hasNext={rows.length > PAGE_SIZE} href={(p) => `/admin/utilisateurs?${new URLSearchParams({ q, role, page: String(p) })}`} />
    </>
  );
}
