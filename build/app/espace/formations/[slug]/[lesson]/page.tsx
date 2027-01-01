import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LessonActions } from "@/features/courses/lesson-actions";
import { LessonContent } from "@/features/courses/lesson-content";
import { Outline } from "@/features/courses/outline";
import { getCourse, getLessonContent } from "@/services/content";
import { getAccess, getLessonProgress } from "@/services/member";

type Props = PageProps<"/espace/formations/[slug]/[lesson]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lesson } = await params;
  return { title: (await getCourse(slug))?.course_modules.flatMap((m) => m.lessons).find((l) => l.id === lesson)?.title };
}

export default async function LessonPage({ params }: Props) {
  const { slug, lesson: id } = await params;
  const course = await getCourse(slug);
  const lessons = course?.course_modules.flatMap((m) => m.lessons) ?? [];
  const index = lessons.findIndex((l) => l.id === id);
  if (!course || index < 0) notFound();
  const lesson = lessons[index];
  const [content, can, progress] = await Promise.all([getLessonContent(id), getAccess(), getLessonProgress(lessons.map((l) => l.id))]);
  if (!content) redirect(`/espace/formations/${slug}`);
  const accessible = can(course);
  const reachable = (l?: (typeof lessons)[number]) => (l && (accessible || l.is_preview) ? `/espace/formations/${slug}/${l.id}` : undefined);
  const currentModule = course.course_modules.find((m) => m.id === lesson.module_id);
  const mine = progress.get(id);
  const outline = <><h2 className="sr-only">Programme</h2><Outline course={course} accessible={accessible} progress={progress} current={id} /></>;
  return (
    <div className="grid gap-10 xl:grid-cols-[1fr_320px]">
      <article className="min-w-0">
        <p className="text-[15px] text-ink-2"><Link href={`/espace/formations/${slug}`} className="text-accent-soft hover:underline">{course.title}</Link> / {currentModule?.title}</p>
        <h1 className="title-md mt-3 mb-8">{lesson.title}</h1>
        <details className="card mb-8 rounded-2xl! xl:hidden"><summary className="px-5 py-4 font-medium">Programme, chapitre {index + 1} sur {lessons.length}</summary><div className="px-2 pb-4">{outline}</div></details>
        <LessonContent key={id} lessonId={id} title={lesson.title} content={content} resumeAt={mine?.position_seconds} track />
        <LessonActions lessonId={id} started={!!mine} completed={mine?.status === "completed"} previous={reachable(lessons[index - 1])} next={reachable(lessons[index + 1])} back={`/espace/formations/${slug}`} />
      </article>
      <aside aria-label="Programme" className="card sticky top-8 hidden max-h-[calc(100dvh-64px)] self-start overflow-y-auto p-3 py-5 xl:block">{outline}</aside>
    </div>
  );
}
