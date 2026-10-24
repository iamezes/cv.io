"use client";

import { Search } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";

export interface PickerIngredient {
  id: string;
  name: string;
  synonyms: string[];
  units: string[];
  baseUnit: string;
  aisle: string;
  pieceName: string | null;
  shelfLifeDays: number | null;
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/œ/g, "oe");

/** Champ de recherche d'aliment accessible (motif ARIA « combobox » avec liste). */
export function IngredientPicker({
  ingredients,
  name = "ingredientId",
  label = "Aliment",
  onSelect,
  required = true,
  defaultValue,
  placeholder = "Ex. riz, tomates, œufs…",
}: {
  ingredients: PickerIngredient[];
  name?: string;
  label?: string;
  onSelect?: (ingredient: PickerIngredient | null) => void;
  required?: boolean;
  defaultValue?: string;
  placeholder?: string;
}) {
  const id = useId();
  const listId = `${id}-liste`;
  const initial = ingredients.find((i) => i.id === defaultValue) ?? null;
  const [query, setQuery] = useState(initial?.name ?? "");
  const [selected, setSelected] = useState<PickerIngredient | null>(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return ingredients.slice(0, 8);
    return ingredients
      .map((i) => {
        const names = [i.name, ...i.synonyms].map(normalize);
        const score = names.some((n) => n.startsWith(q)) ? 0 : names.some((n) => n.split(/[\s'(-]/).some((w) => w.startsWith(q))) ? 1 : names.some((n) => n.includes(q)) ? 2 : 9;
        return { i, score };
      })
      .filter((r) => r.score < 9)
      .sort((a, b) => a.score - b.score || a.i.name.localeCompare(b.i.name, "fr"))
      .slice(0, 8)
      .map((r) => r.i);
  }, [query, ingredients]);

  function choose(ing: PickerIngredient) {
    setSelected(ing);
    setQuery(ing.name);
    setOpen(false);
    onSelect?.(ing);
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && results[active] ? `${listId}-${results[active].id}` : undefined}
          autoComplete="off"
          className="field pl-9"
          placeholder={placeholder}
          value={query}
          required={required}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
            if (selected && e.target.value !== selected.name) {
              setSelected(null);
              onSelect?.(null);
            }
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(results.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(0, a - 1));
            } else if (e.key === "Enter" && open && results[active]) {
              e.preventDefault();
              choose(results[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
        />
      </div>
      <input type="hidden" name={name} value={selected?.id ?? ""} />
      {open && results.length > 0 ? (
        <ul id={listId} role="listbox" aria-label="Suggestions" className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-line bg-white py-1 shadow-lg">
          {results.map((r, idx) => (
            <li
              key={r.id}
              id={`${listId}-${r.id}`}
              role="option"
              aria-selected={idx === active}
              className={`cursor-pointer px-3.5 py-2.5 text-base ${idx === active ? "bg-brand-soft text-brand-strong" : "text-ink"}`}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(r);
              }}
              onMouseEnter={() => setActive(idx)}
            >
              {r.name}
            </li>
          ))}
        </ul>
      ) : null}
      {open && query.trim() && results.length === 0 ? (
        <p className="hint" role="status">
          Aucun aliment ne correspond. Essayez un autre mot (ex. « pâtes » plutôt que « penne »).
        </p>
      ) : null}
    </div>
  );
}
