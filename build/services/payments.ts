import "server-only";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStripe } from "@/lib/stripe";
import { siteUrl } from "@/lib/env";
import { sendPurchase } from "@/services/email";

type Buyer = { id: string; email: string };

/**
 * Prix réel pour cet acheteur. Passer à une offre supérieure ne coûte que la différence :
 * on déduit le plus gros achat encore valable dont tous les droits sont inclus dans la nouvelle offre.
 */
export async function quoteOffer(userId: string, price: number, deductPrevious: boolean, productIds: string[]) {
  const db = createAdminClient();
  const [owned, orders] = await Promise.all([
    db.from("user_entitlements").select("product_id, order_id").eq("user_id", userId).is("revoked_at", null),
    db.from("orders").select("id, product_ids, deducted_cents, payments(amount_cents, refunded_cents)").eq("user_id", userId).eq("status", "paid"),
  ]);
  if (owned.error || orders.error) throw new Error((owned.error ?? orders.error)!.message);
  const has = new Set(owned.data.map((e) => e.product_id));
  // Un achat dont l'accès a été révoqué n'est pas déduit.
  const active = new Set(owned.data.map((e) => e.order_id));
  const credit = Math.max(
    0,
    ...orders.data
      .filter((o) => active.has(o.id) && o.product_ids.every((id) => productIds.includes(id)))
      .map((o) => o.deducted_cents + o.payments.reduce((sum, p) => sum + p.amount_cents - p.refunded_cents, 0)),
  );
  const amount = deductPrevious ? Math.max(50, price - credit) : price;
  return { owned: productIds.every((id) => has.has(id)), amount, deducted: price > amount ? price - amount : 0 };
}

/** Crée la commande puis la session Stripe. Le prix vient toujours de la base, jamais du navigateur. */
export async function createCheckout(user: Buyer, offerSlug: string) {
  const db = createAdminClient();
  const { data: offer, error } = await db
    .from("offers")
    .select("*, offer_products(product_id)")
    .eq("slug", offerSlug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!offer) return { error: "Cette offre n'est plus disponible." };
  const productIds = offer.offer_products.map((p) => p.product_id);
  if (!productIds.length) return { error: "Cette offre n'est pas encore configurée." };

  const quote = await quoteOffer(user.id, offer.price_cents, offer.deduct_previous, productIds);
  if (quote.owned) return { error: "Tu as déjà accès à tout le contenu de cette offre." };

  if (!(await closeOpenSessions(user.id)))
    return { error: "Un paiement précédent est en cours de confirmation. Retrouve-le dans tes achats." };

  const { data: order, error: orderError } = await db
    .from("orders")
    .insert({
      user_id: user.id,
      email: user.email,
      offer_id: offer.id,
      offer_name: offer.name,
      product_ids: productIds,
      amount_cents: quote.amount,
      deducted_cents: quote.deducted,
      currency: offer.currency,
    })
    .select("id")
    .single();
  if (orderError) throw new Error(orderError.message);

  try {
    const session = await createStripe().checkout.sessions.create(
      {
        mode: "payment",
        locale: "fr",
        customer_email: user.email,
        client_reference_id: user.id,
        metadata: { order_id: order.id },
        payment_intent_data: { metadata: { order_id: order.id } },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: offer.currency,
              unit_amount: quote.amount,
              product_data: { name: `BUILD — ${offer.name}` },
            },
          },
        ],
        success_url: `${siteUrl()}/espace/achats?commande=${order.id}`,
        cancel_url: `${siteUrl()}/commande?offre=${offer.slug}&annule=1`,
      },
      { idempotencyKey: order.id },
    );
    const { error: linkError } = await db.from("orders").update({ stripe_session_id: session.id }).eq("id", order.id);
    if (linkError) throw new Error(linkError.message);
    if (!session.url) throw new Error("Session Stripe sans URL");
    return { url: session.url };
  } catch (e) {
    await db.from("orders").update({ status: "failed" }).eq("id", order.id);
    console.error("Stripe checkout", e);
    return { error: "Le paiement est momentanément indisponible. Réessaie dans quelques instants." };
  }
}

