# Menus Malin

Application SaaS (web responsive + PWA installable) qui planifie les repas et les courses d'un foyer selon son **budget**, sa **composition**, ses **préférences alimentaires** et **ce qu'il a déjà dans ses placards**.

> Critère de réussite couvert par un test de bout en bout automatisé (mobile et ordinateur) : création du compte → configuration du foyer → ajout d'aliments → planning adapté au budget → modification du planning → liste de courses cohérente → fin des courses.

---

## Sommaire

1. [Fonctionnalités](#fonctionnalités)
2. [Architecture](#architecture)
3. [Moteur de planification](#moteur-de-planification-sans-ia-générative)
4. [Installation locale](#installation-locale)
5. [Tests](#tests)
6. [Déploiement](#déploiement)
7. [Stripe](#stripe)
8. [Intégrations qui nécessitent des accès externes](#intégrations-qui-nécessitent-encore-des-accès-externes)
9. [Sécurité et fiabilité](#sécurité-et-fiabilité)

---

## Fonctionnalités

| Domaine | Ce qui est livré |
|---|---|
| **Comptes** | Inscription, connexion, déconnexion, mot de passe oublié (lien à usage unique, 1 h), changement de mot de passe, suppression du compte. |
| **Foyer** | Adultes, enfants, portions par repas (suggestion automatique : un enfant ≈ ¾ de portion), budget hebdomadaire, repas à planifier (déjeuners / dîners), durée habituelle. Plusieurs foyers par compte avec sélecteur. |
| **Préférences** | 8 régimes (végétarien, vegan, pescétarien, sans porc, sans bœuf, sans gluten, sans lactose, sans alcool), 14 allergènes réglementaires, aliments refusés, temps maximum en cuisine, équipement disponible. |
| **Membres** | Invitations par e-mail (ou lien à copier), 3 rôles : *Responsable* (tout, y compris abonnement et membres), *Membre* (planning, placard, courses), *Courses uniquement* (consulter, cocher, ajouter un article, saisir la dépense). |
| **Placard / frigo / congélateur** | Recherche rapide d'aliments (accents et synonymes), quantité + unité compatible, date limite facultative (suggestion selon la durée de conservation), fusion des lots identiques, « J'en ai utilisé », modification, suppression, ajout rapide des produits de base à l'accueil. Alerte « à consommer rapidement » et idées de recettes anti-gaspi. |
| **Recettes** | 45 recettes structurées (ingrédients, quantités, unités, portions, étapes, temps, équipement, difficulté) et 95 ingrédients (rayon, conditionnement, poids par pièce, masse volumique, étiquettes de régime, allergènes). Fiche recette avec ajustement des portions, ingrédients retirés si incompatibles, allergènes, coût par portion. Favoris. Recettes personnelles du foyer (Premium). |
| **Planning** | Génération de 3 à 7 jours. Remplacer (suggestions classées par effet sur le panier, ou « au hasard »), déplacer (échange si le créneau est pris), verrouiller (conservé à la régénération), mettre en favori, ajuster les portions d'un repas, marquer « cuisiné » (déduit le placard, lots à date limite proche en premier). Historique. |
| **Budget** | Coût du **panier à acheter** (placard déduit, ingrédients partagés entre recettes, conditionnements réels). Si le budget est trop faible : explication chiffrée (panier minimum possible, achats les plus coûteux, exclusions qui limitent le choix) + substitutions moins chères applicables en un clic + recettes les plus économiques. |
| **Courses** | Liste calculée depuis le planning : regroupement, conversion des unités compatibles, déduction du placard, arrondi au conditionnement (« 2 × 500 g »), classement par rayon. Cocher (instantané), ajouter, modifier, retirer (« j'en ai déjà »), partager (Web Share / copie), synchronisation entre membres. Fin des courses : montant réellement dépensé, articles cochés ajoutés au placard, articles non achetés reportés dans une liste complémentaire. |
| **Prix** | Estimations indicatives clairement signalées (« ≈ », mention systématique). Chaque foyer peut saisir ses propres prix ; l'administrateur peut corriger les estimations par défaut. **Aucun prix « en temps réel » n'est affiché.** |
| **Abonnements** | Offre gratuite utile + Premium 5,99 €/mois (tarif modifiable dans l'administration) : Stripe Checkout, webhooks signés et idempotents, droits Premium par foyer, factures, portail client Stripe. Sans clés Stripe : bouton désactivé, aucun paiement simulé. |
| **Administration** | Statistiques, état des intégrations, tarif Premium, limites de l'offre gratuite, estimations de prix par défaut, accès Premium offert (geste commercial, sans paiement). |
| **PWA** | Manifeste, icônes (dont maskable), service worker : pages déjà consultées (dont la dernière liste de courses) disponibles hors ligne, page hors ligne dédiée, cache purgé à la déconnexion. |

### Offres

| | Gratuit | Premium (5,99 €/mois par défaut) |
|---|---|---|
| Plannings générés | 4 / mois (remplacements illimités) | Illimités |
| Membres du foyer | 2 | 8, avec rôles |
| Historique | 3 derniers plannings | Complet |
| Recettes personnelles | — | ✓ |
| Placard, liste partagée, exclusions, prix personnalisés, suivi des dépenses | ✓ | ✓ |

Les limites sont modifiables dans `/admin` (table `app_settings`).

---

## Architecture

- **Next.js 16** (App Router, Server Components, Server Actions, Turbopack) · **React 19** · **TypeScript strict**
- **PostgreSQL ≥ 15** · **Drizzle ORM** (migrations SQL versionnées dans `drizzle/`)
- **Tailwind CSS 4** · icônes `lucide-react`
- **Stripe** (SDK 23, API `2026-09-30`) · **Nodemailer** (SMTP) · **Zod 4** (validation)
- Tests : **Vitest** (unitaires + intégration sur vraie base PostgreSQL) et **Playwright** (bout en bout, mobile + ordinateur)

```
src/
  lib/domain/          Moteur métier PUR, sans base ni réseau (testé unitairement)
    units.ts           Unités, conversions g/ml/pièce, arrondis d'achat, formatage français
    portions.ts        Ajustement des portions, besoins par repas, substitutions
    exclusions.ts      Régimes, allergènes, aliments refusés, temps, équipement
    basket.ts          Panier : besoins − placard, conditionnements, coût estimé
    planner.ts         Génération du planning, remplacement, optimisation du budget
    budget.ts          Explication d'un budget trop faible, substitutions, recettes économiques
    shopping.ts        Liste de courses, fusion avec les modifications, déduction FEFO du placard
  lib/server/          Côté serveur uniquement
    access.ts          Contexte foyer + rôles (contrôle d'accès)
    session.ts         Sessions par cookie httpOnly
    services/*.ts      Services métier : chaque requête est filtrée par household_id
  db/schema.ts         Schéma relationnel (26 tables)
  data/                Catalogue : ingrédients, prix estimés, substitutions, recettes
  app/                 Pages et actions serveur (français)
  components/          Composants d'interface
drizzle/               Migrations SQL
scripts/               migrate.ts, seed.ts, generate-icons.mjs
tests/unit · tests/integration · tests/e2e
```

### Tables

`users`, `sessions`, `password_reset_tokens`, `rate_limits`, `households`, `household_members`, `household_invitations`, `household_preferences`, `household_excluded_ingredients`, `ingredients`, `ingredient_prices` (estimation par défaut ou prix du foyer), `ingredient_substitutions`, `recipes`, `recipe_ingredients`, `recipe_steps`, `favorite_recipes`, `pantry_items`, `meal_plans`, `planned_meals`, `shopping_lists`, `shopping_list_items`, `billing_plans`, `subscriptions`, `invoices`, `stripe_events`, `app_settings`.

---

## Moteur de planification (sans IA générative)

Le moteur (`src/lib/domain/planner.ts`) est **déterministe et vérifiable** :

1. **Filtre dur** : une recette dont un ingrédient obligatoire enfreint un régime, une allergie ou un refus est écartée ; un ingrédient facultatif incompatible est simplement retiré. Temps total et équipement sont aussi filtrés. Un ingrédient inconnu exclut la recette par prudence.
2. **Construction gloutonne** : pour chaque créneau, la recette choisie minimise le **coût marginal sur le panier** (placard et restes de conditionnements déjà achetés gratuits → réutilisation naturelle des ingrédients), avec bonus pour les produits proches de leur date limite et les favoris, pénalités de répétition et de manque de variété, et un rythme de dépense calé sur le budget restant.
3. **Optimisation** : tant que le panier dépasse le budget, les repas non verrouillés sont échangés contre les alternatives qui font le plus baisser le total.
4. **Vérification** : le total affiché est celui de la liste de courses réelle (même fonction de calcul) ; un budget impossible est signalé, jamais masqué.

**Point d'extension IA** : `generatePlan` accepte un `preferredOrder` (par exemple proposé par un modèle de langage). Ce n'est qu'un bonus de score : les identifiants inconnus ou exclus sont ignorés, et budget, quantités et exclusions restent appliqués par les règles. Aucune IA n'est branchée par défaut.

---

## Installation locale

Prérequis : Node.js ≥ 20.9 (testé en 22), PostgreSQL ≥ 15 (testé en 16).

```bash
cd menus-malin
cp .env.example .env                # renseigner DATABASE_URL et APP_URL
npm install
npm run db:setup                    # migrations + catalogue (ingrédients, prix estimés, recettes, offre Premium)
npm run dev                         # http://localhost:3000
```

Avec Docker (non vérifié dans l'environnement de développement, faute de démon Docker) :

```bash
docker compose up --build
```

Pour devenir administrateur : mettre son e-mail dans `ADMIN_EMAILS` avant l'inscription (ou relancer `npm run db:seed` après).

Sans SMTP, les liens de réinitialisation et d'invitation sont écrits dans les journaux du serveur ; en développement, le lien de réinitialisation s'affiche aussi à l'écran (jamais en production).

---

## Tests

```bash
# base de test dédiée (vidée à chaque test d'intégration)
createdb menus_malin_test
DATABASE_URL=postgres://…/menus_malin_test npm run db:migrate

npm run check          # tsc --noEmit + Vitest (unitaires + intégration)
npm run test:unit      # moteur métier uniquement (sans base)

# bout en bout (navigateur) : base dédiée migrée et chargée, puis build
DATABASE_URL=postgres://…/menus_malin_e2e npm run db:setup
npm run build
DATABASE_URL=postgres://…/menus_malin_e2e ADMIN_EMAILS=admin@exemple.fr npm run test:e2e
```

### Résultats (24 octobre 2026)

| Suite | Résultat |
|---|---|
| Typecheck (`tsc --noEmit`, mode strict) | ✅ 0 erreur |
| Build de production (`next build`) | ✅ 25 routes |
| Unitaires — moteur métier (5 fichiers) | ✅ 47 / 47 |
| Intégration — PostgreSQL réel (3 fichiers) | ✅ 19 / 19 |
| Bout en bout — Playwright, Pixel 7 + Chrome ordinateur | ✅ 5 / 5 (1 test limité à l'ordinateur) |

Ce qui est couvert en priorité :

- **Calcul des portions** : coefficient, réversibilité 4 → 3 → 4, demi-unités, suggestion selon le foyer, valeurs invalides refusées, fiche recette à 6 portions (E2E).
- **Conversions et déduction des stocks** : kg/g, cl/ml, c. à soupe, pièces ↔ grammes, ml ↔ g ; unités incompatibles signalées et non déduites ; achat = besoin − placard arrondi au conditionnement ; consommation FEFO lot par lot dans l'unité de chaque lot ; repas cuisinés exclus de la liste.
- **Respect du budget** : budget atteignable respecté, budget impossible signalé, le placard fait baisser le coût, réutilisation des ingrédients (panier < somme des repas isolés), total du planning = total de la liste, substitution appliquée → coût en baisse, modification de prix → estimation recalculée.
- **Exclusions alimentaires** : chaque régime, allergènes déclarés ou déduits des étiquettes, aliments refusés, facultatifs retirés, ingrédient inconnu exclu, aucune recette exclue proposée quels que soient la graine, le budget, une suggestion externe ou un repas verrouillé devenu incompatible ; substitutions jamais vers un ingrédient exclu ; scénario réel végétarien + sans gluten + arachides sur tout le catalogue.
- **Séparation des données entre foyers** : un foyer ne peut ni lire ni modifier le placard, le planning, les repas, la liste, les articles, les prix, les préférences ou les favoris d'un autre (toutes les opérations renvoient « introuvable ») ; rôles vérifiés côté serveur ; invitation liée à l'adresse invitée ; limites de l'offre gratuite.
- **Authentification** : sessions, mot de passe incorrect, absence de fuite pour une adresse inconnue, lien de réinitialisation à usage unique qui révoque les sessions, limitation des tentatives.
- **Stripe** : signature invalide refusée, activation / retrait de Premium par webhooks, idempotence, rattachement par client Stripe, factures, statuts impayés ou expirés, aucun paiement possible sans clés, tarif modifiable, accès offert par l'administrateur.

---

## Déploiement

L'application est un serveur Node.js standard (`next start`) + une base PostgreSQL. Exemples : Render, Railway, Fly.io, Scalingo, Clever Cloud, un VPS, ou Vercel + une base managée (Neon, Supabase, Scaleway…).

1. **Base de données** : créer une base PostgreSQL ≥ 15. Pour une base managée en TLS : `DATABASE_SSL=true`.
2. **Variables d'environnement** (voir `.env.example`) : `DATABASE_URL`, `APP_URL` (URL publique https), `ADMIN_EMAILS`, et selon les intégrations `SMTP_URL`, `EMAIL_FROM`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
3. **Build et migrations** :
   ```bash
   npm ci
   npm run build
   npm run db:migrate     # à chaque déploiement (idempotent)
   npm run db:seed        # catalogue ; idempotent, ne remplace pas les prix modifiés par l'administration
   npm start              # PORT=3000 par défaut
   ```
   Le `Dockerfile` fourni fait tout cela au démarrage du conteneur.
4. **HTTPS obligatoire** en production (cookies `Secure`, HSTS, service worker).
5. **Santé** : `GET /api/health` (vérifie la base).
6. **Sauvegardes** : activer les sauvegardes automatiques de la base.

Si une autre version de schéma est nécessaire : modifier `src/db/schema.ts`, puis `npm run db:generate` crée une nouvelle migration SQL dans `drizzle/`.

---

## Stripe

1. Créer un compte Stripe, récupérer la clé secrète (`sk_test_…` puis `sk_live_…`) → `STRIPE_SECRET_KEY`.
2. Le produit et le prix Premium sont **créés automatiquement** au premier paiement (ou à la modification du tarif dans `/admin`), en EUR, mensuel.
3. Créer un endpoint webhook vers `https://votre-domaine/api/stripe/webhook` avec les événements :
   `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`, `invoice.paid`, `invoice.payment_failed`, `invoice.finalized`, `invoice.voided`
   → secret de signature dans `STRIPE_WEBHOOK_SECRET`.
4. Activer et configurer le **portail client** (Paramètres → Billing → Customer portal) : résiliation, moyens de paiement, factures.
5. En local : `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

Droits Premium : statuts `active`, `trialing` et `past_due` (pendant les relances de Stripe), avec 3 jours de marge après la fin de période. Un changement de tarif crée un nouveau prix Stripe ; les abonnés existants gardent le leur tant qu'ils ne sont pas migrés depuis Stripe.

---

## Intégrations qui nécessitent encore des accès externes

| Intégration | État | Ce qu'il faut fournir |
|---|---|---|
| **Paiement Stripe** (Checkout, portail, factures, webhooks) | Code complet et testé avec des événements signés localement ; **jamais exécuté contre l'API Stripe réelle** (aucune clé disponible). Sans clés : abonnement désactivé, aucun paiement simulé. | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, endpoint webhook déclaré, portail client activé dans le tableau de bord Stripe. Faire un paiement test complet en mode test avant la mise en production. |
| **E-mails** (réinitialisation du mot de passe, invitations) | Envoi via SMTP prêt (Nodemailer). Sans SMTP : liens dans les journaux serveur ; les invitations affichent un lien à copier. | `SMTP_URL` (Brevo, Mailjet, Postmark, Amazon SES…) et `EMAIL_FROM` sur un domaine authentifié (SPF/DKIM). |
| **Prix réels des produits** | Non intégré, volontairement : seules des **estimations indicatives** (moyennes 2026) sont utilisées, signalées partout comme telles, et modifiables par chaque foyer et par l'administrateur. | Une source de prix fiable et actualisée (API d'enseigne ou de comparateur, sous licence). Brancher la source dans `ingredient_prices` (source dédiée + date de relevé) avant d'afficher tout prix comme « réel ». |
| **IA générative** (facultatif) | Non branchée. Point d'extension prêt (`preferredOrder`), dont les propositions sont revalidées par les règles. | Une clé d'API d'un fournisseur de modèle, si vous souhaitez enrichir les suggestions. |
| **Hébergement et domaine** | Non déployé. | Un hébergeur Node.js, une base PostgreSQL managée, un nom de domaine en HTTPS. |
| **Documents légaux** | La case de consentement à l'inscription renvoie à des conditions d'utilisation et une politique de confidentialité **non rédigées**. | CGU / CGV, politique de confidentialité (RGPD), mentions légales, adaptées à votre entreprise. |

---

## Sécurité et fiabilité

- Mots de passe hachés avec **scrypt** (sel aléatoire, comparaison à temps constant) ; temps de réponse identique que le compte existe ou non.
- Sessions : jeton aléatoire de 256 bits en cookie `httpOnly`, `SameSite=Lax`, `Secure` en production ; seule son empreinte SHA-256 est stockée ; durée 30 jours glissants ; révocation à la réinitialisation du mot de passe.
- Limitation des tentatives (connexion par IP et par compte, inscription, mot de passe oublié) stockée en base.
- **Contrôle d'accès côté serveur** : chaque action passe par le contexte du foyer actif et le rôle requis ; chaque requête filtre par `household_id` ; un identifiant d'un autre foyer est traité comme introuvable. Les actions serveur Next.js vérifient l'origine (protection CSRF).
- Validation de toutes les entrées (Zod), redirections internes uniquement, en-têtes de sécurité (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, HSTS).
- Webhooks Stripe : signature vérifiée sur le corps brut, événements dédupliqués, libérés en cas d'erreur pour être renvoyés par Stripe.
- **Allergies** : l'application ne garantit jamais l'absence d'allergènes ; un avertissement explicite figure dans les préférences, sur chaque fiche recette et sur la page d'accueil.
- Accessibilité : lien d'évitement, navigation au clavier, focus visible, libellés de formulaires, motif ARIA « combobox » pour la recherche d'aliments, cases de courses annoncées (`role="checkbox"`), messages en zone `aria-live`, contraste AA, respect de `prefers-reduced-motion`.
- États gérés : chargement (squelettes), erreurs (avec « Réessayer »), écrans vides avec action suivante, hors ligne.
