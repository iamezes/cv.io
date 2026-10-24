import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { billingPlans, households, invoices } from "@/db/schema";
import {
  constructWebhookEvent,
  createCheckoutSession,
  grantManualPremium,
  handleStripeEvent,
  revokeManualPremium,
  updatePremiumPrice,
} from "@/lib/server/services/billing";
import { getEntitlements } from "@/lib/server/services/entitlements";
import { db, makeHousehold, resetDatabase } from "./helpers";

const SECRET = "whsec_test_secret";

function subscriptionObject(householdId: string, status: string, periodEnd = Math.floor(Date.now() / 1000) + 30 * 86400) {
  return {
    id: "sub_123",
    object: "subscription",
    customer: "cus_123",
    status,
    cancel_at_period_end: false,
    metadata: { householdId },
    items: { object: "list", data: [{ id: "si_1", current_period_end: periodEnd, price: { id: "price_123" } }] },
  } as unknown as Stripe.Subscription;
}

function signedEvent(id: string, type: string, object: unknown): Stripe.Event {
  const payload = JSON.stringify({ id, object: "event", type, created: Math.floor(Date.now() / 1000), data: { object } });
  const header = Stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET });
  return constructWebhookEvent(payload, header);
}

describe("abonnements Stripe", () => {
  beforeEach(async () => {
    await resetDatabase();
    process.env.STRIPE_WEBHOOK_SECRET = SECRET;
    delete process.env.STRIPE_SECRET_KEY;
  });
  afterEach(() => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
  });

  it("refuse un webhook dont la signature est invalide", () => {
    const payload = JSON.stringify({ id: "evt_x", type: "customer.subscription.updated", data: { object: {} } });
    expect(() => constructWebhookEvent(payload, "t=1,v1=faux")).toThrow();
    expect(() => constructWebhookEvent(payload, null)).toThrow();
  });

  it("active puis retire Premium selon les événements d'abonnement, de façon idempotente", async () => {
    const ctx = await makeHousehold("Abonné");
    expect((await getEntitlements(db(), ctx.householdId)).premium).toBe(false);

    const created = signedEvent("evt_1", "customer.subscription.created", subscriptionObject(ctx.householdId, "active"));
    expect(await handleStripeEvent(db(), created)).toBe("processed");
    expect(await handleStripeEvent(db(), created)).toBe("duplicate");
    const ent = await getEntitlements(db(), ctx.householdId);
    expect(ent.premium).toBe(true);
    expect(ent.plansPerMonth).toBeNull();
    expect(ent.maxMembers).toBe(8);
    const h = await db().query.households.findFirst({ where: eq(households.id, ctx.householdId) });
    expect(h?.stripeCustomerId).toBe("cus_123");

    // Un événement ultérieur sans metadata est rattaché via le client Stripe.
    const sub = subscriptionObject(ctx.householdId, "canceled");
    sub.metadata = {};
    await handleStripeEvent(db(), signedEvent("evt_2", "customer.subscription.deleted", sub));
    expect((await getEntitlements(db(), ctx.householdId)).premium).toBe(false);
  });

  it("checkout.session.completed récupère l'abonnement et enregistre les factures", async () => {
    const ctx = await makeHousehold("Checkout");
    const session = { id: "cs_1", object: "checkout.session", mode: "subscription", customer: "cus_123", subscription: "sub_123", client_reference_id: ctx.householdId, metadata: {} };
    await handleStripeEvent(db(), signedEvent("evt_3", "checkout.session.completed", session), {
      retrieveSubscription: async () => subscriptionObject(ctx.householdId, "active"),
    });
    expect((await getEntitlements(db(), ctx.householdId)).premium).toBe(true);

    const invoice = { id: "in_1", object: "invoice", customer: "cus_123", number: "MM-0001", amount_paid: 599, currency: "eur", status: "paid", hosted_invoice_url: "https://invoice.stripe.com/i/test", invoice_pdf: null, period_start: 1, period_end: 2, created: Math.floor(Date.now() / 1000) };
    await handleStripeEvent(db(), signedEvent("evt_4", "invoice.paid", invoice));
    const rows = await db().select().from(invoices).where(eq(invoices.householdId, ctx.householdId));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ amountPaidCents: 599, number: "MM-0001" });
  });

  it("un abonnement impayé (unpaid) ou expiré ne donne pas accès à Premium", async () => {
    const ctx = await makeHousehold("Impayé");
    await handleStripeEvent(db(), signedEvent("evt_5", "customer.subscription.updated", subscriptionObject(ctx.householdId, "unpaid")));
    expect((await getEntitlements(db(), ctx.householdId)).premium).toBe(false);
    const old = Math.floor(Date.now() / 1000) - 10 * 86400;
    await handleStripeEvent(db(), signedEvent("evt_6", "customer.subscription.updated", subscriptionObject(ctx.householdId, "active", old)));
    expect((await getEntitlements(db(), ctx.householdId)).premium).toBe(false);
  });

  it("sans clés Stripe, aucun paiement n'est simulé et le tarif reste modifiable", async () => {
    const ctx = await makeHousehold("Sans Stripe");
    await expect(createCheckoutSession(ctx, ctx.email)).rejects.toMatchObject({ code: "unavailable" });
    await updatePremiumPrice(db(), 699);
    const plan = await db().query.billingPlans.findFirst({ where: eq(billingPlans.id, "premium") });
    expect(plan).toMatchObject({ priceCents: 699, stripePriceId: null });
    await updatePremiumPrice(db(), 599);
    await expect(updatePremiumPrice(db(), 10)).rejects.toThrow();
  });

  it("un administrateur peut offrir puis retirer un accès Premium", async () => {
    const ctx = await makeHousehold("Offert");
    await grantManualPremium(db(), ctx.householdId, new Date(Date.now() + 86400_000));
    expect((await getEntitlements(db(), ctx.householdId)).premium).toBe(true);
    await revokeManualPremium(db(), ctx.householdId);
    expect((await getEntitlements(db(), ctx.householdId)).premium).toBe(false);
  });
});
