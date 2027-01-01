import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Empty, PageHeader } from "@/components/ui";
import { Pagination, pageOf } from "@/components/pagination";
import { EntityTable } from "@/features/admin/entity-table";
import { SearchForm } from "@/features/admin/search-form";
import { entityBySection, listRows } from "@/services/admin";

export async function generateMetadata({ params }: PageProps<"/admin/[section]">): Promise<Metadata> {
  return { title: entityBySection((await params).section)?.[1].plural };
}

export default async function EntityList({ params, searchParams }: PageProps<"/admin/[section]">) {
  const found = entityBySection((await params).section);
  if (!found || found[1].parent) notFound();
  const [key, entity] = found;
  const search = await searchParams;
  const q = String(search.q ?? "").trim(), page = pageOf(search.page);
  // Une liste ordonnable s'affiche en entier, pour que monter et descendre restent cohérents.
  const size = entity.sortable ? 500 : 50;
  const rows = await listRows(entity, { q, page, size });
  return (
    <>
      <PageHeader title={entity.plural} actions={<Link href={`${entity.path}/nouveau`} className="btn btn-accent btn-sm">Ajouter {entity.feminine ? "une" : "un"} {entity.singular}</Link>}>{entity.intro}</PageHeader>
      <SearchForm q={q} placeholder="Rechercher" />
      {rows.length ? <EntityTable entityKey={key} entity={entity} rows={rows.slice(0, size)} filtered={!!q} /> : <Empty title={q ? "Aucun résultat." : "Rien pour l'instant."} action={q ? undefined : { href: `${entity.path}/nouveau`, label: `Ajouter ${entity.feminine ? "une" : "un"} ${entity.singular}` }} />}
      <Pagination page={page} hasNext={rows.length > size} href={(p) => `${entity.path}?${new URLSearchParams({ q, page: String(p) })}`} />
    </>
  );
}
