# Rapport final

## État

Le code des huit phases est écrit et testé en local. La plateforme n'est pas déployée et ne contient aucune formation ni ressource.

| Critère | État |
|---|---|
| Site public, identité conservée, responsive | Fait |
| Inscription, connexion, sessions | Fait, testé en local |
| Tableau de bord avec données réelles, formations, progression | Fait |
| Bibliothèque, favoris, téléchargements | Fait |
| Permissions | Fait, contrôlées par la base |
| Administration, contenus modifiables | Fait |
| Paiements de test, droits après confirmation | Fait avec un Stripe simulé, **à confirmer avec de vraies clés de test** |
| Documentation | Fait |
| Déploiement | **À faire** : voir `DEPLOYMENT.md` |

## Décisions

- **Dossier `build/`.** Le dépôt contenait un CV en ligne sans rapport avec BUILD. Il n'a pas été modifié.
- **Offres en brouillon.** Leurs avantages annoncent des contenus (152 chapitres, 10 skills) qui ne sont pas chargés. Les publier reviendrait à vendre du vide.
- **Aucun contenu inventé présenté comme authentique.** Ni formation ni témoignage. Onze ressources originales rédigées par une IA sont fournies en brouillon dans `content/ressources`, hors du site. Les questions fréquentes viennent du site de référence, sauf « Le compte est-il gratuit ? », rédigée d'après sa page d'accueil.
- **Matrice des droits.** Elle suit le cahier des charges. « Bibliothèque de skills » et « Agents IA », à vérifier selon ce document, suivent les avantages affichés sur le site : skills dans les deux offres, agents dans LE COFFRE seulement.
- **Paiement hébergé par Stripe** au lieu du paiement intégré : aucune donnée bancaire ne transite par BUILD.
- **Consentement à l'accès immédiat** repris du site de référence, avec sa date enregistrée sur la commande.

## Reste à fournir par l'exploitant

1. Un projet Supabase, un compte Stripe, un hébergement et un service d'envoi d'emails.
2. Les formations, vidéos et ressources.
3. Les informations manquantes des quatre pages légales (`content/legal`), et leur relecture par une personne compétente.
4. La trace écrite de l'accord d'Orsayn.
