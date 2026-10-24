import { getDb } from "@/db";
import { AppError } from "@/lib/server/errors";
import { constructWebhookEvent, handleStripeEvent } from "@/lib/server/services/billing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Point d'entrée des webhooks Stripe : signature vérifiée sur le corps brut. */
export async function POST(request: Request) {
  const payload = await request.text();
  let event;
  try {
    event = constructWebhookEvent(payload, request.headers.get("stripe-signature"));
  } catch (err) {
    const status = err instanceof AppError && err.code === "unavailable" ? 503 : 400;
    return Response.json({ error: "Signature invalide ou webhook non configuré" }, { status });
  }
  try {
    const result = await handleStripeEvent(getDb(), event);
    return Response.json({ received: true, result });
  } catch (err) {
    console.error("Erreur de traitement du webhook Stripe", event.id, err);
    return Response.json({ error: "Erreur de traitement" }, { status: 500 });
  }
}
