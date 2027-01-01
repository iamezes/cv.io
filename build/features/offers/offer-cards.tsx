import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Empty } from "@/components/ui";
import { cx, formatPrice } from "@/lib/utils";
import type { Offer } from "@/services/content";

const objects = ["offre", "bloc", "livraison", "vente"];

export function OfferCards({ offers }: { offers: Offer[] }) {
  if (!offers.length)
    return <Empty title="Les offres ouvrent bientôt." action={{ href: "/inscription", label: "Créer mon compte gratuit" }}>Ton compte gratuit te donne déjà accès aux ressources ouvertes.</Empty>;
  const [low, high] = [...offers].sort((a, b) => a.price_cents - b.price_cents).filter((_, i, all) => i === 0 || i === all.length - 1);
  const includes = high?.deduct_previous && low.currency === high.currency && low.offer_products.every((p) => high.offer_products.some((q) => q.product_id === p.product_id));
  return (
    <div className="mx-auto max-w-[980px]">
      <div className={cx("grid gap-5", offers.length > 1 && "md:grid-cols-2", offers.length > 2 && "lg:grid-cols-3")}>
        {offers.map((offer, i) => (
          <section key={offer.id} aria-labelledby={`offre-${offer.slug}`} className={cx("card flex flex-col p-7 sm:p-10", offer.is_highlighted && "card-glow")}>
            <Image src={`/objets/${objects[i % objects.length]}.png`} alt="" width={96} height={96} className="mx-auto mb-8" />
            <div className="flex items-center justify-between gap-3">
              <h3 id={`offre-${offer.slug}`} className="title-md">{offer.name}</h3>
              {offer.is_highlighted && <span className="badge badge-solid">Recommandé</span>}
            </div>
            {offer.tagline && <p className="mt-2 text-ink-2">{offer.tagline}</p>}
            <p className="mt-7 flex items-center gap-4">
              <span className="font-display text-5xl font-bold tracking-tight">{formatPrice(offer.price_cents, offer.currency)}</span>
              <span className="text-sm leading-snug text-ink-2">paiement unique<br />accès à vie</span>
            </p>
            {offer.description && <p className="mt-6 text-ink-2">{offer.description}</p>}
            <ul className="my-8 space-y-3.5">
              {offer.benefits.map((b) => (
                <li key={b} className="flex gap-3">
                  <span className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-accent/15 text-accent"><Check size={15} strokeWidth={2.6} aria-hidden /></span>
                  <span className="pt-0.5">{b}</span>
                </li>
              ))}
            </ul>
            <Link href={`/commande?offre=${offer.slug}`} className={cx("btn mt-auto", offer.is_highlighted ? "btn-primary" : "btn-ghost")}>Choisir {offer.name}</Link>
            <p className="mt-4 text-center text-sm text-ink-3">Paiement unique et sécurisé par Stripe.</p>
          </section>
        ))}
      </div>
      {includes && high !== low && (
        <div className="card mt-5 flex flex-wrap items-center justify-between gap-6 p-7 sm:px-10">
          <div>
            <h3 className="title-sm flex flex-wrap items-center gap-2">{low.name} <ArrowRight size={18} className="text-accent" aria-label="vers" /> {high.name}</h3>
            <p className="mt-1.5 text-ink-2">Commence par {low.name}, passe à {high.name} quand tu veux.</p>
          </div>
          <p><span className="font-display text-4xl font-bold text-accent-soft">{formatPrice(high.price_cents - low.price_cents, high.currency)}</span> <span className="text-sm text-ink-2">la différence</span></p>
        </div>
      )}
    </div>
  );
}
