export type Filters = { q: string; category: string; difficulty: string; access: string; sort: "recent" | "name" | "difficulty" };
type Item = {
  name: string; description: string; tags: string[]; difficulty: string; published_at: string | null; accessible?: boolean;
  resource_categories: { slug: string; name: string };
};

const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const rank = ["debutant", "intermediaire", "avance"];

/** Recherche insensible aux accents : tous les mots doivent être présents. */
export function filterResources<T extends Item>(items: T[], f: Filters): T[] {
  const words = normalize(f.q).split(/\s+/).filter(Boolean);
  return items
    .filter((r) => {
      const text = normalize([r.name, r.description, r.resource_categories.name, ...r.tags].join(" "));
      return words.every((w) => text.includes(w)) && (!f.category || r.resource_categories.slug === f.category) &&
        (!f.difficulty || r.difficulty === f.difficulty) && (!f.access || (f.access === "open") === !!r.accessible);
    })
    .sort((a, b) =>
      f.sort === "name" ? a.name.localeCompare(b.name, "fr")
      : f.sort === "difficulty" ? rank.indexOf(a.difficulty) - rank.indexOf(b.difficulty)
      : (b.published_at ?? "").localeCompare(a.published_at ?? ""));
}
