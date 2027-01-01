import { PageHeader } from "@/components/ui";
import { getCategories, getResources } from "@/services/content";
import { getAccess, getFavoriteIds } from "@/services/member";
import { Library } from "./library";

export async function MemberLibrary({ title, intro, category }: { title: string; intro?: string; category?: string }) {
  const [resources, categories, favorites, can] = await Promise.all([getResources(), getCategories(), getFavoriteIds(), getAccess()]);
  return (
    <>
      <PageHeader title={title}>{intro}</PageHeader>
      <Library key={category} resources={resources.map((r) => ({ ...r, accessible: can(r) }))} categories={categories} favorites={favorites} base="/espace/bibliotheque" initialCategory={category} />
    </>
  );
}
