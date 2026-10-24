import { notFound } from "next/navigation";
import { DefaultPriceForm, ManualPremium, PremiumPriceForm, SettingsForm } from "@/components/AdminForms";
import { Badge, Notice, PageHeader } from "@/components/ui";
import { getDb } from "@/db";
import { adminStats, searchHouseholds } from "@/lib/server/services/admin";
import { getPremiumPlan, stripeConfigured, webhookConfigured } from "@/lib/server/services/billing";
import { loadIngredients } from "@/lib/server/services/catalog";
import { getSettings } from "@/lib/server/services/entitlements";
import { emailConfigured } from "@/lib/server/email";
import { requireUser } from "@/lib/server/session";
import { pickerIngredients } from "@/lib/server/view";

export const metadata = { title: "Administration" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  const db = getDb();
  const { q } = await searchParams;
  const [stats, plan, settings, households, ingredients] = await Promise.all([adminStats(db), getPremiumPlan(db), getSettings(db), searchHouseholds(db, q ?? ""), loadIngredients(db)]);

  return (
    <div className="space-y-6">
      <PageHeader title="Administration" />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Comptes", stats.users],
          ["Foyers", stats.households],
          ["Foyers Premium", `${stats.premiumHouseholds} (dont ${stats.manualPremium} offerts)`],
          ["Plannings ce mois", stats.plansThisMonth],
        ].map(([l, v]) => (
          <div key={String(l)} className="card">
            <p className="text-sm font-semibold text-muted">{l}</p>
            <p className="mt-1 text-2xl font-extrabold">{v}</p>
          </div>
        ))}
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">Intégrations</h2>
        <ul className="flex flex-wrap gap-2">
          <li>
            <Badge tone={stripeConfigured() ? "herb" : "honey"}>Stripe API : {stripeConfigured() ? "configurée" : "absente"}</Badge>
          </li>
          <li>
            <Badge tone={webhookConfigured() ? "herb" : "honey"}>Webhook Stripe : {webhookConfigured() ? "configuré" : "absent"}</Badge>
          </li>
          <li>
            <Badge tone={emailConfigured() ? "herb" : "honey"}>E-mails (SMTP) : {emailConfigured() ? "configurés" : "absents"}</Badge>
          </li>
          <li>
            <Badge tone="honey">Prix : estimations internes (pas de source en temps réel)</Badge>
          </li>
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-1 text-lg font-bold">Tarif Premium</h2>
          <p className="mb-3 text-sm text-ink-soft">
            Un nouveau prix Stripe est créé à chaque changement (les prix Stripe sont immuables). Les abonnés existants conservent leur tarif tant qu'ils ne sont pas migrés depuis Stripe.
          </p>
          <PremiumPriceForm priceCents={plan.priceCents} />
          <p className="mt-2 text-xs text-muted">Prix Stripe actuel : {plan.stripePriceId ?? "créé au premier paiement"}</p>
        </section>
        <section className="card">
          <h2 className="mb-3 text-lg font-bold">Limites des offres</h2>
          <SettingsForm settings={settings} />
        </section>
      </div>

      <section className="card">
        <h2 className="mb-1 text-lg font-bold">Estimations de prix par défaut</h2>
        <p className="mb-3 text-sm text-ink-soft">S'appliquent à tous les foyers qui n'ont pas saisi leur propre prix.</p>
        <DefaultPriceForm ingredients={pickerIngredients(ingredients)} />
      </section>

      <section className="card">
        <h2 className="mb-3 text-lg font-bold">Foyers</h2>
        <form className="mb-3 flex gap-2" role="search">
          <label htmlFor="q" className="sr-only">
            Rechercher un foyer ou un e-mail
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Nom du foyer ou e-mail" className="field max-w-sm" />
          <button className="btn-secondary">Rechercher</button>
        </form>
        <Notice>« Offrir Premium » accorde un accès gratuit (geste commercial) : aucun paiement n'est créé ni simulé.</Notice>
        <ul className="mt-3 divide-y divide-line">
          {households.map((h) => (
            <li key={h.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <span className="flex-1 font-semibold">{h.name}</span>
              <span className="text-sm text-muted">{h.createdAt.toLocaleDateString("fr-FR")}</span>
              {h.premium ? <Badge tone="herb">{h.subscription?.source === "manual" ? "Premium offert" : "Premium"}</Badge> : <Badge>Gratuit</Badge>}
              {h.subscription?.source !== "stripe" || !h.premium ? <ManualPremium householdId={h.id} manual={h.subscription?.source === "manual" && h.premium} /> : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
