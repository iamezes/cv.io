import type Stripe from "stripe";
import { createStripe } from "@/lib/stripe";
import { serverEnv } from "@/lib/env";
import { handleStripeEvent } from "@/services/payments";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Signature absente", { status: 400 });
  let event: Stripe.Event;
  try {
    event = await createStripe().webhooks.constructEventAsync(
      await request.text(),
      signature,
      serverEnv("STRIPE_WEBHOOK_SECRET"),
    );
  } catch {
    return new Response("Signature invalide", { status: 400 });
  }
  try {
    return Response.json({ result: await handleStripeEvent(event) });
  } catch (e) {
    console.error("Webhook Stripe", event.id, event.type, e);
    return new Response("Erreur de traitement", { status: 500 });
  }
}
