import Link from "next/link";

export function Pagination({ page, hasNext, href }: { page: number; hasNext: boolean; href: (page: number) => string }) {
  if (page === 1 && !hasNext) return null;
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-between">
      {page > 1 ? <Link href={href(page - 1)} className="btn btn-ghost btn-sm">Précédent</Link> : <span />}
      <span className="text-sm text-ink-3">Page {page}</span>
      {hasNext ? <Link href={href(page + 1)} className="btn btn-ghost btn-sm">Suivant</Link> : <span />}
    </nav>
  );
}

export const pageOf = (raw: unknown) => Math.min(10000, Math.max(1, Number.parseInt(String(raw ?? "1"), 10) || 1));
