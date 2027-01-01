import type { Metadata } from "next";
import { Empty } from "@/components/ui";
import { CourseCard } from "@/features/courses/course-card";
import { getCourses } from "@/services/content";

export const metadata: Metadata = { title: "Formations", description: "Les formations BUILD : programme, compétences et conditions d'accès." };

export default async function Courses() {
  const courses = await getCourses();
  return (
    <div className="wrap pt-24 sm:pt-32">
      <h1 className="title-lg mb-4 text-center">Les <span className="shine">formations.</span></h1>
      <p className="mx-auto mb-14 max-w-xl text-center text-lg text-ink-2">Le programme complet est visible avant d&apos;acheter.</p>
      {courses.length ? <><h2 className="sr-only">Toutes les formations</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{courses.map((c) => <CourseCard key={c.id} course={c} />)}</div></>
        : <Empty title="Les premières formations arrivent." action={{ href: "/ressources", label: "Voir les ressources" }}>Elles apparaîtront ici avec leur programme.</Empty>}
    </div>
  );
}
