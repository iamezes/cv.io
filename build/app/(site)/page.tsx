import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Cover } from "@/components/ui";
import { CourseCard } from "@/features/courses/course-card";
import { OfferCards } from "@/features/offers/offer-cards";
import { FaqList } from "@/features/site/faq-list";
import { Chain, LessonPreview, SkillPreview } from "@/features/site/illustrations";
import { MethodSteps } from "@/features/site/method";
import { ResourceCard } from "@/features/library/resource-card";
import { getUser } from "@/services/auth";
import { getCourses, getFaqs, getOffers, getResources, getSettings, getShowcases, getTestimonials } from "@/services/content";

// Citations publiques et portraits repris du site de référence ; licences sur /credits.
const quotes = [
  { name: "Elon Musk", role: "PDG de Tesla et SpaceX", image: "musk", text: "Nous sommes entrés dans la Singularité.", date: "4 janv. 2026" },
  { name: "Mark Zuckerberg", role: "PDG de Meta", image: "zuckerberg", text: "Développer une superintelligence est désormais en vue.", date: "30 juil. 2025" },
  { name: "Sam Altman", role: "PDG d'OpenAI", image: "altman", text: "Nous avons passé l'horizon des événements. Le décollage a commencé.", date: "10 juin 2025" },
  { name: "Dario Amodei", role: "PDG d'Anthropic", image: "amodei", text: "Un pays de génies dans un datacenter.", date: "oct. 2024" },
];

const profiles = [
  { title: "Tu as les outils, pas encore de client.", steps: ["Choisir qui servir", "Construire l'offre", "Vendre et livrer"], chain: [{ object: "recherche", label: "Cible" }, { object: "offre", label: "Offre" }, { object: "vente", label: "Vente" }] },
  { title: "Tu as un métier que ton IA peut appliquer.", steps: ["Écrire ta méthode", "L'appliquer avec l'IA", "La vendre en service"], chain: [{ object: "bloc", label: "Méthode" }, { object: "nouveaute", label: "IA" }, { object: "livraison", label: "Service" }] },
];

function Heading({ children, accent, text }: { children: string; accent: string; text?: string }) {
  return (
    <div className="mb-12 text-center sm:mb-16">
      <h2 className="title-lg">{children} <span className="shine">{accent}</span></h2>
      {text && <p className="mx-auto mt-5 max-w-xl text-lg text-ink-2">{text}</p>}
    </div>
  );
}

