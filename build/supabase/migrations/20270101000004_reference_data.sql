-- Données de référence issues du cahier des charges. Aucune formation, ressource ou témoignage fictif.
insert into public.resource_categories (slug, name, position) values
  ('prompts', 'Prompts', 1), ('skills', 'Skills IA', 2), ('agents', 'Agents IA', 3),
  ('workflows', 'Workflows', 4), ('templates', 'Templates', 5), ('guides', 'Guides', 6),
  ('documents', 'Documents', 7), ('outils', 'Outils', 8), ('metiers', 'Ressources métier', 9);

insert into public.products (slug, name, description) values
  ('formation-principale', 'Formation principale', 'Accès à la formation principale'),
  ('bibliotheque-skills', 'Bibliothèque de skills', 'Accès aux skills IA'),
  ('ressources-avancees', 'Ressources avancées', 'Accès aux ressources avancées'),
  ('workflows-avances', 'Workflows avancés', 'Accès aux workflows avancés'),
  ('agents-ia', 'Agents IA', 'Accès aux agents IA');

-- Offres relevées sur le site de référence le 1er janvier 2027. Elles restent en brouillon tant que
-- les contenus promis ne sont pas chargés. L'avantage « Ton cours dans Claude et ChatGPT » n'est pas
-- repris : ce connecteur n'existe pas dans BUILD 2.0.
insert into public.offers (slug, name, tagline, price_cents, is_highlighted, position, benefits) values
  ('fondations', 'Fondations', 'Pour poser le socle business', 9700, false, 1, array[
    'L''école du business en entier', 'Ta machine à vidéos sans visage',
    'La carte de chaque business, de l''e-commerce à l''application', '8 skills prêts à l''emploi',
    'Un premier chapitre dans chaque métier']),
  ('coffre', 'LE COFFRE', 'Pour le prestataire et le spécialiste métier', 26700, true, 2, array[
    'Les 152 chapitres, dans 21 modules', 'E-commerce, SaaS, agence, app : chaque boucle',
    'Les vidéos des métiers, au fil des sorties', 'Des agents IA qui travaillent pour toi',
    'Les 10 skills, avec ORACLE']);
insert into public.offer_products
  select o.id, p.id from public.offers o join public.products p on
    (o.slug = 'fondations' and p.slug in ('formation-principale', 'bibliotheque-skills')) or
    (o.slug = 'coffre');

-- Questions du site de référence. Celle qui annonce des volumes de contenu reste en brouillon.
insert into public.faqs (category, position, is_published, question, answer) values
  ('formations', 1, true, 'BUILD, c''est pour qui ?', 'Pour trois profils : celui qui débute en business et veut comprendre comment ça marche vraiment, celui qui a déjà les outils mais pas de client, et celui qui a un métier et veut en faire un service avec l''IA. Si tu cherches un revenu passif en quelques semaines, ce n''est pas pour toi.'),
  ('ressources', 2, true, 'C''est quoi un skill ?', 'Un skill est un fichier d''instructions que ton assistant IA (Claude, ChatGPT) relit à chaque tâche. Tu écris ta méthode une fois, il l''applique à chaque fois.'),
  ('support', 3, true, 'Qui est derrière BUILD ?', 'BUILD est la branche formation d''Orsayn, une agence IA qui travaille avec ces skills.'),
  ('paiement', 4, true, 'C''est un paiement unique ou un abonnement ?', 'Un paiement unique. Pas d''abonnement, pas de frais qui reviennent chaque mois. Ton accès est à vie.'),
  ('paiement', 5, false, 'Quelle différence entre Fondations et LE COFFRE ?', 'Fondations t''ouvre toute l''école du business, la machine à vidéos sans visage et le premier chapitre de chaque métier. LE COFFRE ajoute la suite de chaque métier, avec les workflows, les boucles et les agents, soit 152 chapitres en tout au lieu de 64, et les 10 skills dont ORACLE.'),
  ('formations', 6, true, 'Je n''ai aucune compétence technique. C''est fait pour moi ?', 'Oui. Les premiers modules parlent des gens, du marché et de l''offre avant de parler d''outils, et tu n''as pas besoin de savoir coder. Tu dois accepter de choisir un problème, de produire quelque chose et de le tester.'),
  ('paiement', 7, true, 'Je peux commencer par Fondations et passer à LE COFFRE plus tard ?', 'Oui, quand tu veux. Tu paies seulement la différence.'),
  ('acces', 8, true, 'Comment j''accède à BUILD après avoir payé ?', 'Tu paies sur Stripe, puis ton accès apparaît en quelques instants dans ton espace. Sinon, écris-nous.'),
  ('inscription', 9, true, 'Le compte est-il gratuit ?', 'Oui. Le compte et les ressources en accès libre sont gratuits. La formation est payante.'),
  ('formations', 10, true, 'BUILD garantit des clients ou des revenus ?', 'Non. BUILD te donne un cadre, des méthodes et des skills pour construire et proposer. Le marché, la vente, la livraison et ton travail restent déterminants.');
