import type { Metadata } from "next";
import { Empty } from "@/components/ui";
import { Library } from "@/features/library/library";
import { getCategories, getResources } from "@/services/content";

export const metadata: Metadata = { title: "Ressources IA", description: "Prompts, skills, agents et workflows, à copier ou à télécharger." };

export default async function Resources() {
  const [resources, categories] = await Promise.all([getResources(), getCategories()]);
  return (
    <div className="wrap pt-24 sm:pt-32">
      <h1 className="title-lg text-center">Donne un nouveau savoir-faire <span className="shine">à ton IA.</span></h1>
      <p className="mx-auto mt-5 mb-14 max-w-xl text-center text-lg text-ink-2">Prompts, skills, agents et workflows, à copier ou à télécharger.</p>
      {resources.length ? <Library resources={resources} categories={categories} base="/ressources" />
        : <Empty title="Les premières ressources arrivent." action={{ href: "/inscription", label: "Créer mon compte" }}>Elles apparaîtront ici, avec leur aperçu.</Empty>}
    </div>
  );
}
