"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Empty } from "@/components/ui";
import { plural } from "@/lib/utils";
import type { Resource } from "@/services/content";
import { ResourceCard } from "./resource-card";
import { FavoriteButton } from "./favorite-button";
import { filterResources, type Filters } from "./filter";

type Props = {
  resources: (Resource & { accessible?: boolean })[];
  categories: { slug: string; name: string }[];
  favorites?: string[];
  base: string;
  initialCategory?: string;
};

export function Library({ resources, categories, favorites, base, initialCategory = "" }: Props) {
  const [filters, setFilters] = useState<Filters>({ q: "", category: initialCategory, difficulty: "", access: "", sort: "recent" });
  const deferred = useDeferredValue(filters);
  const shown = useMemo(() => filterResources(resources, deferred), [resources, deferred]);
  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));
  const used = categories.filter((c) => resources.some((r) => r.resource_categories.slug === c.slug) || c.slug === filters.category);

  return (
    <div>
      <div role="search" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search size={18} aria-hidden className="absolute top-[15px] left-4 text-ink-3" />
          <input type="search" aria-label="Rechercher une ressource" placeholder="Rechercher un nom, un tag…" value={filters.q} onChange={(e) => set({ q: e.target.value })} className="field pl-11" />
        </div>
        <select aria-label="Niveau" value={filters.difficulty} onChange={(e) => set({ difficulty: e.target.value })} className="field">
          <option value="">Tous les niveaux</option><option value="debutant">Débutant</option><option value="intermediaire">Intermédiaire</option><option value="avance">Avancé</option>
        </select>
        {favorites ? (
          <select aria-label="Accès" value={filters.access} onChange={(e) => set({ access: e.target.value })} className="field">
            <option value="">Tous les accès</option><option value="open">Accessibles</option><option value="locked">Verrouillées</option>
          </select>
        ) : <span className="hidden lg:block" />}
        <select aria-label="Trier" value={filters.sort} onChange={(e) => set({ sort: e.target.value as Filters["sort"] })} className="field">
          <option value="recent">Plus récentes</option><option value="name">Nom, A à Z</option><option value="difficulty">Niveau croissant</option>
        </select>
      </div>
      {used.length > 1 && (
        <div role="group" aria-label="Catégories" className="mb-8 flex flex-wrap gap-2">
          {[{ slug: "", name: "Toutes" }, ...used].map((c) => (
            <button key={c.slug} type="button" aria-pressed={filters.category === c.slug} onClick={() => set({ category: c.slug })} className={`btn btn-sm min-h-10 ${filters.category === c.slug ? "btn-accent" : "btn-ghost"}`}>{c.name}</button>
          ))}
        </div>
      )}
      <h2 className="sr-only">Résultats</h2>
      <p role="status" className="mb-4 text-sm text-ink-3">{plural(shown.length, "ressource")}</p>
      {shown.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((r) => (
            <ResourceCard key={r.id} resource={r} base={base} locked={r.accessible === undefined ? undefined : !r.accessible}
              action={favorites && <FavoriteButton id={r.id} name={r.name} favorite={favorites.includes(r.id)} />} />
          ))}
        </div>
      ) : <Empty title="Aucune ressource ne correspond.">Essaie un autre mot ou retire un filtre.</Empty>}
    </div>
  );
}
