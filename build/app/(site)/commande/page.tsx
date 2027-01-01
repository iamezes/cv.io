import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Notice } from "@/components/ui";
import { CheckoutForm } from "@/features/offers/checkout-form";
import { formatPrice } from "@/lib/utils";
import { requireUser } from "@/services/auth";
import { getOffers } from "@/services/content";
import { quoteOffer } from "@/services/payments";

export const metadata: Metadata = { title: "Commande", robots: { index: false } };

export default async function Order({ searchParams }: PageProps<"/commande">) {
  const { offre, annule } = await searchParams;
  const offer = (await getOffers()).find((o) => o.slug === offre);
  if (!offer) redirect("/tarifs");
  const user = await requireUser(`/commande?offre=${offer.slug}`);
  const quote = await quoteOffer(user.id, offer.price_cents, offer.deduct_previous, offer.offer_products.map((p) => p.product_id));
  const price = (cents: number) => formatPrice(cents, offer.currency);
  return (
    <div className="mx-auto w-[min(560px,calc(100%-40px))] pt-20 sm:pt-28">
      <h1 className="title-lg">{offer.name}</h1>
      <p className="mt-3 mb-8 text-ink-2">Paiement unique. Accès à vie.</p>
      {annule && <div className="mb-5"><Notice>Le paiement a été annulé. Rien n&apos;a été débité.</Notice></div>}
      <div className="card p-7">
        {quote.owned ? (
          <><p className="title-sm">Tu as déjà accès à tout le contenu de cette offre.</p><Link href="/espace" className="btn btn-primary mt-6">Ouvrir mon espace</Link></>
        ) : (
          <>
            <dl className="mb-7 space-y-3">
              {quote.deducted > 0 && <>
                <div className="flex justify-between text-ink-2"><dt>{offer.name}</dt><dd>{price(offer.price_cents)}</dd></div>
                <div className="flex justify-between text-accent-soft"><dt>Déjà payé, déduit</dt><dd>− {price(quote.deducted)}</dd></div>
              </>}
              <div className="flex items-baseline justify-between"><dt className="font-semibold">Total</dt><dd className="font-display text-3xl font-bold">{price(quote.amount)}</dd></div>
              <div className="flex justify-between gap-4 text-sm text-ink-3"><dt>Compte</dt><dd className="truncate">{user.email}</dd></div>
            </dl>
            <CheckoutForm offer={offer.slug} price={price(quote.amount)} />
          </>
        )}
      </div>
    </div>
  );
}
