import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { courseExample, resourceExample } from "@/features/admin/import";
import { ImportForm } from "@/features/admin/import-form";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/services/auth";
import { must } from "@/services/db";

export const metadata: Metadata = { title: "Importer" };

export default async function ImportPage() {
  await requireAdmin();
  const db = await createClient();
  const [products, categories] = await Promise.all([db.from("products").select("slug, name").order("name"), db.from("resource_categories").select("slug, name").order("position")]);
  const examples = [["Exemple de formation", courseExample], ["Exemple de ressource", resourceExample]];
  return (
    <>
      <PageHeader title="Importer">Créez des formations et des ressources à partir de fichiers Markdown, avec un aperçu avant l&apos;enregistrement.</PageHeader>
      <ImportForm />
      <section className="mt-12 space-y-4">
        <h2 className="title-sm">Format des fichiers</h2>
        <p className="max-w-3xl text-ink-2">Un fichier par formation ou par ressource. Dans une formation, <code>#</code> ouvre un module et <code>##</code> un chapitre. Une formation longue peut être répartie en plusieurs fichiers portant le même titre : les modules s&apos;ajoutent à la suite.</p>
        {examples.map(([title, text]) => <details key={title} className="card p-6"><summary className="font-medium">{title}</summary><pre tabIndex={0} className="mt-4 overflow-x-auto rounded-2xl bg-bg p-4 text-sm leading-relaxed">{text}</pre></details>)}
        <details className="card p-6"><summary className="font-medium">Valeurs possibles</summary><dl className="mt-4 space-y-4 text-ink-2">
          <div><dt className="font-medium text-ink">acces</dt><dd>public, membres, acheteurs</dd></div>
          <div><dt className="font-medium text-ink">droit</dt><dd>{must(products).map((p) => `${p.slug} (${p.name})`).join(", ")}</dd></div>
          <div><dt className="font-medium text-ink">categorie d&apos;une ressource</dt><dd>{must(categories).map((c) => `${c.slug} (${c.name})`).join(", ")}</dd></div>
          <div><dt className="font-medium text-ink">niveau</dt><dd>debutant, intermediaire, avance</dd></div>
        </dl></details>
      </section>
    </>
  );
}
