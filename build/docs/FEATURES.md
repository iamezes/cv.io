# Fonctionnalités

## Site public

Accueil, méthode, catalogue et programme des formations, chapitres en aperçu, ressources avec recherche et filtres, tarifs, questions par catégorie, pages légales, crédits, plan du site. Une section sans contenu publié (formations, réalisations, témoignages) ne s'affiche pas.

## Comptes

Inscription avec email de confirmation, connexion, déconnexion, mot de passe oublié, modification du nom et du mot de passe.

Suppression de compte en libre-service depuis le profil, avec mot de passe redemandé. Elle est refusée au dernier administrateur et tant qu'un paiement est en cours de confirmation.

## Espace membre

- Tableau de bord : reprise du dernier chapitre, progression, favoris, nouveautés, activité.
- Formations : recherche, filtre, tri, reprise, formations terminées.
- Lecteur : programme, vidéo hébergée ou YouTube et Vimeo, texte, documents, précédent et suivant, validation.
- Progression par module et par formation. La position est mémorisée pour les vidéos hébergées, pas pour YouTube ni Vimeo.
- Bibliothèque : recherche instantanée, filtres, tri, favoris, copie, téléchargement, partage si autorisé.
- Historique, achats avec justificatifs Stripe, profil.

## Achat

Commande avec consentement, déduction d'un achat inclus, accès ouvert par webhook, remboursement partiel ou total.

Litige bancaire : l'accès de la commande est suspendu à l'ouverture, rétabli si le litige est gagné, retiré s'il est perdu. Une simple demande d'information de la banque ne change rien. La contestation elle-même se traite dans Stripe.

## Administration

Vue d'ensemble, statistiques sur douze mois, utilisateurs (rôle, accès, achats, progression), formations, modules, chapitres, documents, ressources, catégories, offres, droits, commandes et paiements, textes du site, FAQ, témoignages, réalisations, journal.

## Non inclus

- Connecteur Claude ou ChatGPT, mise à jour automatique des skills, filigrane vidéo.
- Suppression d'un membre depuis l'administration : il le fait lui-même, ou un administrateur passe par Supabase.
- Remboursement depuis l'administration : il se fait dans Stripe et se répercute automatiquement.
- Nettoyage des fichiers remplacés dans Supabase Storage.
