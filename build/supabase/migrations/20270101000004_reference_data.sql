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

-- Offres en brouillon : tarifs de référence, à confirmer puis publier depuis l'administration.
-- Seuls les droits marqués "Oui" dans le cahier des charges sont reliés.
insert into public.offers (slug, name, price_cents, is_highlighted, position) values
  ('fondations', 'Fondations', 9700, false, 1), ('coffre', 'Le Coffre', 26700, true, 2);
insert into public.offer_products
  select o.id, p.id from public.offers o join public.products p on
    (o.slug = 'fondations' and p.slug = 'formation-principale') or
    (o.slug = 'coffre' and p.slug in ('formation-principale','ressources-avancees','workflows-avances','agents-ia'));
