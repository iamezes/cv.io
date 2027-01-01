import Link from "next/link";
import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import type { Resource } from "@/services/content";
import { difficultyLabel, resourceAccess } from "./labels";

export function ResourceCard({ resource: r, base, locked, action }: { resource: Resource; base: string; locked?: boolean; action?: ReactNode }) {
  return (
    <article className="card card-link relative flex flex-col p-6">
      <div className="flex items-start justify-between gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={r.image_url ?? "/brand/build-3d.png"} alt="" loading="lazy" className="h-14 w-14 rounded-2xl object-cover" />
        {action && <div className="relative z-10 -mt-1 -mr-2">{action}</div>}
      </div>
      <h3 className="title-sm mt-5"><Link href={`${base}/${r.slug}`} className="after:absolute after:inset-0 after:rounded-[28px]">{r.name}</Link></h3>
      <p className="mt-2 line-clamp-3 text-ink-2">{r.description}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <span className="badge">{r.resource_categories.name}</span>
        <span className="badge">{difficultyLabel[r.difficulty]}</span>
        {locked ? <span className="badge badge-warn"><Lock size={12} aria-hidden />Verrouillé</span> : locked === undefined && <span className="badge badge-accent">{resourceAccess[r.access]}</span>}
      </div>
    </article>
  );
}
