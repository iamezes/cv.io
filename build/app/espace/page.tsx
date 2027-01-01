import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Empty, Progress } from "@/components/ui";
import { ActivityList } from "@/features/member/activity";
import { MemberCourseCard } from "@/features/member/course-row";
import { ResourceCard } from "@/features/library/resource-card";
import { FavoriteButton } from "@/features/library/favorite-button";
import { createClient } from "@/lib/supabase/server";
import { plural } from "@/lib/utils";
import { requireUser } from "@/services/auth";
import { getResources } from "@/services/content";
import { getAccess, getActivity, getFavoriteIds, getMemberCourses } from "@/services/member";

export default async function Dashboard() {
  const user = await requireUser();
  const [courses, resources, favorites, activity, can] = await Promise.all([getMemberCourses(), getResources(), getFavoriteIds(), getActivity(6), getAccess()]);
  const mine = courses.filter((c) => c.accessible);
  const last = mine.filter((c) => c.lastLesson).sort((a, b) => (b.lastActivity ?? "").localeCompare(a.lastActivity ?? ""))[0];
  const { data: lesson } = last ? await (await createClient()).from("lessons").select("title").eq("id", last.lastLesson!).maybeSingle() : { data: null };
  const total = mine.reduce((n, c) => n + c.total, 0);
  const done = mine.reduce((n, c) => n + c.completed, 0);
  const favorited = favorites.map((id) => resources.find((r) => r.id === id)).filter((r) => !!r).slice(0, 3);
  const card = (r: (typeof resources)[number]) => <ResourceCard key={r.id} resource={r} base="/espace/bibliotheque" locked={!can(r)} action={<FavoriteButton id={r.id} name={r.name} favorite={favorites.includes(r.id)} />} />;

  return (
    <div className="space-y-12">
      <h1 className="title-md">Bonjour{user.full_name && ` ${user.full_name.split(" ")[0]}`}.</h1>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {last && lesson ? (
          <section aria-label="Reprendre" className="card card-glow flex flex-col items-start p-7 sm:p-9">
            <p className="text-accent-soft">{last.title}</p>
            <h2 className="title-md mt-2 mb-7">{lesson.title}</h2>
            <Link href={`/espace/formations/${last.slug}/${last.lastLesson}`} className="btn btn-primary mt-auto">Reprendre ce chapitre <ArrowRight size={17} aria-hidden /></Link>
          </section>
        ) : (
          <section aria-label="Commencer" className="card card-glow flex flex-col items-start p-7 sm:p-9">
            <h2 className="title-md mb-3">{mine.length ? "Lance ton premier chapitre." : "Ton espace est prêt."}</h2>
            <p className="mb-7 text-ink-2">{mine.length ? `${mine[0].title} t'attend.` : "Découvre les ressources ouvertes et le programme des formations."}</p>
            <Link href={mine.length ? `/espace/formations/${mine[0].slug}` : "/espace/bibliotheque"} className="btn btn-primary mt-auto">{mine.length ? "Commencer" : "Ouvrir la bibliothèque"}</Link>
          </section>
        )}
        <section className="card p-7 sm:p-9">
          <h2 className="title-sm mb-5">Progression générale</h2>
          <Progress done={done} total={total} label="Progression générale" />
          <p className="mt-3 text-ink-2">{done} sur {plural(total, "chapitre")}</p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {[["/espace/catalogue", "Catalogue"], ["/espace/favoris", "Favoris"], ["/espace/achats", "Achats"]].map(([href, label]) => <li key={href}><Link href={href} className="btn btn-ghost btn-sm">{label}</Link></li>)}
          </ul>
        </section>
      </div>

      <section>
        <SectionTitle href="/espace/formations">Mes formations</SectionTitle>
        {mine.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{mine.slice(0, 3).map((c) => <MemberCourseCard key={c.id} course={c} />)}</div>
          : <Empty title="Aucune formation pour l'instant." action={{ href: "/espace/catalogue", label: "Voir le catalogue" }} />}
      </section>
      {favorited.length > 0 && <section><SectionTitle href="/espace/favoris">Favoris</SectionTitle><div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{favorited.map(card)}</div></section>}
      <section>
        <SectionTitle href="/espace/bibliotheque">Ajoutées récemment</SectionTitle>
        {resources.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{resources.slice(0, 3).map(card)}</div> : <Empty title="Les premières ressources arrivent." />}
      </section>
      <section>
        <SectionTitle href="/espace/historique">Activité récente</SectionTitle>
        <div className="card px-6 py-3">{activity.length ? <ActivityList items={activity} /> : <p className="py-6 text-ink-2">Ton activité apparaîtra ici.</p>}</div>
      </section>
    </div>
  );
}

function SectionTitle({ children, href }: { children: string; href: string }) {
  return <div className="mb-5 flex items-center justify-between gap-4"><h2 className="title-sm">{children}</h2><Link href={href} className="text-[15px] text-accent-soft hover:underline">Tout voir</Link></div>;
}
