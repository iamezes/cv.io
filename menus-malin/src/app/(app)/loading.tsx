export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">Chargement…</span>
      <div className="skeleton h-9 w-56" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="skeleton h-36" />
        <div className="skeleton h-36" />
        <div className="skeleton h-36" />
      </div>
      <div className="skeleton h-64" />
    </div>
  );
}
