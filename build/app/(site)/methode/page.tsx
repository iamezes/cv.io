import type { Metadata } from "next";
import Link from "next/link";
import { MethodSteps } from "@/features/site/method";
import { Markdown } from "@/components/markdown";
import { getSettings } from "@/services/content";

export const metadata: Metadata = { title: "La méthode", description: "Le business d'abord, les outils après : la méthode BUILD en quatre étapes." };

export default async function Method() {
  const { methode } = await getSettings();
  return (
    <div className="wrap pt-24 sm:pt-32">
      <div className="mx-auto mb-16 max-w-3xl text-center">
        <h1 className="title-lg">Le business d&apos;abord, <span className="shine">les outils après.</span></h1>
        <p className="mt-6 text-lg text-ink-2">Les outils changent chaque semaine. Un problème bien choisi, une offre claire et une livraison qui se répète restent.</p>
      </div>
      <h2 className="sr-only">Les quatre étapes</h2>
      <MethodSteps />
      {methode && <div className="mx-auto mt-20 max-w-3xl"><Markdown>{methode}</Markdown></div>}
      <div className="card mx-auto mt-16 max-w-3xl p-8">
        <h2 className="title-sm">Ce que BUILD ne promet pas</h2>
        <p className="mt-3 text-ink-2">BUILD ne garantit ni clients, ni chiffre d&apos;affaires. Tu reçois un cadre, des méthodes et des ressources. Le marché, la vente, la livraison et ton travail restent déterminants.</p>
        <Link href="/formations" className="btn btn-primary mt-6">Voir les formations</Link>
      </div>
    </div>
  );
}
