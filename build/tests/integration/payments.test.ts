import { beforeAll, expect, test } from "vitest";
import type Stripe from "stripe";
import { makeContent, makeUser, ok, service } from "../helpers";
import { createCheckout, handleStripeEvent } from "@/services/payments";

let c: Awaited<ReturnType<typeof makeContent>>;
let buyer: Awaited<ReturnType<typeof makeUser>>;
beforeAll(async () => {
  [c, buyer] = await Promise.all([makeContent(), makeUser()]);
});

const event = (type: string, object: object, id = `evt_${crypto.randomUUID()}`) => ({ id, type, data: { object } }) as unknown as Stripe.Event;

async function order(userId = buyer.id) {
  const session = `cs_${crypto.randomUUID()}`;
  const o = await ok(
    service
      .from("orders")
      .insert({ user_id: userId, email: "x@example.test", offer_id: c.offer.id, offer_name: c.offer.name, product_ids: [c.product.id], amount_cents: 9700, currency: "eur", stripe_session_id: session })
      .select()
      .single(),
  );
  const paid = { id: session, metadata: { order_id: o.id }, payment_status: "paid", payment_intent: `pi_${o.id}`, amount_total: 9700, currency: "eur" };
  return { o, paid };
}
const access = async () => (await ok(buyer.client.from("resource_contents").select("*").eq("resource_id", c.resource.id))).length;
const status = async (id: string) => (await ok(service.from("orders").select("status").eq("id", id).single())).status;

test("la session Checkout est valide selon stripe-mock et crée une commande au prix de la base", async () => {
  const result = await createCheckout(buyer, c.offer.slug);
  expect(result.error).toBeUndefined();
  expect(result.url).toMatch(/^https:/);
  const [o] = await ok(service.from("orders").select("*").eq("user_id", buyer.id));
  expect(o).toMatchObject({ status: "pending", amount_cents: 9700, product_ids: [c.product.id] });
  expect(o.stripe_session_id).toBeTruthy();
});

test("montant erroné ou paiement différé : aucun droit attribué", async () => {
  const { o, paid } = await order();
  await expect(handleStripeEvent(event("checkout.session.completed", { ...paid, amount_total: 100 }))).rejects.toThrow("amount_mismatch");
  await expect(handleStripeEvent(event("checkout.session.completed", { ...paid, id: "cs_autre" }))).rejects.toThrow("session_mismatch");
  expect(await handleStripeEvent(event("checkout.session.completed", { ...paid, payment_status: "unpaid" }))).toBe("awaiting_payment");
  expect(await status(o.id)).toBe("pending");
  expect(await access()).toBe(0);
  await handleStripeEvent(event("checkout.session.expired", { id: paid.id }));
  expect(await status(o.id)).toBe("expired");
});

test("paiement, rejeu, remboursement partiel puis total", async () => {
  const { o, paid } = await order();
  const e = event("checkout.session.completed", paid);
  // Livraisons simultanées du même événement : une seule est traitée.
  const results = await Promise.all([handleStripeEvent(e), handleStripeEvent(e), handleStripeEvent(e)]);
  expect(results.filter((r) => r === "fulfilled")).toHaveLength(1);
  expect(await handleStripeEvent(event("checkout.session.async_payment_succeeded", paid))).toBe("already_paid");
  expect(await status(o.id)).toBe("paid");
  expect(await access()).toBe(1);
  expect(await ok(service.from("payments").select("*").eq("order_id", o.id))).toHaveLength(1);
  expect((await createCheckout(buyer, c.offer.slug)).error).toMatch(/déjà accès/);

  await handleStripeEvent(event("charge.refunded", { payment_intent: paid.payment_intent, amount_refunded: 1000 }));
  expect(await access()).toBe(1);
  await handleStripeEvent(event("charge.refunded", { payment_intent: paid.payment_intent, amount_refunded: 9700 }));
  expect(await status(o.id)).toBe("refunded");
  expect(await access()).toBe(0);
  expect(await handleStripeEvent(event("checkout.session.completed", paid))).toBe("already_refunded");
  expect(await access()).toBe(0);
});

test("rembourser une commande ne retire pas un droit acquis par une autre", async () => {
  const a = await order(), b = await order();
  await handleStripeEvent(event("checkout.session.completed", a.paid));
  await handleStripeEvent(event("checkout.session.completed", b.paid));
  await handleStripeEvent(event("charge.refunded", { payment_intent: a.paid.payment_intent, amount_refunded: 9700 }));
  expect(await access()).toBe(1);
});

test("passer à l'offre supérieure ne facture que la différence", async () => {
  const user = await makeUser();
  const extra = await makeContent();
  const top = await ok(service.from("offers").insert({ slug: `top-${extra.s}`, name: "Top", price_cents: 26700, is_published: true }).select().single());
  await ok(service.from("offer_products").insert([c.product.id, extra.product.id].map((product_id) => ({ offer_id: top.id, product_id }))).select());
  const base = await order(user.id);
  await handleStripeEvent(event("checkout.session.completed", base.paid));
  expect((await createCheckout(user, top.slug)).url).toBeTruthy();
  const o = await ok(service.from("orders").select("amount_cents, deducted_cents").eq("offer_id", top.id).single());
  expect(o).toEqual({ amount_cents: 17000, deducted_cents: 9700 });
});

test("recommencer une commande ferme la précédente", async () => {
  const user = await makeUser();
  await createCheckout(user, c.offer.slug);
  await createCheckout(user, c.offer.slug);
  const rows = await ok(service.from("orders").select("status").eq("user_id", user.id).order("created_at"));
  expect(rows.map((r) => r.status)).toEqual(["expired", "pending"]);
});
