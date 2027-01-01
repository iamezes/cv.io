import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonContent } from "@/features/courses/lesson-content";
import { getCourse, getLessonContent } from "@/services/content";

type Props = PageProps<"/formations/[slug]/[lesson]">;

async function load({ params }: Props) {
  const { slug, lesson: id } = await params;
  const course = await getCourse(slug);
  const lesson = course?.course_modules.flatMap((m) => m.lessons).find((l) => l.id === id);
  return { course, lesson };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await load(props)).lesson?.title };
}

/** Lecture sans compte : chapitres en aperçu et formations en accès libre. */
export default async function PreviewLesson(props: Props) {
  const { course, lesson } = await load(props);
  if (!course || !lesson || !(lesson.is_preview || course.access === "public")) notFound();
  const content = await getLessonContent(lesson.id);
  if (!content) notFound();
  return (
    <div className="mx-auto w-[min(820px,calc(100%-40px))] pt-20 sm:pt-28">
      <Link href={`/formations/${course.slug}`} className="text-accent-soft hover:underline">{course.title}</Link>
      <h1 className="title-lg mt-3 mb-10">{lesson.title}</h1>
      <LessonContent lessonId={lesson.id} title={lesson.title} content={content} />
      <div className="card mt-14 flex flex-wrap items-center justify-between gap-5 p-7">
        <p className="title-sm">Continue et garde ta progression.</p>
        <Link href={course.access === "product" ? "/tarifs" : `/inscription?next=/espace/formations/${course.slug}`} className="btn btn-primary">{course.access === "product" ? "Voir les offres" : "Créer mon compte"}</Link>
      </div>
    </div>
  );
}
