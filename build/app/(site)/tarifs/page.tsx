import type { Metadata } from "next";
import { OfferCards } from "@/features/offers/offer-cards";
import { FaqList } from "@/features/site/faq-list";
import { getFaqs, getOffers } from "@/services/content";

export const metadata: Metadata = { title: "Tarifs", description: "Paiement unique, accès à vie." };

export default async function Pricing() {
  const [offers, faqs] = await Promise.all([getOffers(), getFaqs()]);
  const payment = faqs.filter((f) => f.category === "paiement" || f.category === "acces");
  return (
    <div className="wrap pt-24 sm:pt-32">
      <h1 className="title-lg text-center">Choisis ton <span className="shine">niveau.</span></h1>
      <p className="mt-5 mb-14 text-center text-lg text-ink-2">Paiement unique, accès à vie.</p>
      {offers.length > 0 && <h2 className="sr-only">Les offres</h2>}
      <OfferCards offers={offers} />
      {payment.length > 0 && <section className="pt-24"><h2 className="title-md mb-8 text-center">Paiement et accès</h2><FaqList faqs={payment} /></section>}
    </div>
  );
}
