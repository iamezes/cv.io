import type { ReactNode } from "react";
import { Search } from "lucide-react";

export function SearchForm({ q, placeholder, children }: { q: string; placeholder: string; children?: ReactNode }) {
  return (
    <form role="search" className="mb-5 flex flex-wrap gap-3">
      <div className="relative min-w-56 flex-1"><Search size={18} aria-hidden className="absolute top-[15px] left-4 text-ink-3" /><input type="search" name="q" defaultValue={q} placeholder={placeholder} aria-label={placeholder} className="field pl-11" /></div>
      {children}
      <button className="btn btn-ghost min-h-12">Rechercher</button>
    </form>
  );
}
