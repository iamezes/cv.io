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
  const top = await ok(service.from("offers").insert({ slug: `top-${extra.s}`, name: `Offre top ${c.s}`, price_cents: 26700, is_published: true }).select().single());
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

test("litige : suspendu, rétabli si gagné, retiré si perdu", async () => {
  const user = await makeUser();
  const { o, paid } = await order(user.id);
  const dispute = (type: string, status: string, id = "dp_1") =>
    handleStripeEvent(event(`charge.dispute.${type}`, { id: `${id}_${o.id}`, payment_intent: paid.payment_intent, status, amount: 9700 }));
  const open = async () => (await ok(user.client.from("resource_contents").select("*").eq("resource_id", c.resource.id))).length;
  await handleStripeEvent(event("checkout.session.completed", paid));

  expect(await dispute("created", "warning_needs_response")).toBe("ignored");
  expect(await open()).toBe(1);
  expect(await dispute("created", "needs_response")).toBe("open");
  expect([await open(), await status(o.id)]).toEqual([0, "disputed"]);
  // Un webhook de paiement rejoué ne rouvre pas l'accès.
  expect(await handleStripeEvent(event("checkout.session.completed", paid))).toBe("already_disputed");
  expect(await open()).toBe(0);

  expect(await dispute("closed", "won")).toBe("won");
  expect([await open(), await status(o.id)]).toEqual([1, "paid"]);
  expect(await dispute("created", "needs_response")).toBe("unchanged"); // livré en retard
  expect(await open()).toBe(1);

  expect(await dispute("created", "needs_response", "dp_2")).toBe("open");
  expect(await dispute("closed", "lost", "dp_2")).toBe("lost");
  expect([await open(), await status(o.id)]).toEqual([0, "disputed"]);
  const p = await ok(service.from("payments").select("dispute_status, lost_cents").eq("order_id", o.id).single());
  expect(p).toEqual({ dispute_status: "lost", lost_cents: 9700 });
});

test("gagner un litige ne rouvre ni un accès révoqué à la main, ni une commande remboursée", async () => {
  const admin = await makeUser("admin");
  for (const kind of ["revoke", "refund"] as const) {
    const user = await makeUser();
    const { o, paid } = await order(user.id);
    const dispute = (type: string, s: string) => handleStripeEvent(event(`charge.dispute.${type}`, { id: `dp_${o.id}`, payment_intent: paid.payment_intent, status: s, amount: 9700 }));
    await handleStripeEvent(event("checkout.session.completed", paid));
    await dispute("created", "needs_response");
    if (kind === "revoke") await ok(admin.client.rpc("admin_set_access", { p_user: user.id, p_product: c.product.id, p_granted: false }));
    else await handleStripeEvent(event("charge.refunded", { payment_intent: paid.payment_intent, amount_refunded: 9700 }));
    await dispute("closed", "won");
    expect(await ok(user.client.from("resource_contents").select("*").eq("resource_id", c.resource.id))).toEqual([]);
    expect(await status(o.id)).toBe(kind === "revoke" ? "paid" : "refunded");
  }
});
