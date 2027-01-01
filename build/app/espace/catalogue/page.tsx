import type { Metadata } from "next";
import { Empty, PageHeader } from "@/components/ui";
import { CourseBrowser } from "@/features/member/course-browser";
import { getMemberCourses } from "@/services/member";

export const metadata: Metadata = { title: "Catalogue" };

export default async function Catalogue() {
  const courses = await getMemberCourses();
  return <><PageHeader title="Catalogue">Toutes les formations publiées, avec celles que ton offre ouvre.</PageHeader>{courses.length ? <CourseBrowser courses={courses} catalogue /> : <Empty title="Les premières formations arrivent." />}</>;
}
