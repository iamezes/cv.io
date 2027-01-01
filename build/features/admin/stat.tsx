export function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return <div className="card rounded-[22px]! p-5"><p className="text-sm text-ink-2">{label}</p><p className="mt-2 font-display text-3xl font-bold tracking-tight">{value}</p>{note && <p className="mt-1 text-sm text-ink-3">{note}</p>}</div>;
}
