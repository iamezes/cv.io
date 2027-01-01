const labels = {
  pending: ["En attente", "badge-warn"], paid: ["Payée", "badge-accent"], failed: ["Échouée", "badge-danger"], expired: ["Expirée", ""], refunded: ["Remboursée", "badge-danger"],
} as const;

export const orderStatuses = Object.entries(labels).map(([value, [label]]) => ({ value, label }));
export function OrderStatus({ status }: { status: keyof typeof labels }) {
  return <span className={`badge ${labels[status][1]}`}>{labels[status][0]}</span>;
}