/** Ferme les pages de paiement restées ouvertes, pour qu'on ne puisse pas payer deux fois. */
export async function closeOpenSessions(userId: string) {
  const db = createAdminClient();
  const { data, error } = await db.from("orders").select("id, stripe_session_id").eq("user_id", userId).eq("status", "pending");
  if (error) throw new Error(error.message);
  for (const order of data) {
    if (order.stripe_session_id) {
      const stripe = createStripe();
      try {
        await stripe.checkout.sessions.expire(order.stripe_session_id);
      } catch {
        // Déjà expirée, ou déjà payée : dans ce dernier cas on attend le webhook.
        const session = await stripe.checkout.sessions.retrieve(order.stripe_session_id).catch(() => null);
        if (session?.status === "complete") return false;
      }
    }
    await db.from("orders").update({ status: "expired" }).eq("id", order.id).eq("status", "pending");
  }
  return true;
}

/** Les simples demandes d'information (warning_*) ne débitent rien : l'accès reste ouvert. */
function disputeStatus(status: string) {
  if (status === "won" || status === "lost") return status;
  return status === "needs_response" || status === "under_review" ? "open" : null;
}

const idOf = (ref: string | { id: string } | null) => (typeof ref === "string" ? ref : ref?.id);

/** Traite un événement déjà authentifié par signature. Lever une erreur fait réessayer Stripe. */
export async function handleStripeEvent(event: Stripe.Event) {
  const db = createAdminClient();
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      if (!session.metadata?.order_id) return "ignored";
      // Moyens de paiement différés : on attend async_payment_succeeded.
      if (session.payment_status !== "paid") return "awaiting_payment";
      const intent = idOf(session.payment_intent);
      if (!intent) throw new Error("Session payée sans payment_intent");
      const { data, error } = await db.rpc("fulfill_order", {
        p_event: event.id,
        p_order: session.metadata.order_id,
        p_session: session.id,
        p_intent: intent,
        p_amount: session.amount_total ?? -1,
        p_currency: session.currency ?? "",
        p_receipt: await receiptUrl(intent),
      });
      if (error) throw new Error(error.message);
      if (data === "fulfilled") await sendPurchase(session.metadata.order_id);
      return data;
    }
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed": {
      const session = event.data.object;
      const { error } = await db
        .from("orders")
        .update({ status: event.type === "checkout.session.expired" ? "expired" : "failed" })
        .eq("stripe_session_id", session.id)
        .eq("status", "pending");
      if (error) throw new Error(error.message);
      return "closed";
    }
    case "charge.refunded": {
      const charge = event.data.object;
      const intent = idOf(charge.payment_intent);
      if (!intent) return "ignored";
      const { data, error } = await db.rpc("record_refund", {
        p_intent: intent,
        p_refunded: charge.amount_refunded,
      });
      if (error) throw new Error(error.message);
      return data;
    }
    case "charge.dispute.created":
    case "charge.dispute.updated":
    case "charge.dispute.closed": {
      const dispute = event.data.object;
      const intent = idOf(dispute.payment_intent);
      const status = disputeStatus(dispute.status);
      if (!intent || !status) return "ignored";
      const { data, error } = await db.rpc("record_dispute", {
        p_intent: intent,
        p_dispute: dispute.id,
        p_status: status,
        p_amount: dispute.amount,
      });
      if (error) throw new Error(error.message);
      return data;
    }
    default:
      return "ignored";
  }
}

/** Le justificatif est utile mais pas indispensable : son absence ne bloque pas l'accès. */
async function receiptUrl(intent: string) {
  try {
    const pi = await createStripe().paymentIntents.retrieve(intent, { expand: ["latest_charge"] });
    const charge = pi.latest_charge;
    return (charge && typeof charge === "object" && charge.receipt_url) || "";
  } catch (e) {
    console.error("Justificatif Stripe indisponible", e);
    return "";
  }
}
