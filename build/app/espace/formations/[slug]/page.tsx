import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover, Empty, Progress } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { Outline } from "@/features/courses/outline";
import { plural } from "@/lib/utils";
import { getCourse } from "@/services/content";
import { getAccess, getLessonProgress } from "@/services/member";

export async function generateMetadata({ params }: PageProps<"/espace/formations/[slug]">): Promise<Metadata> {
  return { title: (await getCourse((await params).slug))?.title };
}

export default async function MemberCourse({ params }: PageProps<"/espace/formations/[slug]">) {
  const course = await getCourse((await params).slug);
  if (!course) notFound();
  const lessons = course.course_modules.flatMap((m) => m.lessons);
  const [can, progress] = await Promise.all([getAccess(), getLessonProgress(lessons.map((l) => l.id))]);
  const accessible = can(course);
  const done = lessons.filter((l) => progress.get(l.id)?.status === "completed").length;
  const next = lessons.find((l) => progress.get(l.id)?.status !== "completed") ?? lessons[0];
  return (
    <>
      <Link href="/espace/formations" className="text-accent-soft hover:underline">Mes formations</Link>
      <div className="mt-5 grid items-start gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <h1 className="title-md">{course.title}</h1>
          <p className="mt-3 text-ink-2">{course.summary}</p>
          {accessible && lessons.length > 0 && <div className="mt-6 max-w-md"><Progress done={done} total={lessons.length} label="Progression de la formation" /><p className="mt-2 text-sm text-ink-3">{done} sur {plural(lessons.length, "chapitre")}</p></div>}
          {accessible ? next && <Link href={`/espace/formations/${course.slug}/${next.id}`} className="btn btn-primary mt-6">{done === lessons.length ? "Revoir la formation" : done || progress.size ? "Reprendre" : "Commencer"}</Link>
            : <div className="mt-6"><p className="mb-4">Cette formation est incluse dans une offre.</p><Link href="/tarifs" className="btn btn-primary">Voir les offres</Link></div>}
        </div>
        <Cover src={course.image_url} className="aspect-video" />
      </div>
      <div className="mt-12 grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        <section className="card p-4 sm:p-6"><h2 className="title-sm mb-5 px-3">Programme</h2>{lessons.length ? <Outline course={course} accessible={accessible} progress={progress} /> : <Empty title="Les chapitres arrivent." />}</section>
        {course.description && <section><h2 className="title-sm mb-4">Présentation</h2><Markdown>{course.description}</Markdown></section>}
      </div>
    </>
  );
}
