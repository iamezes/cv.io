import type { Metadata } from "next";
import { Empty, PageHeader } from "@/components/ui";
import { Library } from "@/features/library/library";
import { getCategories, getResources } from "@/services/content";
import { getAccess, getFavoriteIds } from "@/services/member";

export const metadata: Metadata = { title: "Favoris" };

export default async function Favorites() {
  const [resources, categories, favorites, can] = await Promise.all([getResources(), getCategories(), getFavoriteIds(), getAccess()]);
  const mine = resources.filter((r) => favorites.includes(r.id)).map((r) => ({ ...r, accessible: can(r) }));
  return <><PageHeader title="Favoris" />{mine.length ? <Library resources={mine} categories={categories} favorites={favorites} base="/espace/bibliotheque" /> : <Empty title="Aucun favori pour l'instant." action={{ href: "/espace/bibliotheque", label: "Ouvrir la bibliothèque" }}>Touche l&apos;étoile d&apos;une ressource pour la retrouver ici.</Empty>}</>;
}
