# Déploiement

## 1. Supabase

1. Créez un projet dédié, de préférence dans une région européenne.
2. Appliquez les migrations :
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>
   npx supabase db push
   ```
3. Authentication > URL Configuration : `Site URL` = adresse du site. Redirections autorisées : `https://votre-domaine/**`.
4. Authentication > Email : confirmation activée, mot de passe de 8 caractères minimum.
5. Authentication > Email Templates : collez `supabase/templates/confirmation.html` et `recovery.html`. Avec les modèles par défaut, le lien ne fonctionne que dans le navigateur qui a fait la demande.
6. Configurez un serveur SMTP. Celui fourni par Supabase est limité à quelques envois et n'est pas destiné à la production.
7. Reportez le même SMTP dans `SMTP_URL` et `EMAIL_FROM` côté Vercel, pour les emails de bienvenue et d'achat.
8. Storage : vérifiez la taille maximale par fichier de votre formule avant d'envoyer des vidéos.

## 2. Stripe

1. En mode test, créez un webhook vers `https://votre-domaine/api/stripe/webhook`.
2. Événements : `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed`.
3. Les offres n'ont pas à être créées dans Stripe : le prix vient de l'administration.

## 3. Vercel

1. Importez le dépôt avec **Root Directory = `build`**.
2. Ajoutez les variables de `.env.example`, sans `STRIPE_API_BASE`. Seules les variables `NEXT_PUBLIC_` sont visibles du navigateur.
3. Déployez, puis nommez le premier administrateur (voir le README).

## 4. Avant d'ouvrir les ventes

- [ ] Achat complet avec la carte de test `4242 4242 4242 4242`, puis remboursement
- [ ] Emails d'inscription, de mot de passe, de bienvenue et d'achat reçus
- [ ] Pages légales complétées à partir de `content/legal`, relues par un professionnel du droit, publiées dans `/admin/contenus`
- [ ] Médiateur de la consommation choisi, question de la rétractation en ligne tranchée
- [ ] Email de contact et chaîne YouTube vérifiés dans `/admin/contenus`
- [ ] Formations et ressources chargées
- [ ] Avantages des offres conformes au contenu réellement chargé (nombre de chapitres et de skills)
- [ ] Offres publiées
- [ ] Clés et webhook Stripe passés en mode réel
- [ ] Sauvegardes Supabase activées
