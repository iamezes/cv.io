import { and, desc, eq } from "drizzle-orm";
import Stripe from "stripe";
import type { Database } from "@/db";
import { billingPlans, households, invoices, stripeEvents, subscriptions } from "@/db/schema";
import { type HouseholdCtx, assertRole } from "../access";
import { appUrl } from "../email";
import { PREMIUM_PLAN_ID } from "../entitlements-config";
import { AppError } from "../errors";
import { subscriptionGrantsPremium } from "./entitlements";

/**
 * Intégration Stripe. Aucun paiement n'est simulé : sans clés Stripe, les boutons
 * d'abonnement sont désactivés et l'application reste pleinement utilisable en gratuit.
 */
export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function webhookConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

let client: Stripe | null = null;
export function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new AppError("Le paiement en ligne n'est pas encore configuré sur ce serveur.", "unavailable");
  }
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY, { appInfo: { name: "Menus Malin" } });
  return client;
}

export async function getPremiumPlan(db: Database) {
  const plan = await db.query.billingPlans.findFirst({ where: eq(billingPlans.id, PREMIUM_PLAN_ID) });
  if (!plan) throw new AppError("Offre Premium non configurée (lancez le chargement du catalogue).", "unavailable");
  return plan;
}

/** Crée au besoin le produit et le prix Stripe correspondant au tarif courant. */
export async function ensureStripePrice(db: Database, stripe = getStripe()): Promise<string> {
  const plan = await getPremiumPlan(db);
  if (plan.stripePriceId) return plan.stripePriceId;
  let productId = plan.stripeProductId;
  if (!productId) {
    const product = await stripe.products.create({ name: `Menus Malin ${plan.name}`, metadata: { plan: plan.id } });
    productId = product.id;
  }
  const price = await stripe.prices.create({
    product: productId,
    currency: plan.currency,
    unit_amount: plan.priceCents,
    recurring: { interval: plan.interval },
    metadata: { plan: plan.id },
  });
  await db.update(billingPlans).set({ stripeProductId: productId, stripePriceId: price.id }).where(eq(billingPlans.id, plan.id));
  return price.id;
}

/**
 * Modifie le tarif Premium (administration). Les prix Stripe étant immuables, un nouveau
 * prix est créé ; les abonnés existants conservent leur tarif jusqu'à migration manuelle.
 */
export async function updatePremiumPrice(db: Database, priceCents: number): Promise<void> {
  if (!Number.isInteger(priceCents) || priceCents < 50 || priceCents > 100_00) throw new AppError("Tarif invalide (entre 0,50 € et 100 €).");
  await db.update(billingPlans).set({ priceCents, stripePriceId: null }).where(eq(billingPlans.id, PREMIUM_PLAN_ID));
  if (stripeConfigured()) await ensureStripePrice(db);
}

async function ensureCustomer(ctx: HouseholdCtx, email: string, stripe: Stripe): Promise<string> {
  const h = await ctx.db.query.households.findFirst({ where: eq(households.id, ctx.householdId) });
  if (!h) throw new AppError("Foyer introuvable.", "not_found");
  if (h.stripeCustomerId) return h.stripeCustomerId;
  const customer = await stripe.customers.create({ email, name: h.name, metadata: { householdId: h.id } });
  await ctx.db.update(households).set({ stripeCustomerId: customer.id }).where(eq(households.id, h.id));
  return customer.id;
}

export async function createCheckoutSession(ctx: HouseholdCtx, email: string): Promise<string> {
  assertRole(ctx, "owner", "Seul le responsable du foyer peut gérer l'abonnement.");
  const stripe = getStripe();
  const sub = await ctx.db.query.subscriptions.findFirst({ where: eq(subscriptions.householdId, ctx.householdId) });
  if (subscriptionGrantsPremium(sub) && sub?.source === "stripe") {
    throw new AppError("Votre foyer est déjà abonné à Premium. Gérez l'abonnement depuis le portail.", "conflict");
  }
  const [priceId, customer] = await Promise.all([ensureStripePrice(ctx.db, stripe), ensureCustomer(ctx, email, stripe)]);
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: ctx.householdId,
    line_items: [{ price: priceId, quantity: 1 }],
    subscription_data: { metadata: { householdId: ctx.householdId } },
    metadata: { householdId: ctx.householdId },
    allow_promotion_codes: true,
    locale: "fr",
    success_url: appUrl("/abonnement?statut=succes"),
    cancel_url: appUrl("/abonnement?statut=annule"),
  });
  if (!session.url) throw new AppError("Stripe n'a pas renvoyé d'adresse de paiement.", "unavailable");
  return session.url;
}

export async function createPortalSession(ctx: HouseholdCtx): Promise<string> {
  assertRole(ctx, "owner", "Seul le responsable du foyer peut gérer l'abonnement.");
  const stripe = getStripe();
  const h = await ctx.db.query.households.findFirst({ where: eq(households.id, ctx.householdId) });
  if (!h?.stripeCustomerId) throw new AppError("Aucun abonnement Stripe n'est associé à ce foyer.", "not_found");
  const session = await stripe.billingPortal.sessions.create({ customer: h.stripeCustomerId, return_url: appUrl("/abonnement") });
  return session.url;
}

export async function listInvoices(ctx: HouseholdCtx) {
  assertRole(ctx, "owner");
  return ctx.db.select().from(invoices).where(eq(invoices.householdId, ctx.householdId)).orderBy(desc(invoices.createdAt)).limit(24);
}

/* ------------------------------------------------------------------ */
/* Webhooks                                                            */
/* ------------------------------------------------------------------ */

