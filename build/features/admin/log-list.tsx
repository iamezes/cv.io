import { formatDate } from "@/lib/utils";

const verbs: Record<string, string> = {
  insert: "Création", update: "Modification", delete: "Suppression", "role.changed": "Changement de rôle", "access.granted": "Accès accordé", "access.revoked": "Accès révoqué",
  "lesson.completed": "Chapitre terminé", "resource.viewed": "Ressource consultée", "resource.downloaded": "Ressource téléchargée", "document.downloaded": "Document téléchargé",
  "order.paid": "Paiement confirmé", "order.refunded": "Remboursement", "order.partially_refunded": "Remboursement partiel",
  "dispute.open": "Litige ouvert", "dispute.won": "Litige gagné", "dispute.lost": "Litige perdu", "account.deleted": "Suppression",
};
const nouns: Record<string, string> = {
  products: "droit d'accès", offers: "offre", offer_products: "contenu d'offre", courses: "formation", course_modules: "module", lessons: "chapitre", lesson_contents: "contenu de chapitre",
  lesson_documents: "document", resource_categories: "catégorie", resources: "ressource", resource_contents: "contenu de ressource", faqs: "question", testimonials: "témoignage",
  showcases: "réalisation", site_settings: "texte du site", profiles: "compte", user_entitlements: "compte", orders: "commande",
};
type Log = { id: number; action: string; entity_type: string; label: string; metadata: unknown; created_at: string; profiles: { email: string } | null };

function detail(meta: unknown) {
  const m = meta as Record<string, unknown>;
  if (m?.vers) return `${m.de} → ${m.vers}`;
  if (m?.acces) return String(m.acces);
  if (Array.isArray(m?.champs)) return m.champs.join(", ");
  return "";
}

export function LogList({ logs }: { logs: Log[] }) {
  if (!logs.length) return <p className="py-6 text-ink-2">Aucune activité pour l&apos;instant.</p>;
  return (
    <ul className="divide-y divide-line">
      {logs.map((l) => (
        <li key={l.id} className="flex flex-wrap justify-between gap-x-5 gap-y-1 py-3.5">
          <div className="min-w-0"><p>{verbs[l.action] ?? l.action}{["insert", "update", "delete"].includes(l.action) && ` : ${nouns[l.entity_type] ?? l.entity_type}`} <span className="text-ink-2">{l.label}</span></p>{detail(l.metadata) && <p className="text-sm text-ink-3">{detail(l.metadata)}</p>}</div>
          <p className="text-sm text-ink-3">{l.profiles?.email ?? "système"}, {formatDate(l.created_at, true)}</p>
        </li>
      ))}
    </ul>
  );
}
