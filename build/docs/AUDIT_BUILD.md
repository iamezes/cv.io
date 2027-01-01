# Audit du site de référence

Site : https://build-system-three.vercel.app, consulté le 1er janvier 2027. Seules les pages publiques ont été vues.

## Éditeur et droits

Les mentions légales désignent Samuel Mbeboura (Orsayn) comme éditeur et interdisent toute reproduction sans accord écrit.
Le commanditaire de BUILD 2.0 a déclaré disposer de cet accord. Logo, polices, objets 3D, textes et offres sont repris sur cette base.
**Conservez une trace écrite de l'accord.**

## Pages

| Page | Accès | Contenu |
|---|---|---|
| `/` | public | Page unique avec ancres : accroche, citations, profils, contenu, prix, ressources, questions |
| `/ressources` | public | Deux skills gratuits, téléchargeables avec un compte |
| `/login` | public | Connexion et inscription |
| `/checkout?offre=` | public | Paiement intégré, consentement au renoncement à la rétractation |
| `/cgv`, `/mentions-legales`, `/confidentialite`, `/cookies` | public | Pages légales |
| Espace membre, `/admin/` | privé | Non visibles. Rien n'en a été déduit : ces parties de BUILD 2.0 sont des implémentations nouvelles |

## Offres vérifiées

| Offre | Prix | Annoncé |
|---|---|---|
| Fondations | 97 € | École du business, 8 skills, premier chapitre de chaque métier (64 chapitres) |
| LE COFFRE | 267 € | 152 chapitres en 21 modules, 10 skills, agents IA |
| Passage de l'une à l'autre | 170 € | La différence de prix |

Paiement unique, accès à vie, TVA non applicable (article 293 B du CGI).

## Référentiel graphique

| Élément | Valeur relevée | Jeton (`app/globals.css`) |
|---|---|---|
| Fond, surface, relief | `#050806`, `#131715`, `#1b201d` | `bg`, `surface`, `raised` |
| Accent | `#22d96e`, `#0e8a43` | `accent`, `accent-deep` |
| Texte | `#f1f5f2`, secondaire à 72 % | `ink`, `ink-2` |
| Titres | Geist 700, interlettrage −0,045 em, 78 px | `.title-xl` à `.title-sm` |
| Texte courant | General Sans, 17 px | `font-sans` |
| Cartes | rayon 28 px, filet intérieur à 10 % | `.card` |
| Cadres d'illustration | quadrillage 32 px, halo vert | `.stage` |
| Boutons | pilule, blanc avec halo vert, vert, translucide | `.btn-primary`, `.btn-accent`, `.btn-ghost` |
| En-tête | pilule flottante translucide, 1040 px | `app/(site)/layout.tsx` |
| Ton | tutoiement, phrases courtes | |

## Points faibles et corrections

| Constat | BUILD 2.0 |
|---|---|
| Sur mobile, ni menu ni lien de connexion dans l'en-tête | Menu latéral complet |
| Tout est sur une seule page | Pages Méthode, Formations, Tarifs et Questions |
| Programme des formations non consultable | Programme détaillé public, chapitres en aperçu |
| Textes tertiaires à 58 % d'opacité | 60 %, et secondaires à 72 % |
| Dates de la frise non alignées avec les citations | Date portée par chaque citation, ordre chronologique |

## Éléments non repris

- « Ton IA connaît BUILD » : ce connecteur pour Claude et ChatGPT n'existe pas dans BUILD 2.0, il n'est donc annoncé nulle part.
- Mise à jour automatique des skills : même raison.
- Bouton sonore, filigrane vidéo, diffusion par Mux et photos de l'éditeur.
- Textes légaux : ils identifient l'éditeur d'origine et ses prestataires. Ils sont à rédiger pour l'exploitant réel.
