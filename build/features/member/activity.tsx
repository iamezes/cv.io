import { formatDate } from "@/lib/utils";

const actions: Record<string, string> = {
  "lesson.completed": "Chapitre terminé", "resource.viewed": "Ressource consultée", "resource.downloaded": "Ressource téléchargée",
  "document.downloaded": "Document téléchargé", "order.paid": "Achat confirmé", "order.refunded": "Achat remboursé", "order.partially_refunded": "Remboursement partiel",
  "dispute.open": "Paiement contesté", "dispute.won": "Contestation close, accès rétabli", "dispute.lost": "Contestation close, accès retiré",
};

export function ActivityList({ items }: { items: { id: number; action: string; label: string; created_at: string }[] }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((a) => (
        <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3.5">
          <span className="min-w-0"><span className="text-ink-2">{actions[a.action] ?? a.action} : </span>{a.label}</span>
          <time dateTime={a.created_at} className="text-sm text-ink-3">{formatDate(a.created_at, true)}</time>
        </li>
      ))}
    </ul>
  );
}
