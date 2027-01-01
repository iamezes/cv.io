-- BUILD 2.0 — schéma principal
-- Principe : un "product" est une unité de droit d'accès. Une offre vend un ou plusieurs
-- products ; une formation ou ressource payante exige un product.

create schema if not exists app;
grant usage on schema app to anon, authenticated, service_role;

create type public.access_level as enum ('public', 'member', 'product');
create type public.order_status as enum ('pending', 'paid', 'failed', 'expired', 'refunded');
create type public.payment_status as enum ('succeeded', 'partially_refunded', 'refunded');
create type public.progress_status as enum ('in_progress', 'completed');
create type public.difficulty as enum ('debutant', 'intermediaire', 'avance');

-- Comptes ------------------------------------------------------------------
create table public.roles (
  id text primary key,
  label text not null
);
insert into public.roles values ('member', 'Membre'), ('admin', 'Administrateur');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  role_id text not null default 'member' references public.roles,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.profiles (role_id);
create index on public.profiles (created_at desc);

-- Commerce -----------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  tagline text not null default '',
  description text not null default '',
  price_cents integer not null check (price_cents >= 50),
  currency text not null default 'eur' check (currency ~ '^[a-z]{3}$'),
  benefits text[] not null default '{}',
  is_highlighted boolean not null default false,
  deduct_previous boolean not null default true,
  is_published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.offer_products (
  offer_id uuid not null references public.offers on delete cascade,
  product_id uuid not null references public.products on delete restrict,
  primary key (offer_id, product_id)
);
create index on public.offer_products (product_id);

-- offer_name, amount_cents et product_ids sont figés à l'achat.
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles on delete set null,
  email text not null,
  offer_id uuid references public.offers on delete set null,
  offer_name text not null,
  product_ids uuid[] not null,
  amount_cents integer not null check (amount_cents >= 0),
  deducted_cents integer not null default 0 check (deducted_cents >= 0),
  currency text not null,
  -- Accord exprès pour l'accès immédiat et renoncement au droit de rétractation.
  terms_accepted_at timestamptz not null default now(),
  status public.order_status not null default 'pending',
  stripe_session_id text unique,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.orders (user_id, created_at desc);
create index on public.orders (status, created_at desc);
create index on public.orders (offer_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders on delete restrict,
  user_id uuid references public.profiles on delete set null,
  stripe_payment_intent_id text not null unique,
  amount_cents integer not null,
  refunded_cents integer not null default 0,
  currency text not null,
  status public.payment_status not null default 'succeeded',
  receipt_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.payments (order_id);
create index on public.payments (user_id, created_at desc);

-- order_id null = accès accordé manuellement par un administrateur.
create table public.user_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  product_id uuid not null references public.products on delete restrict,
  order_id uuid references public.orders on delete restrict,
  granted_by uuid references public.profiles on delete set null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique nulls not distinct (user_id, product_id, order_id)
);
create index on public.user_entitlements (product_id);
create index on public.user_entitlements (order_id);

-- Idempotence des webhooks.
create table public.stripe_events (
  id text primary key,
  type text not null,
  processed_at timestamptz not null default now()
);

-- Formations ---------------------------------------------------------------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  summary text not null default '',
  description text not null default '',
  image_url text,
  category text not null default '',
  skills text[] not null default '{}',
  access public.access_level not null default 'product',
  product_id uuid references public.products on delete restrict,
  is_published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint courses_product_required check (access <> 'product' or product_id is not null)
);
create index on public.courses (product_id);
create index on public.courses (is_published, position);

create table public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses on delete cascade,
  title text not null,
  summary text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.course_modules (course_id, position);

-- Métadonnées : visibles dans le programme public. Le contenu est dans lesson_contents.
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.course_modules on delete cascade,
  title text not null,
  duration_minutes integer check (duration_minutes > 0),
  is_preview boolean not null default false,
  is_published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.lessons (module_id, position);

create table public.lesson_contents (
  lesson_id uuid primary key references public.lessons on delete cascade,
  body text not null default '',
  video_url text check (video_url is null or video_url ~ '^https://'),
  video_path text,
  updated_at timestamptz not null default now()
);

create table public.lesson_documents (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons on delete cascade,
  title text not null,
  file_path text not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.lesson_documents (lesson_id, position);

create table public.lesson_progress (
  user_id uuid not null references public.profiles on delete cascade,
  lesson_id uuid not null references public.lessons on delete cascade,
  status public.progress_status not null default 'in_progress',
  position_seconds integer not null default 0 check (position_seconds >= 0),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create index on public.lesson_progress (lesson_id);
create index on public.lesson_progress (user_id, updated_at desc);

-- Bibliothèque -------------------------------------------------------------
create table public.resource_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text not null default '',
  category_id uuid not null references public.resource_categories on delete restrict,
  image_url text,
  tags text[] not null default '{}',
  difficulty public.difficulty not null default 'debutant',
  access public.access_level not null default 'product',
  product_id uuid references public.products on delete restrict,
  allow_share boolean not null default false,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint resources_product_required check (access <> 'product' or product_id is not null)
);
create index on public.resources (category_id);
create index on public.resources (product_id);
create index on public.resources (is_published, published_at desc);

create table public.resource_contents (
  resource_id uuid primary key references public.resources on delete cascade,
  content text not null default '',
  instructions text not null default '',
  file_path text,
  updated_at timestamptz not null default now()
);

create table public.user_favorites (
  user_id uuid not null references public.profiles on delete cascade,
  resource_id uuid not null references public.resources on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, resource_id)
);
create index on public.user_favorites (resource_id);

create table public.downloads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  resource_id uuid references public.resources on delete cascade,
  document_id uuid references public.lesson_documents on delete cascade,
  created_at timestamptz not null default now(),
  check (num_nonnulls(resource_id, document_id) = 1)
);
create index on public.downloads (user_id, created_at desc);
create index on public.downloads (resource_id);
create index on public.downloads (document_id);

-- Journal, contenus éditoriaux ---------------------------------------------
create table public.activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  label text not null default '',
  metadata jsonb not null default '{}',
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.activity_logs (actor_id, created_at desc);
create index on public.activity_logs (is_admin, created_at desc);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('inscription','paiement','formations','acces','ressources','support')),
  question text not null,
  answer text not null,
  is_published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.faqs (is_published, position);

-- Un témoignage ne peut pas être publié sans confirmation de son authenticité.
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  author_role text not null default '',
  content text not null,
  consent_confirmed boolean not null default false,
  is_published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint testimonials_consent check (not is_published or consent_confirmed)
);

create table public.showcases (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  image_url text,
  link_url text check (link_url is null or link_url ~ '^https://'),
  is_published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.site_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);
