# Base de données

Migrations dans `supabase/migrations`, à appliquer dans l'ordre : schéma, fonctions, RLS, données de référence, litiges et suppression de compte, puis import et fichiers.

## Tables

| Table | Contenu | Lecture | Écriture |
|---|---|---|---|
| `roles`, `profiles` | Comptes et rôles | Soi, admin | Son nom seulement |
| `products`, `offers`, `offer_products` | Droits, offres, liens | Publique si publié | Admin |
| `orders`, `payments` | Commandes, paiements | Soi, admin | Serveur |
| `user_entitlements` | Droits détenus | Soi, admin | Fonctions contrôlées |
| `stripe_events` | Webhooks traités | Aucune | Serveur |
| `courses`, `course_modules`, `lessons` | Programme | Publique si publié | Admin |
| `lesson_contents`, `lesson_documents` | Contenu des chapitres | Selon le droit | Admin |
| `lesson_progress` | Progression | Soi, admin | Soi, si le chapitre est accessible |
| `resource_categories`, `resources` | Bibliothèque | Publique si publié | Admin |
| `resource_contents` | Contenu des ressources | Selon le droit | Admin |
| `user_favorites`, `downloads` | Favoris, téléchargements | Soi (téléchargements : admin aussi) | Soi |
| `activity_logs` | Activité et journal | Son activité, admin | Déclencheurs |
| `faqs`, `testimonials`, `showcases` | Contenus publics | Publique si publié | Admin |
| `site_settings` | Textes du site | Publique | Admin |

## Règles portées par la base

- Un témoignage ne peut pas être publié sans confirmation de son authenticité.
- Un contenu payant doit être lié à un droit.
- Le dernier administrateur ne peut pas être rétrogradé.
- Un chapitre terminé ne redevient pas « en cours ».
- Nom de l'offre, montant et droits sont figés au moment de la commande.
- Toute écriture sur un contenu administré est journalisée par déclencheur, avec son auteur.

## Fonctions appelables

| Fonction | Appelant |
|---|---|
| `course_progress`, `my_products`, `touch_last_seen`, `track_resource_view` | Membre |
| `admin_set_role`, `admin_set_access`, `admin_set_offer_products`, `admin_import_course`, `admin_import_resource`, `admin_orphan_files`, `admin_stats` | Administrateur |
| `fulfill_order`, `record_refund`, `record_dispute` | Serveur |

Les fonctions d'autorisation sont dans le schéma `app`, que l'API n'expose pas.

## Suppression d'un compte

| Données | Devenir |
|---|---|
| Profil, droits, progression, favoris, téléchargements, activité | Effacés |
| Commandes expirées ou échouées | Effacées |
| Commandes payées, remboursées ou en litige, paiements | Conservés sans lien avec le compte. L'email d'achat reste sur la commande |
| Journal d'administration | Conservé, email de la personne remplacé |

La durée de conservation des commandes est à fixer par l'exploitant et à indiquer dans la politique de confidentialité. Aucune purge automatique n'existe. Les données détenues par Stripe ne sont pas effacées par BUILD.

## Évolution

Créez une nouvelle migration avec `npx supabase migration new <nom>`. Ne modifiez plus les migrations une fois appliquées en production. Une nouvelle table doit activer le RLS et déclarer ses droits.
