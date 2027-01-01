import type { Metadata } from "next";
import { Empty } from "@/components/ui";
import { FaqList } from "@/features/site/faq-list";
import { getFaqs, getSettings } from "@/services/content";

export const metadata: Metadata = { title: "Questions fréquentes" };
const labels = { inscription: "Inscription", paiement: "Paiement", formations: "Formations", acces: "Accès", ressources: "Ressources", support: "Support" };

export default async function Faq() {
  const [faqs, settings] = await Promise.all([getFaqs(), getSettings()]);
  const groups = Object.entries(labels).map(([key, label]) => ({ key, label, items: faqs.filter((f) => f.category === key) })).filter((g) => g.items.length);
  return (
    <div className="wrap pt-24 sm:pt-32">
      <h1 className="title-lg text-center">Les questions <span className="shine">qu&apos;on nous pose.</span></h1>
      {groups.length > 1 && <nav aria-label="Catégories" className="mt-10 flex flex-wrap justify-center gap-2">{groups.map((g) => <a key={g.key} href={`#${g.key}`} className="btn btn-ghost btn-sm">{g.label}</a>)}</nav>}
      <div className="mt-14 space-y-14">
        {groups.map((g) => <section key={g.key} id={g.key}><h2 className="title-sm mx-auto mb-4 max-w-[820px]">{g.label}</h2><FaqList faqs={g.items} /></section>)}
        {!groups.length && <Empty title="Aucune question publiée." />}
      </div>
      {settings.contact_email && <p className="mt-14 text-center text-ink-2">Ta question n&apos;est pas là ? <a href={`mailto:${settings.contact_email}`} className="text-accent-soft underline underline-offset-4">Écris-nous</a>.</p>}
    </div>
  );
}