export default async function Home() {
  const [user, s, courses, resources, offers, faqs, showcases, testimonials] = await Promise.all([
    getUser(), getSettings(), getCourses(), getResources(), getOffers(), getFaqs(), getShowcases(), getTestimonials(),
  ]);
  const [before, after] = s.hero_line.split(/monde/i);
  const start = user ? { href: "/espace", label: "Ouvrir mon espace" } : { href: "/inscription", label: "Créer mon compte" };
  const open = resources.filter((r) => r.access !== "product").slice(0, 3);

  return (
    <>
      <div className="-mt-[72px] bg-[radial-gradient(60%_640px_at_50%_260px,#0c3a20,transparent)] pt-[72px]">
        <section className="wrap pt-24 pb-16 text-center sm:pt-32">
          <h1 className="title-xl">
            {after === undefined ? s.hero_line : <>{before}<span className="sr-only">monde</span><Image src="/objets/planete.png" alt="" width={120} height={116} priority className="mx-1 inline-block w-[1.35em] align-[-.3em]" />{after}</>}
            <br /><span className="shine">{s.hero_accent}</span>
          </h1>
          <p className="mx-auto mt-8 max-w-[680px] text-lg text-ink-2 sm:text-[21px] sm:leading-[1.45]">{s.hero_text}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href={start.href} className="btn btn-primary min-h-12 px-6">{start.label}</Link>
            <Link href="/#prix" className="btn btn-ghost min-h-12 px-6">Voir les offres</Link>
          </div>
          <p className="mt-6 text-sm text-ink-3">{s.hero_note}</p>
        </section>

        <section aria-label="Ce qu'en disent ceux qui la construisent" className="mx-auto max-w-[1080px]">
          <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 lg:grid lg:grid-cols-4">
            {[...quotes].reverse().map((q) => (
              <li key={q.name} className="card w-[270px] flex-none snap-center p-2.5 lg:w-auto">
                <figure className="flex h-full flex-col">
                  <Image src={`/citations/${q.image}.jpg`} alt={q.name} width={460} height={500} sizes="270px" className="aspect-[9/10] rounded-[20px] object-cover" />
                  <blockquote className="px-3 pt-4 font-display font-semibold tracking-tight">« {q.text} »</blockquote>
                  <figcaption className="mt-auto px-3 pt-5 pb-3 text-sm"><span className="font-semibold">{q.name}</span><br /><span className="text-ink-3">{q.role}, {q.date}</span></figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="wrap pt-28 sm:pt-36">
        <Heading accent="de zéro.">Tu ne pars pas</Heading>
        <div className="grid gap-5 md:grid-cols-2">
          {profiles.map((p) => (
            <article key={p.title} className="card p-2.5">
              <Chain steps={p.chain} />
              <div className="p-5 pt-7 sm:p-7">
                <h3 className="title-md max-w-[420px]">{p.title}</h3>
                <ol className="mt-5 flex flex-wrap gap-2">
                  {p.steps.map((step, i) => <li key={step} className="badge py-1.5! pl-1.5! text-sm! text-ink!"><span className="grid h-6 w-6 place-items-center rounded-full bg-accent/25 text-xs font-semibold text-accent-soft">{i + 1}</span>{step}</li>)}
                </ol>
                <Link href="/#prix" className="btn btn-accent mt-6">C&apos;est moi, je veux l&apos;offre <ArrowRight size={17} aria-hidden /></Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap pt-28 sm:pt-36">
        <Heading accent="puis vends." text="Quatre étapes, du choix de ton client à la livraison.">Apprends, construis,</Heading>
        <MethodSteps />
        <p className="mt-8 text-center"><Link href="/methode" className="btn btn-ghost">Découvrir la méthode</Link></p>
      </section>

      <section className="wrap pt-28 sm:pt-36">
        <Heading accent="au même endroit.">Tout ce qu&apos;il te faut,</Heading>
        <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
          <article className="card p-2.5"><LessonPreview /><Caption title="Le business d'abord, les outils après">Des modules courts, en texte et en vidéo. Ta progression est gardée.</Caption></article>
          <article className="card p-2.5"><SkillPreview /><Caption title="Des ressources prêtes à l'emploi">Copie, télécharge, adapte à ton métier.</Caption></article>
          <article className="card p-2.5 lg:col-span-2">
            <Chain steps={[{ object: "offre", label: "Offre" }, { object: "vente", label: "Vente" }, { object: "appel", label: "Appel" }, { object: "video", label: "Contenu" }, { object: "livraison", label: "Livraison" }]} />
            <Caption title="Un projet de A à Z">De l&apos;idée à ton offre et à sa livraison.</Caption>
          </article>
        </div>
      </section>

      {courses.length > 0 && (
        <section className="wrap pt-28 sm:pt-36">
          <Heading accent="formations.">Les</Heading>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{courses.slice(0, 3).map((c) => <CourseCard key={c.id} course={c} />)}</div>
          {courses.length > 3 && <p className="mt-8 text-center"><Link href="/formations" className="btn btn-ghost">Toutes les formations</Link></p>}
        </section>
      )}

      {showcases.length > 0 && (
        <section className="wrap pt-28 sm:pt-36">
          <Heading accent="avec BUILD.">Construit</Heading>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {showcases.map((w) => (
              <article key={w.id} className="card p-2.5">
                <Cover src={w.image_url} className="aspect-video" />
                <Caption title={w.title}>{w.description}</Caption>
                {w.link_url && <a href={w.link_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm mb-4 ml-4">Voir le projet <ExternalLink size={15} aria-hidden /></a>}
              </article>
            ))}
          </div>
        </section>
      )}

      {testimonials.length > 0 && (
        <section className="wrap pt-28 sm:pt-36">
          <Heading accent="parlent.">Nos membres en</Heading>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={t.id} className="card p-7">
                <blockquote className="text-ink-2">« {t.content} »</blockquote>
                <figcaption className="mt-5"><span className="font-semibold">{t.author}</span><br /><span className="text-sm text-ink-3">{t.author_role}</span></figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section id="prix" className="wrap pt-28 sm:pt-36">
        <Heading accent="niveau." text="Paiement unique, accès à vie.">Choisis ton</Heading>
        <OfferCards offers={offers} />
      </section>

      <section className="wrap pt-28 sm:pt-36">
        <Heading accent="Commence gratuitement." text="Des ressources à utiliser dès maintenant, et des vidéos complètes sur YouTube.">Pas encore prêt ?</Heading>
        {open.length > 0 && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{open.map((r) => <ResourceCard key={r.id} resource={r} base="/ressources" />)}</div>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/ressources" className="btn btn-ghost">Voir les ressources</Link>
          {s.youtube_url && <a href={s.youtube_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">La chaîne YouTube <ExternalLink size={16} aria-hidden /></a>}
        </div>
      </section>

      {faqs.length > 0 && (
        <section className="wrap pt-28 sm:pt-36">
          <Heading accent="qu'on nous pose.">Les questions</Heading>
          <FaqList faqs={faqs} />
        </section>
      )}

      <section className="-mb-28 bg-[radial-gradient(50%_90%_at_50%_100%,#0f5229,transparent)] pt-32 pb-36 text-center sm:pt-40">
        <div className="wrap">
          <h2 className="title-lg">Par quoi veux-tu <span className="shine">commencer ?</span></h2>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href={start.href} className="btn btn-primary min-h-12 px-6">{start.label}</Link>
            <Link href="/#prix" className="btn btn-ghost min-h-12 px-6">Voir les offres</Link>
          </div>
        </div>
      </section>
    </>
  );
}

function Caption({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="p-4 pt-6 sm:px-5"><h3 className="title-md">{title}</h3><p className="mt-1.5 text-ink-2">{children}</p></div>;
}
