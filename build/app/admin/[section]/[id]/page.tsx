import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Notice, PageHeader } from "@/components/ui";
import { getEntity, entities, type Entity } from "@/features/admin/entities";
import { EntityForm } from "@/features/admin/entity-form";
import { EntityTable } from "@/features/admin/entity-table";
import { DeleteButton } from "@/features/admin/row-actions";
import { entityBySection, getOfferProducts, getRelations, getRow, listRows } from "@/services/admin";

export async function generateMetadata({ params }: PageProps<"/admin/[section]/[id]">): Promise<Metadata> {
  return { title: entityBySection((await params).section)?.[1].plural };
}

const uuid = /^[0-9a-f-]{36}$/;
const warnings: Record<string, string> = {
  courses: "Les modules, les chapitres et la progression des élèves seront supprimés définitivement. Pour la masquer, dépubliez-la plutôt.",
  course_modules: "Ses chapitres et la progression associée seront supprimés définitivement.",
  lessons: "Son contenu et la progression associée seront supprimés définitivement.",
};

export default async function EntityPage({ params, searchParams }: PageProps<"/admin/[section]/[id]">) {
  const { section, id: raw } = await params;
  const { parent, cree } = await searchParams;
  const found = entityBySection(section);
  if (!found) notFound();
  const [key, entity] = found;
  const id = raw === "nouveau" ? null : raw;
  if (id && !uuid.test(id)) notFound();
  const row = id ? await getRow(entity, id) : null;
  if (id && !row) notFound();

  const parentEntity = entity.parent && getEntity(entity.parent.entity);
  const parentId = entity.parent ? String(row?.[entity.parent.column] ?? parent ?? "") : null;
  if (parentEntity && !uuid.test(parentId!)) notFound();
  const parentRow = parentEntity ? await getRow(parentEntity, parentId!) : null;
  if (parentEntity && !parentRow) notFound();

  const back = parentEntity ? `${parentEntity.path}/${parentId}` : entity.path;
  const child = Object.entries(entities as Record<string, Entity>).find(([, e]) => e.parent?.entity === key);
  const [relations, offerProducts, children] = await Promise.all([
    getRelations(entity), key === "offers" && id ? getOfferProducts(id) : undefined, child && id ? listRows(child[1], { parentId: id, size: 500 }) : [],
  ]);
  const name = row ? String(row[entity.titleField]) : `${entity.feminine ? "Nouvelle" : entity.singular.startsWith("élé") ? "Nouvel" : "Nouveau"} ${entity.singular}`;
  const preview = key === "courses" ? `/espace/formations/${row?.slug}` : key === "resources" ? `/espace/bibliotheque/${row?.slug}` : null;

  return (
    <>
      <Link href={back} className="text-accent-soft hover:underline">{parentRow ? String(parentRow[parentEntity!.titleField]) : entity.plural}</Link>
      <div className="mt-4"><PageHeader title={name} actions={id && <>{preview && !!row?.is_published && <Link href={preview} className="btn btn-ghost btn-sm">Voir</Link>}<DeleteButton entityKey={key} id={id} name={name} back={back} warning={warnings[key]} /></>} /></div>
      {cree && <div className="mb-6"><Notice tone="success">Création enregistrée.{child && ` Vous pouvez maintenant ajouter des ${child[1].plural.toLowerCase()}.`}</Notice></div>}
      <div className={child && id ? "grid items-start gap-8 2xl:grid-cols-[1.2fr_1fr]" : "max-w-3xl"}>
        <EntityForm key={id ?? "nouveau"} entityKey={key} entity={entity} id={id} parentId={parentId} values={row ?? {}} relations={relations} offerProducts={offerProducts} />
        {child && id && (
          <section>
            <div className="mb-4 flex items-center justify-between gap-4"><h2 className="title-sm">{child[1].plural}</h2><Link href={`${child[1].path}/nouveau?parent=${id}`} className="btn btn-accent btn-sm">Ajouter un {child[1].singular}</Link></div>
            {children.length ? <EntityTable entityKey={child[0]} entity={child[1]} rows={children} /> : <p className="card p-6 text-ink-2">Aucun {child[1].singular} pour l&apos;instant.</p>}
          </section>
        )}
      </div>
    </>
  );
}