const idOf = (v: string | { id: string } | null | undefined): string | null => (v ? (typeof v === "string" ? v : v.id) : null);
const toDate = (s: number | null | undefined) => (s ? new Date(s * 1000) : null);

async function householdForCustomer(db: Database, customerId: string | null, metadataHouseholdId?: string | null): Promise<string | null> {
  if (metadataHouseholdId) {
    const h = await db.query.households.findFirst({ where: eq(households.id, metadataHouseholdId), columns: { id: true, stripeCustomerId: true } });
    if (h) {
      if (customerId && !h.stripeCustomerId) await db.update(households).set({ stripeCustomerId: customerId }).where(eq(households.id, h.id));
      return h.id;
    }
  }
  if (!customerId) return null;
  const h = await db.query.households.findFirst({ where: eq(households.stripeCustomerId, customerId), columns: { id: true } });
  return h?.id ?? null;
}

/** Enregistre l'état d'un abonnement Stripe (source de vérité des droits Premium). */
export async function syncSubscription(db: Database, sub: Stripe.Subscription): Promise<void> {
  const customerId = idOf(sub.customer);
  const householdId = await householdForCustomer(db, customerId, sub.metadata?.householdId);
  if (!householdId) return;
  const item = sub.items?.data?.[0];
  const periodEnd = (item as { current_period_end?: number } | undefined)?.current_period_end;
  const values = {
    householdId,
    stripeSubscriptionId: sub.id,
    stripeCustomerId: customerId,
    status: sub.status,
    stripePriceId: item?.price?.id ?? null,
    currentPeriodEnd: toDate(periodEnd),
    cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
    source: "stripe" as const,
  };
  await db.insert(subscriptions).values(values).onConflictDoUpdate({ target: subscriptions.householdId, set: values });
}

async function syncInvoice(db: Database, inv: Stripe.Invoice): Promise<void> {
  const householdId = await householdForCustomer(db, idOf(inv.customer));
  if (!householdId || !inv.id) return;
  const values = {
    id: inv.id,
    householdId,
    number: inv.number ?? null,
    amountPaidCents: inv.amount_paid ?? 0,
    currency: inv.currency,
    status: inv.status ?? "draft",
    hostedInvoiceUrl: inv.hosted_invoice_url ?? null,
    invoicePdf: inv.invoice_pdf ?? null,
    periodStart: toDate(inv.period_start),
    periodEnd: toDate(inv.period_end),
    createdAt: toDate(inv.created) ?? new Date(),
  };
  const { id: _id, householdId: _h, ...update } = values;
  await db.insert(invoices).values(values).onConflictDoUpdate({ target: invoices.id, set: update });
}

export interface WebhookDeps {
  retrieveSubscription?: (id: string) => Promise<Stripe.Subscription>;
}

/** Traite un événement Stripe vérifié. Idempotent : un même événement n'est traité qu'une fois. */
export async function handleStripeEvent(db: Database, event: Stripe.Event, deps: WebhookDeps = {}): Promise<"processed" | "duplicate" | "ignored"> {
  const inserted = await db.insert(stripeEvents).values({ id: event.id, type: event.type }).onConflictDoNothing().returning({ id: stripeEvents.id });
  if (inserted.length === 0) return "duplicate";

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.mode !== "subscription") return "ignored";
        const householdId = await householdForCustomer(db, idOf(session.customer), session.client_reference_id ?? session.metadata?.householdId);
        const subId = idOf(session.subscription);
        if (householdId && subId) {
          const retrieve = deps.retrieveSubscription ?? ((id: string) => getStripe().subscriptions.retrieve(id));
          await syncSubscription(db, await retrieve(subId));
        }
        return "processed";
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
      case "customer.subscription.paused":
      case "customer.subscription.resumed":
        await syncSubscription(db, event.data.object);
        return "processed";
      case "invoice.paid":
      case "invoice.payment_failed":
      case "invoice.finalized":
      case "invoice.voided":
        await syncInvoice(db, event.data.object);
        return "processed";
      default:
        return "ignored";
    }
  } catch (err) {
    // En cas d'échec, on libère l'événement pour que Stripe puisse le renvoyer.
    await db.delete(stripeEvents).where(eq(stripeEvents.id, event.id));
    throw err;
  }
}

export function constructWebhookEvent(payload: string, signature: string | null): Stripe.Event {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new AppError("STRIPE_WEBHOOK_SECRET n'est pas configuré.", "unavailable");
  if (!signature) throw new AppError("Signature Stripe absente.");
  return Stripe.webhooks.constructEvent(payload, signature, secret);
}

/* ------------------------------------------------------------------ */
/* Administration                                                      */
/* ------------------------------------------------------------------ */

/** Accès Premium offert par un administrateur (geste commercial) : aucun paiement n'est simulé. */
export async function grantManualPremium(db: Database, householdId: string, until: Date | null): Promise<void> {
  const existing = await db.query.subscriptions.findFirst({ where: eq(subscriptions.householdId, householdId) });
  if (existing?.source === "stripe" && subscriptionGrantsPremium(existing)) {
    throw new AppError("Ce foyer a déjà un abonnement Stripe actif.", "conflict");
  }
  const values = {
    householdId,
    status: "active",
    source: "manual" as const,
    currentPeriodEnd: until,
    stripeSubscriptionId: null,
    cancelAtPeriodEnd: false,
  };
  await db.insert(subscriptions).values(values).onConflictDoUpdate({ target: subscriptions.householdId, set: values });
}

export async function revokeManualPremium(db: Database, householdId: string): Promise<void> {
  await db.delete(subscriptions).where(and(eq(subscriptions.householdId, householdId), eq(subscriptions.source, "manual")));
}
