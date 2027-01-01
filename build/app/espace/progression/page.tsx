import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHeader, Progress } from "@/components/ui";
import { formatDate, plural } from "@/lib/utils";
import { getMemberCourses } from "@/services/member";

export const metadata: Metadata = { title: "Progression" };

export default async function ProgressPage() {
  const courses = (await getMemberCourses()).filter((c) => c.accessible && c.total);
  return (
    <>
      <PageHeader title="Progression">{courses.length > 0 && `${courses.reduce((n, c) => n + c.completed, 0)} sur ${plural(courses.reduce((n, c) => n + c.total, 0), "chapitre")} terminés.`}</PageHeader>
      {courses.length ? <ul className="space-y-4">{courses.map((c) => (
        <li key={c.id} className="card p-6">
          <div className="mb-4 flex flex-wrap justify-between gap-2"><Link href={`/espace/formations/${c.slug}`} className="title-sm hover:underline">{c.title}</Link><span className="text-sm text-ink-3">{c.lastActivity ? `Dernière activité le ${formatDate(c.lastActivity)}` : "Pas encore commencée"}</span></div>
          <Progress done={c.completed} total={c.total} label={`Progression de ${c.title}`} /><p className="mt-2 text-sm text-ink-3">{c.completed} sur {plural(c.total, "chapitre")}</p>
        </li>))}</ul> : <Empty title="Ta progression apparaîtra ici." action={{ href: "/espace/catalogue", label: "Voir le catalogue" }} />}
    </>
  );
}
