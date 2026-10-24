import { CheckoutButton, PortalButton } from "@/components/BillingButtons";
import { Badge, Notice, PageHeader } from "@/components/ui";
import { getDb } from "@/db";
import { households } from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatEuros } from "@/lib/domain/basket";
import { FREE_FEATURES, PREMIUM_FEATURES } from "@/lib/server/entitlements-config";
import { getPremiumPlan, listInvoices, stripeConfigured } from "@/lib/server/services/billing";
import { getEntitlements } from "@/lib/server/services/entitlements";
import { requireHouseholdCtx } from "@/lib/server/session";

export const metadata = { title: "Abonnement" };

const STATUS_LABELS: Record<string, string> = {
  active: "Actif",
  trialing: "Période d'essai",
  past_due: "Paiement en retard",
  canceled: "Résilié",
  unpaid: "Impayé",
  incomplete: "Paiement incomplet",
  incomplete_expired: "Paiement expiré",
  paused: "En pause",
};

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const ctx = await requireHouseholdCtx();
  const { statut } = await searchParams;
  const db = getDb();
  const [ent, plan, household] = await Promise.all([getEntitlements(db, ctx.householdId), getPremiumPlan(db), db.query.households.findFirst({ where: eq(households.id, ctx.householdId) })]);
  const isOwner = ctx.role === "owner";
  const invoices = isOwner ? await listInvoices(ctx) : [];
  const sub = ent.subscription;
  const configured = stripeConfigured();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Abonnement" subtitle="L'abonnement s'applique à tout le foyer." />

      {statut === "succes" ? (
        <Notice tone="success" title="Merci !">
          Votre paiement a été accepté par Stripe. L'accès Premium s'active dès la confirmation reçue (quelques secondes). Rechargez la page si besoin.
        </Notice>
      ) : null}
      {statut === "annule" ? <Notice>Le paiement a été annulé : aucun montant n'a été débité.</Notice> : null}
      {!configured ? (
        <Notice tone="warning" title="Paiement en ligne non configuré">
          Les clés Stripe ne sont pas encore renseignées sur ce serveur. Aucun paiement n'est simulé : l'offre gratuite reste pleinement utilisable.
        </Notice>
      ) : null}

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Offre actuelle</h2>
            <p className="mt-1 text-2xl font-extrabold">{ent.premium ? "Premium" : "Gratuite"}</p>
          </div>
          {sub ? <Badge tone={ent.premium ? "herb" : "honey"}>{sub.source === "manual" ? "Accès offert" : (STATUS_LABELS[sub.status] ?? sub.status)}</Badge> : null}
        </div>
        {sub?.currentPeriodEnd && ent.premium ? (
          <p className="mt-2 text-sm text-ink-soft">
            {sub.cancelAtPeriodEnd ? "Se termine le " : sub.source === "manual" ? "Jusqu'au " : "Prochain renouvellement le "}
            {sub.currentPeriodEnd.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}.
          </p>
        ) : null}
        {sub?.status === "past_due" ? (
          <p className="mt-2 text-sm text-honey">Le dernier paiement a échoué. Mettez à jour votre moyen de paiement pour conserver Premium.</p>
        ) : null}
        {!ent.premium && ent.plansPerMonth !== null ? (
          <p className="mt-2 text-sm text-ink-soft">
            Ce mois-ci : {ent.plansThisMonth} / {ent.plansPerMonth} plannings générés.
          </p>
        ) : null}
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="card">
          <h2 className="text-lg font-bold">Gratuit</h2>
          <p className="text-2xl font-extrabold">0 €</p>
          <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
            {FREE_FEATURES.map((f) => (
              <li key={f}>✓ {f}</li>
            ))}
          </ul>
        </section>
        <section className="card border-brand ring-2 ring-brand/15">
          <h2 className="text-lg font-bold">Premium</h2>
          <p className="text-2xl font-extrabold">
            {formatEuros(plan.priceCents)} <span className="text-base font-semibold text-muted">/ mois, TTC</span>
          </p>
          <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
            {PREMIUM_FEATURES.map((f) => (
              <li key={f}>✓ {f}</li>
            ))}
          </ul>
          <div className="mt-5">
            {!isOwner ? (
              <p className="text-sm text-muted">Seul le responsable du foyer peut gérer l'abonnement.</p>
            ) : !configured ? (
              <button type="button" className="btn-primary w-full" disabled aria-describedby="stripe-off">
                S'abonner
              </button>
            ) : ent.premium && sub?.source === "stripe" ? (
              <PortalButton />
            ) : (
              <CheckoutButton label={`S'abonner pour ${formatEuros(plan.priceCents)} / mois`} />
            )}
            {isOwner && !configured ? (
              <p id="stripe-off" className="hint">
                Disponible dès que le paiement Stripe est configuré.
              </p>
            ) : null}
            {isOwner && configured && household?.stripeCustomerId && !(ent.premium && sub?.source === "stripe") ? (
              <div className="mt-2">
                <PortalButton />
              </div>
            ) : null}
            <p className="mt-3 text-xs text-muted">Paiement sécurisé par Stripe. Résiliable à tout moment depuis le portail, sans engagement.</p>
          </div>
        </section>
      </div>

      {isOwner ? (
        <section className="card">
          <h2 className="mb-3 text-lg font-bold">Factures</h2>
          {invoices.length === 0 ? (
            <p className="text-sm text-muted">Aucune facture pour l'instant.</p>
          ) : (
            <ul className="divide-y divide-line">
              {invoices.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span>
                    {i.createdAt.toLocaleDateString("fr-FR")} · {i.number ?? i.id}
                  </span>
                  <span className="font-semibold tabular-nums">{formatEuros(i.amountPaidCents)}</span>
                  <Badge tone={i.status === "paid" ? "herb" : "honey"}>{i.status === "paid" ? "Payée" : i.status}</Badge>
                  {i.hostedInvoiceUrl ? (
                    <a href={i.hostedInvoiceUrl} className="font-semibold text-brand underline" target="_blank" rel="noreferrer">
                      Voir la facture
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
