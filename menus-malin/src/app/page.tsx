import { CalendarDays, Leaf, Refrigerator, ShoppingBasket, Wallet } from "lucide-react";
import Link from "next/link";
import { Wordmark } from "@/components/Logo";
import { getDb } from "@/db";
import { formatEuros } from "@/lib/domain/basket";
import { ALLERGY_DISCLAIMER } from "@/lib/domain/exclusions";
import { FREE_FEATURES, PREMIUM_FEATURES } from "@/lib/server/entitlements-config";
import { getPremiumPlan } from "@/lib/server/services/billing";
import { getSessionUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

async function premiumPrice(): Promise<number> {
  try {
    return (await getPremiumPlan(getDb())).priceCents;
  } catch {
    return 599;
  }
}

const STEPS = [
  { icon: Wallet, title: "Votre budget et votre foyer", text: "Combien vous êtes, ce que vous mangez, ce que vous refusez, le temps dont vous disposez." },
  { icon: Refrigerator, title: "Ce que vous avez déjà", text: "Ajoutez vos placards et votre frigo en quelques secondes, dates limites comprises." },
  { icon: CalendarDays, title: "Un planning de 3 à 7 jours", text: "Des repas qui réutilisent les mêmes ingrédients et vident d'abord ce qui doit être consommé." },
  { icon: ShoppingBasket, title: "La liste de courses exacte", text: "Quantités regroupées, placard déduit, classées par rayon et partagées avec le foyer." },
];

export default async function Home() {
  const [user, price] = await Promise.all([getSessionUser().catch(() => null), premiumPrice()]);
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Wordmark />
        <nav aria-label="Compte" className="flex gap-2">
          {user ? (
            <Link href="/tableau-de-bord" className="btn-primary">
              Mon tableau de bord
            </Link>
          ) : (
            <>
              <Link href="/connexion" className="btn-ghost">
                Connexion
              </Link>
              <Link href="/inscription" className="btn-primary">
                Commencer
              </Link>
            </>
          )}
        </nav>
      </header>

      <main id="contenu">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-8 md:grid-cols-2 md:pt-16">
          <div>
            <p className="badge mb-4 bg-herb-soft text-herb">
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" /> Moins de gaspillage, moins de dépenses
            </p>
            <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">
              Des repas qui tiennent dans <span className="text-brand">votre budget</span>, avec ce qu'il y a déjà dans vos placards.
            </h1>
            <p className="mt-5 text-lg text-ink-soft">
              Menus Malin prépare votre semaine de repas, calcule les quantités pour tout le foyer et vous donne une liste de courses qui ne contient que ce qui manque vraiment.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={user ? "/tableau-de-bord" : "/inscription"} className="btn-primary px-7 text-base">
                Créer mon planning gratuit
              </Link>
              <a href="#tarifs" className="btn-secondary px-7 text-base">
                Voir les offres
              </a>
            </div>
          </div>
          <div className="card relative overflow-hidden bg-sand p-6" aria-label="Exemple de semaine">
            <p className="text-sm font-semibold text-ink-soft">Exemple · 4 personnes · budget 60 €</p>
            <ul className="mt-4 space-y-2.5">
              {[
                ["Lun.", "🍛", "Dahl de lentilles corail"],
                ["Mar.", "🥔", "Tortilla aux pommes de terre"],
                ["Mer.", "🍗", "Poulet basquaise"],
                ["Jeu.", "🥣", "Velouté poireaux et pommes de terre"],
                ["Ven.", "🍕", "Pizza maison champignons"],
              ].map(([d, e, t]) => (
                <li key={d} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3">
                  <span className="w-10 text-sm font-bold text-muted">{d}</span>
                  <span aria-hidden="true">{e}</span>
                  <span className="font-medium">{t}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-white px-4 py-3">
              <span className="text-sm text-ink-soft">Panier estimé, placard déduit</span>
              <span className="font-bold text-herb">≈ 41 € · 19 € d'avance</span>
            </div>
          </div>
        </section>

        <section className="bg-white py-16" aria-labelledby="comment">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="comment" className="text-3xl font-bold">
              Comment ça marche
            </h2>
            <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="card bg-cream">
                  <s.icon className="h-7 w-7 text-brand" aria-hidden="true" />
                  <p className="mt-3 text-sm font-bold text-muted">Étape {i + 1}</p>
                  <h3 className="mt-1 text-lg font-bold">{s.title}</h3>
                  <p className="mt-1 text-ink-soft">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="tarifs" className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="titre-tarifs">
          <h2 id="titre-tarifs" className="text-3xl font-bold">
            Deux offres, sans engagement
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <div className="card">
              <h3 className="text-xl font-bold">Gratuit</h3>
              <p className="mt-1 text-3xl font-extrabold">0 €</p>
              <ul className="mt-4 space-y-2 text-ink-soft">
                {FREE_FEATURES.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
                <li>✓ 4 plannings par mois, 2 membres, historique récent</li>
              </ul>
              <Link href="/inscription" className="btn-secondary mt-6 w-full">
                Commencer gratuitement
              </Link>
            </div>
            <div className="card border-brand ring-2 ring-brand/20">
              <h3 className="text-xl font-bold">Premium</h3>
              <p className="mt-1 text-3xl font-extrabold">
                {formatEuros(price)} <span className="text-base font-semibold text-muted">/ mois</span>
              </p>
              <ul className="mt-4 space-y-2 text-ink-soft">
                {PREMIUM_FEATURES.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
              <Link href={user ? "/abonnement" : "/inscription?suite=/abonnement"} className="btn-primary mt-6 w-full">
                Essayer Premium
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16" aria-labelledby="transparence">
          <div className="card bg-sand">
            <h2 id="transparence" className="text-xl font-bold">
              Transparence
            </h2>
            <ul className="mt-3 space-y-2 text-ink-soft">
              <li>
                <strong>Prix estimés.</strong> Les montants sont des estimations indicatives : aucun prix n'est relevé en temps réel. Vous pouvez saisir vos propres prix à tout moment.
              </li>
              <li>
                <strong>Allergies.</strong> {ALLERGY_DISCLAIMER}
              </li>
              <li>
                <strong>Sans boîte noire.</strong> Les menus sont calculés par des règles vérifiables (budget, quantités, exclusions), pas inventés par une IA.
              </li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8 text-center text-sm text-muted">© {new Date().getFullYear()} Menus Malin · Fait avec soin pour les familles</footer>
    </div>
  );
}
