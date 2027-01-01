# Architecture

## Organisation

| Dossier | Rôle |
|---|---|
| `app/(site)`, `app/(auth)` | Site public, commande, connexion |
| `app/espace`, `app/admin` | Espace membre, administration |
| `app/api` | Webhook Stripe, fichiers privés |
| `components` | Composants communs |
| `features` | Modules fonctionnels : formulaires, actions serveur, vues |
| `services` | Lecture des données, authentification, paiements (serveur uniquement) |
| `lib`, `types` | Clients Supabase et Stripe, utilitaires, types générés |
| `supabase` | Migrations, configuration locale, modèles d'emails |

Il n'y a pas de dossier `hooks` : aucun hook n'est partagé entre plusieurs modules.

## Contrôle d'accès

Trois niveaux, du plus confortable au plus strict :

1. `proxy.ts` rafraîchit la session et redirige tôt les visiteurs.
2. Chaque page et chaque action appelle `requireUser()` ou `requireAdmin()`. Un non-administrateur reçoit une 404 sur `/admin`.
3. Le RLS de PostgreSQL décide. Une erreur dans le code applicatif ne suffit pas à exposer un contenu payant.

Les contenus payants sont dans des tables séparées (`lesson_contents`, `resource_contents`). Les métadonnées peuvent ainsi être publiques sans risque.

## Droits d'accès

Un **droit** (`products`) est l'unité de permission. Une **offre** ouvre un ou plusieurs droits. Une formation ou une ressource est publique, réservée aux membres, ou liée à un droit.
`user_entitlements` garde l'origine de chaque droit : rembourser une commande ne retire pas un droit acquis autrement.

## Paiement

1. `/commande` affiche le prix calculé par le serveur et recueille le consentement.
2. `createCheckout` enregistre la commande, ferme les pages de paiement encore ouvertes, puis crée la session Stripe.
3. Stripe appelle `/api/stripe/webhook`, dont la signature est vérifiée.
4. `fulfill_order` contrôle session, montant et devise, puis enregistre paiement et droits dans une seule transaction. Un événement rejoué est ignoré.
5. Un remboursement total retire les droits de la commande. Un remboursement partiel est enregistré sans rien retirer.
6. Un litige suspend les droits de la commande (`record_dispute`). Les événements rejoués ou livrés dans le désordre sont sans effet.

## Fichiers

Les images vont dans le bucket public `media`. Vidéos et documents vont dans `private` : `/api/fichiers` lit le chemin avec la session du visiteur, donc sous RLS, puis délivre une URL signée de 60 secondes (4 heures pour une vidéo).

## Administration déclarative

`features/admin/entities.ts` décrit chaque contenu. Formulaires, validation et listes en découlent. Pour ajouter un champ : une migration, `npm run db:types`, une ligne dans ce fichier.

## Clé secrète Supabase

`SUPABASE_SECRET_KEY` contourne le RLS. Elle ne sert qu'à trois choses : créer une commande, traiter un webhook, signer une URL après contrôle d'accès.
