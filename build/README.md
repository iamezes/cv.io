# BUILD 2.0

Plateforme de formation et de ressources IA : site public, espace membre, paiements Stripe et administration.
Next.js 16, TypeScript, Tailwind CSS 4, Supabase (PostgreSQL, Auth, Storage), Stripe.

## Installation locale

Prérequis : Node.js 22 et Docker.

```bash
cd build
npm install
npm run db:start          # démarre Supabase en local et applique les migrations
cp .env.example .env.local
npm run dev               # http://localhost:3000
```

`npm run db:start` affiche l'URL et les clés à reporter dans `.env.local` (`API_URL`, `PUBLISHABLE_KEY`, `SECRET_KEY`).
Les emails locaux arrivent dans Mailpit : http://127.0.0.1:54324.

## Premier administrateur

Créez un compte depuis le site, confirmez l'email, puis exécutez dans l'éditeur SQL de Supabase :

```sql
update public.profiles set role_id = 'admin' where email = 'vous@exemple.fr';
```

Les administrateurs suivants se nomment depuis `/admin/utilisateurs`.

## Stripe en local

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Reportez le secret `whsec_…` affiché dans `STRIPE_WEBHOOK_SECRET`, et une clé `sk_test_…` dans `STRIPE_SECRET_KEY`.

## Commandes

| Commande | Rôle |
|---|---|
| `npm run dev`, `build`, `start` | Développement, compilation, production |
| `npm run lint`, `typecheck` | Contrôles statiques |
| `npm test` | Tests unitaires, sécurité RLS et paiements |
| `npm run test:e2e` | Parcours complets dans un navigateur |
| `npm run db:reset` | Recrée la base locale (efface ses données) |
| `npm run db:types` | Régénère `types/database.ts` après une migration |

Les tests exigent Supabase en local et [stripe-mock](https://github.com/stripe/stripe-mock) :
`docker run -d -p 12111:12111 stripe/stripe-mock`, avec `STRIPE_API_BASE=http://127.0.0.1:12111` dans `.env.local`.
Ils refusent de s'exécuter sur une base distante.

Autres navigateurs : `BROWSER=firefox npm run test:e2e` ou `BROWSER=webkit`, après `npx playwright install firefox webkit`.

## Contenus en brouillon

- `content/ressources` : ressources à relire puis à importer depuis `/admin/import`.
- `content/legal` : modèles de pages légales à compléter et à faire relire.

## Documentation

[Audit](docs/AUDIT_BUILD.md), [architecture](docs/ARCHITECTURE.md), [base de données](docs/DATABASE.md),
[fonctionnalités](docs/FEATURES.md), [déploiement](docs/DEPLOYMENT.md), [tests](docs/TEST_REPORT.md), [rapport final](docs/FINAL_REPORT.md).
