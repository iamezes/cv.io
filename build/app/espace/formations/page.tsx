import type { Metadata } from "next";
import { Empty, PageHeader } from "@/components/ui";
import { CourseBrowser } from "@/features/member/course-browser";
import { getMemberCourses } from "@/services/member";

export const metadata: Metadata = { title: "Mes formations" };

export default async function MyCourses() {
  const courses = (await getMemberCourses()).filter((c) => c.accessible);
  return <><PageHeader title="Mes formations" />{courses.length ? <CourseBrowser courses={courses} /> : <Empty title="Aucune formation pour l'instant." action={{ href: "/espace/catalogue", label: "Voir le catalogue" }} />}</>;
}
