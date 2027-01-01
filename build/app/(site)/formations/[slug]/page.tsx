import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, Play } from "lucide-react";
import { Accordion, Cover } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { accessLabel } from "@/features/courses/course-card";
import { plural } from "@/lib/utils";
import { getUser } from "@/services/auth";
import { getCourse, getOffers } from "@/services/content";

export async function generateMetadata({ params }: PageProps<"/formations/[slug]">): Promise<Metadata> {
  const course = await getCourse((await params).slug);
  return course ? { title: course.title, description: course.summary } : {};
}

export default async function CoursePage({ params }: PageProps<"/formations/[slug]">) {
  const { slug } = await params;
  const [course, user, offers] = await Promise.all([getCourse(slug), getUser(), getOffers()]);
  if (!course) notFound();
  const lessons = course.course_modules.flatMap((m) => m.lessons);
  const including = offers.filter((o) => o.offer_products.some((p) => p.product_id === course.product_id));
  const cta = user ? { href: `/espace/formations/${slug}`, label: "Ouvrir dans mon espace" }
    : course.access === "product" ? { href: "/tarifs", label: "Voir les offres" }
    : { href: `/inscription?next=/espace/formations/${slug}`, label: "Commencer gratuitement" };

  return (
    <div className="wrap pt-20 sm:pt-28">
      <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="flex flex-wrap gap-2">{course.category && <span className="badge">{course.category}</span>}<span className="badge badge-accent">{accessLabel[course.access]}</span></div>
          <h1 className="title-lg mt-5">{course.title}</h1>
          <p className="mt-5 text-lg text-ink-2">{course.summary}</p>
          <p className="mt-4 text-ink-2">{plural(course.course_modules.length, "module")}, {plural(lessons.length, "chapitre")}</p>
          <Link href={cta.href} className="btn btn-primary mt-7">{cta.label}</Link>
          {course.access === "product" && including.length > 0 && <p className="mt-4 text-sm text-ink-3">Inclus dans {including.map((o) => o.name).join(" et ")}.</p>}
        </div>
        <Cover src={course.image_url} className="aspect-video" />
      </div>
      <div className="mt-20 grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-10">
          {course.description && <section><h2 className="title-md mb-4">Présentation</h2><Markdown>{course.description}</Markdown></section>}
          {course.skills.length > 0 && <section><h2 className="title-md mb-4">Ce que tu apprends</h2><ul className="flex flex-wrap gap-2">{course.skills.map((s) => <li key={s} className="badge text-sm! whitespace-normal!">{s}</li>)}</ul></section>}
        </div>
        <section>
          <h2 className="title-md mb-4">Programme</h2>
          <div className="space-y-3">
            {course.course_modules.map((m, i) => (
              <Accordion key={m.id} title={`${i + 1}. ${m.title}`} open={i === 0}>
                {m.summary && <p className="mb-4 text-ink-2">{m.summary}</p>}
                <ul className="divide-y divide-line">
                  {m.lessons.map((l) => {
                    const open = l.is_preview || course.access === "public";
                    return (
                      <li key={l.id} className="flex items-center gap-3 py-3">
                        {open ? <Play size={16} className="text-accent" aria-hidden /> : <Lock size={16} className="text-ink-3" aria-hidden />}
                        <span className="flex-1">{open ? <Link href={`/formations/${slug}/${l.id}`} className="underline underline-offset-4">{l.title}</Link> : l.title}</span>
                        {open && <span className="badge badge-accent">Gratuit</span>}
                        {l.duration_minutes && <span className="text-sm text-ink-3">{l.duration_minutes} min</span>}
                      </li>
                    );
                  })}
                </ul>
              </Accordion>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
