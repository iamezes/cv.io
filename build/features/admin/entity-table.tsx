import Link from "next/link";
import type { Row } from "@/services/admin";
import { formatPrice } from "@/lib/utils";
import type { Entity } from "./entities";
import { RowActions } from "./row-actions";

export function EntityTable({ entityKey, entity, rows, filtered }: { entityKey: string; entity: Entity; rows: Row[]; filtered?: boolean }) {
  const publishable = entity.fields.some((f) => f.name === "is_published");
  return (
    <ul className="card divide-y divide-line px-5">
      {rows.map((r, i) => {
        const name = String(r[entity.titleField]);
        return (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5">
            <div className="min-w-0 flex-1 basis-60">
              <Link href={`${entity.path}/${r.id}`} className="font-medium hover:underline">{name}</Link>
              <div className="mt-1 flex flex-wrap gap-2">
                {publishable && <span className={`badge ${r.is_published ? "badge-accent" : ""}`}>{r.is_published ? "Publié" : "Brouillon"}</span>}
                {"price_cents" in r && <span className="badge">{formatPrice(Number(r.price_cents), String(r.currency))}</span>}
                {!!r.category && typeof r.category === "string" && <span className="badge">{r.category}</span>}
                {!!r.is_preview && <span className="badge">Aperçu gratuit</span>}
              </div>
            </div>
            <RowActions entityKey={entityKey} id={r.id} name={name} published={publishable ? !!r.is_published : undefined} sortable={entity.sortable && !filtered} first={i === 0} last={i === rows.length - 1} />
          </li>
        );
      })}
    </ul>
  );
}
