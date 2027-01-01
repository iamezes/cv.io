# Rapport de tests

Exécuté le 1er janvier 2027 sur une base vierge, avec Supabase en local (PostgreSQL 17, Auth, Storage, emails) et une compilation de production.

| Suite | Résultat |
|---|---|
| Typage, lint, `npm audit` | Aucune erreur, 0 vulnérabilité connue |
| Unitaires, sécurité, paiements (`npm test`) | 37 sur 37 |
| Parcours navigateur (`npm run test:e2e`), sous Chromium, Firefox et WebKit, le moteur de Safari | 11 sur 11 dans chacun |

## Couvert

- **Sécurité** : contenu payant et brouillons invisibles sans droit ; impossibilité de changer son rôle, ses droits, une commande ou un prix ; cloisonnement entre membres ; fichiers privés illisibles directement ; redirections externes refusées ; HTML injecté dans un contenu non exécuté.
- **Paiements** : signature invalide refusée ; montant ou session erronés refusés ; événements rejoués et simultanés traités une fois ; paiement différé ; remboursement partiel et total ; déduction de 97 € sur une offre à 267 € ; fermeture d'une commande précédente ; litige ouvert, gagné, perdu, rejoué ou livré en retard.
- **Parcours** : inscription avec lien email réel, mot de passe oublié, achat jusqu'à l'accès, apprentissage, favoris, historique, reprise vidéo, création de contenus et dépôt de fichier en administration, gestion d'un membre, suppression de compte.
- **Vérifié à la main** : la base refuse la suppression du dernier administrateur.
- **Import** : format, erreurs, second envoi sans doublon, échec sans écriture partielle, refus pour un membre.
- **Emails** : bienvenue et achat reçus dans une boîte locale, un seul envoi par achat, panne SMTP sans effet sur l'accès.
- **Fichiers inutilisés** : un fichier cité, récent ou déposé autrement n'est jamais proposé.
- **Accessibilité** : 37 pages sans défaut détecté par axe (WCAG 2.2 A et AA). Un outil automatique ne repère qu'une partie des défauts.
- **Responsive** : 32 pages sans débordement à 360, 820 et 1440 px ni erreur de console, menu mobile.

## Non testé

- **Stripe réel.** Aucune clé n'était disponible. Les requêtes ont été validées par `stripe-mock`, l'outil officiel de Stripe, et les webhooks étaient signés localement. La page de paiement Stripe n'a jamais été affichée.
- Projet Supabase hébergé, Vercel et envoi d'emails par SMTP.
- Vidéos YouTube et Vimeo intégrées (conversion des adresses testée, lecture non vérifiée).
- Safari lui-même, appareils physiques et lecteurs d'écran.
- Montée en charge.

## Défauts trouvés grâce à Firefox et WebKit, corrigés

- La vidéo ne reprenait pas où l'élève s'était arrêté.
- Un texte saisi en administration dès l'affichage de la page pouvait être effacé.
- Le tableau de bord proposait de reprendre un chapitre déjà terminé.

## Automatisation

`.github/workflows/build.yml` relance l'ensemble à chaque pull request qui modifie `build/`.
