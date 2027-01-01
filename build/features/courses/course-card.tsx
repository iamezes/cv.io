import Link from "next/link";
import { Cover } from "@/components/ui";
import { plural } from "@/lib/utils";
import type { CourseSummary } from "@/services/content";

export const accessLabel = { public: "Accès libre", member: "Gratuit avec un compte", product: "Inclus dans une offre" } as const;

export function CourseCard({ course }: { course: CourseSummary }) {
  return (
    <article className="card card-link relative flex flex-col p-2.5">
      <Cover src={course.image_url} className="aspect-video" />
      <div className="flex flex-1 flex-col p-4 pt-5">
        <div className="flex flex-wrap gap-2">
          {course.category && <span className="badge">{course.category}</span>}
          <span className="badge badge-accent">{accessLabel[course.access]}</span>
        </div>
        <h3 className="title-sm mt-4"><Link href={`/formations/${course.slug}`} className="after:absolute after:inset-0 after:rounded-[28px]">{course.title}</Link></h3>
        <p className="mt-2 text-ink-2">{course.summary}</p>
        {course.skills.length > 0 && <p className="mt-3 text-sm text-ink-3">{course.skills.slice(0, 4).join(", ")}</p>}
        <p className="mt-auto pt-5 text-sm text-ink-2">{plural(course.modules, "module")}, {plural(course.lessons, "chapitre")}</p>
      </div>
    </article>
  );
}
