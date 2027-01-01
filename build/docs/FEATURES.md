# Fonctionnalités

## Site public

Accueil, méthode, catalogue et programme des formations, chapitres en aperçu, ressources avec recherche et filtres, tarifs, questions par catégorie, pages légales, crédits, plan du site. Une section sans contenu publié (formations, réalisations, témoignages) ne s'affiche pas.

## Comptes

Inscription avec email de confirmation, connexion, déconnexion, mot de passe oublié, modification du nom et du mot de passe.

Email de bienvenue après la confirmation de l'adresse.

Suppression de compte en libre-service depuis le profil, avec mot de passe redemandé. Elle est refusée au dernier administrateur et tant qu'un paiement est en cours de confirmation.

## Espace membre

- Tableau de bord : reprise du dernier chapitre, ou du suivant s'il est terminé, progression, favoris, nouveautés, activité.
- Formations : recherche, filtre, tri, reprise, formations terminées.
- Lecteur : programme, vidéo hébergée ou YouTube et Vimeo, texte, documents, précédent et suivant, validation.
- Progression par module et par formation. La position est mémorisée pour les vidéos hébergées, pas pour YouTube ni Vimeo.
- Bibliothèque : recherche instantanée, filtres, tri, favoris, copie, téléchargement, partage si autorisé.
- Historique, achats avec justificatifs Stripe, profil.

## Achat

Commande avec consentement, déduction d'un achat inclus, accès ouvert par webhook, remboursement partiel ou total.

Email de confirmation : offre, montant, rappel du renoncement au droit de rétractation, CGV jointes si elles sont publiées. S'il échoue, l'accès s'ouvre quand même et l'erreur est journalisée ; il n'est pas renvoyé automatiquement.

Litige bancaire : l'accès de la commande est suspendu à l'ouverture, rétabli si le litige est gagné, retiré s'il est perdu. Une simple demande d'information de la banque ne change rien. La contestation elle-même se traite dans Stripe.

## Administration

Vue d'ensemble, statistiques sur douze mois, utilisateurs (rôle, accès, achats, progression), formations, modules, chapitres, documents, ressources, catégories, offres, droits, commandes et paiements, textes du site, FAQ, témoignages, réalisations, journal.

- **Import** (`/admin/import`) : formations et ressources depuis des fichiers Markdown, avec aperçu avant enregistrement. Le format est affiché sur la page. Tout arrive en brouillon. Réimporter un fichier n'écrase rien : les modules déjà présents sont ignorés, les nouveaux s'ajoutent. Les images et fichiers vidéo s'envoient ensuite depuis l'administration.
- **Fichiers inutilisés** (`/admin/fichiers`) : fichiers envoyés depuis l'administration, vieux de plus d'un jour et cités nulle part. Rien n'est supprimé sans confirmation.
- **Suppression d'un membre** depuis sa fiche, avec les mêmes effets que la suppression en libre-service. L'auteur est inscrit au journal.
- Une page légale contenant encore « [À COMPLÉTER » ne peut pas être enregistrée.

## Non inclus

- Connecteur Claude ou ChatGPT, mise à jour automatique des skills, filigrane vidéo.
- Remboursement depuis l'administration : il se fait dans Stripe et se répercute automatiquement.
- Fonctionnalité de rétractation en ligne : voir `content/legal/LISEZ-MOI.md`.
