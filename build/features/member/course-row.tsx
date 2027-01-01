import Link from "next/link";
import { Lock } from "lucide-react";
import { Cover, Progress } from "@/components/ui";
import { plural } from "@/lib/utils";
import type { MemberCourse } from "@/services/member";

export function MemberCourseCard({ course: c }: { course: MemberCourse }) {
  const finished = c.total > 0 && c.completed === c.total;
  const resume = c.accessible && c.lastLesson && !finished;
  return (
    <article className="card card-link relative flex flex-col p-2.5">
      <Cover src={c.image_url} className="aspect-video" />
      <div className="flex flex-1 flex-col p-4 pt-5">
        <div className="flex flex-wrap gap-2">
          {c.category && <span className="badge">{c.category}</span>}
          {!c.accessible ? <span className="badge badge-warn"><Lock size={12} aria-hidden />Verrouillée</span> : finished && <span className="badge badge-solid">Terminée</span>}
        </div>
        <h3 className="title-sm mt-4"><Link href={`/espace/formations/${c.slug}`} className="after:absolute after:inset-0 after:rounded-[28px]">{c.title}</Link></h3>
        <p className="mt-2 line-clamp-3 text-ink-2">{c.summary}</p>
        <div className="mt-auto pt-5">
          {c.accessible ? <><Progress done={c.completed} total={c.total} label={`Progression de ${c.title}`} /><p className="mt-2 text-sm text-ink-3">{c.completed} sur {plural(c.total, "chapitre")}</p></>
            : <p className="text-sm text-ink-3">{plural(c.modules, "module")}, {plural(c.lessons, "chapitre")}</p>}
          {resume && <Link href={`/espace/formations/${c.slug}/${c.lastLesson}`} className="btn btn-accent btn-sm relative z-10 mt-4">Reprendre</Link>}
        </div>
      </div>
    </article>
  );
}
