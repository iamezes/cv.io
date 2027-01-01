-- Aides d'autorisation (schéma app, non exposé par l'API) --------------------
create function app.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role_id = 'admin');
$$;

create function app.has_product(p_product uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_entitlements
    where user_id = (select auth.uid()) and product_id = p_product and revoked_at is null
  );
$$;

-- Règle d'accès unique pour formations et ressources.
create function app.can_access(p_access public.access_level, p_product uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case p_access
    when 'public' then true
    when 'member' then (select auth.uid()) is not null
    else app.has_product(p_product)
  end;
$$;

create function app.can_read_lesson(p_lesson uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.is_admin() or exists (
    select 1 from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    where l.id = p_lesson and l.is_published and c.is_published
      and (l.is_preview or app.can_access(c.access, c.product_id))
  );
$$;

create function app.can_read_resource(p_resource uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.is_admin() or exists (
    select 1 from public.resources r
    where r.id = p_resource and r.is_published and app.can_access(r.access, r.product_id)
  );
$$;

-- Déclencheurs génériques ----------------------------------------------------
create function app.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create function app.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data->>'full_name', ''), 120));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function app.handle_new_user();

create function app.sync_user_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function app.sync_user_email();

-- Journalise toute écriture sur les tables administrées, quel que soit le code appelant.
create function app.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb := to_jsonb(coalesce(new, old));
  changed jsonb := '{}';
begin
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_agg(n.key), '[]') into changed
    from jsonb_each(to_jsonb(new)) n
    where n.value is distinct from to_jsonb(old)->n.key and n.key <> 'updated_at';
    if changed = '[]' then return null; end if;
  end if;
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, label, metadata, is_admin)
  values (
    (select id from public.profiles where id = auth.uid()),
    lower(tg_op), tg_table_name,
    coalesce(r->>'id', r->>'key', r->>'lesson_id', r->>'resource_id', r->>'offer_id'),
    left(coalesce(r->>'title', r->>'name', r->>'question', r->>'author', r->>'key', ''), 200),
    case when tg_op = 'UPDATE' then jsonb_build_object('champs', changed) else '{}'::jsonb end,
    true);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','products','offers','orders','payments','courses','course_modules','lessons',
    'lesson_contents','lesson_documents','lesson_progress','resource_categories','resources','resource_contents',
    'faqs','testimonials','showcases','site_settings'] loop
    execute format('create trigger touch before update on public.%I for each row execute function app.touch_updated_at()', t);
  end loop;
  foreach t in array array['products','offers','offer_products','courses','course_modules','lessons','lesson_contents',
    'lesson_documents','resource_categories','resources','resource_contents','faqs','testimonials','showcases','site_settings'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function app.audit()', t);
  end loop;
end $$;

create function app.set_published_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.is_published and new.published_at is null then new.published_at := now(); end if;
  return new;
end $$;
create trigger set_published_at before insert or update on public.resources
  for each row execute function app.set_published_at();

-- Progression : une leçon terminée ne redevient pas "en cours" en la rouvrant.
create function app.guard_progress() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.status = 'completed' then
    new.status := 'completed';
    new.completed_at := old.completed_at;
  elsif new.status = 'completed' then
    new.completed_at := now();
    insert into public.activity_logs (actor_id, action, entity_type, entity_id, label)
    select new.user_id, 'lesson.completed', 'lessons', l.id::text, l.title from public.lessons l where l.id = new.lesson_id;
  else
    new.completed_at := null;
  end if;
  return new;
end $$;
create trigger guard_progress before insert or update on public.lesson_progress
  for each row execute function app.guard_progress();

create function app.log_download() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, label)
  select new.user_id, 'resource.downloaded', 'resources', r.id::text, r.name
    from public.resources r where r.id = new.resource_id
  union all
  select new.user_id, 'document.downloaded', 'lesson_documents', d.id::text, d.title
    from public.lesson_documents d where d.id = new.document_id;
  return null;
end $$;
create trigger log_download after insert on public.downloads
  for each row execute function app.log_download();

-- RPC membre -----------------------------------------------------------------
create function public.touch_last_seen() returns void
language sql security definer set search_path = '' as $$
  update public.profiles set last_seen_at = now()
  where id = auth.uid() and (last_seen_at is null or last_seen_at < now() - interval '15 minutes');
$$;

create function public.track_resource_view(p_resource uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not app.can_read_resource(p_resource) then return; end if;
  if exists (select 1 from public.activity_logs where actor_id = auth.uid() and action = 'resource.viewed'
             and entity_id = p_resource::text and created_at > now() - interval '1 hour') then return; end if;
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, label)
  select auth.uid(), 'resource.viewed', 'resources', r.id::text, r.name from public.resources r where r.id = p_resource;
end $$;

-- Progression par formation ; un membre ne lit que la sienne.
create function public.course_progress(p_user uuid)
returns table (course_id uuid, total integer, completed integer, last_lesson_id uuid, last_activity timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id, count(l.id)::int, count(p.lesson_id) filter (where p.status = 'completed')::int,
    (array_agg(l.id order by p.updated_at desc) filter (where p.lesson_id is not null))[1],
    max(p.updated_at)
  from public.courses c
  join public.course_modules m on m.course_id = c.id
  join public.lessons l on l.module_id = m.id and l.is_published
  left join public.lesson_progress p on p.lesson_id = l.id and p.user_id = p_user
  where c.is_published and (p_user = auth.uid() or app.is_admin())
  group by c.id;
$$;

-- Identifiants des products détenus par l'utilisateur courant.
create function public.my_products() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct product_id from public.user_entitlements where user_id = auth.uid() and revoked_at is null;
$$;

-- RPC administrateur -----------------------------------------------------------
create function public.admin_set_role(p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_old text; v_email text;
begin
  if not app.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  -- Verrou : deux rétrogradations simultanées ne doivent pas supprimer le dernier administrateur.
  perform 1 from public.profiles where role_id = 'admin' order by id for update;
  select role_id, email into v_old, v_email from public.profiles where id = p_user;
  if not found then raise exception 'user_not_found'; end if;
  if v_old = p_role then return; end if;
  if v_old = 'admin' and (select count(*) from public.profiles where role_id = 'admin') <= 1 then
    raise exception 'last_admin';
  end if;
  update public.profiles set role_id = p_role where id = p_user;
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, label, metadata, is_admin)
  values (auth.uid(), 'role.changed', 'profiles', p_user::text, v_email, jsonb_build_object('de', v_old, 'vers', p_role), true);
end $$;

create function public.admin_set_access(p_user uuid, p_product uuid, p_granted boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_email text; v_name text;
begin
  if not app.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select email into v_email from public.profiles where id = p_user;
  select name into v_name from public.products where id = p_product;
  if v_email is null or v_name is null then raise exception 'not_found'; end if;
  if p_granted then
    insert into public.user_entitlements (user_id, product_id, order_id, granted_by)
    values (p_user, p_product, null, auth.uid())
    on conflict (user_id, product_id, order_id) do update
      set revoked_at = null, granted_at = now(), granted_by = excluded.granted_by;
  else
    -- Révoque toutes les sources, achats compris.
    update public.user_entitlements set revoked_at = now()
    where user_id = p_user and product_id = p_product and revoked_at is null;
  end if;
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, label, metadata, is_admin)
  values (auth.uid(), case when p_granted then 'access.granted' else 'access.revoked' end,
    'user_entitlements', p_user::text, v_email, jsonb_build_object('acces', v_name), true);
end $$;

-- Enregistre l'offre et ses droits dans une seule transaction.
create function public.admin_set_offer_products(p_offer uuid, p_products uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from public.offer_products where offer_id = p_offer and product_id <> all(p_products);
  insert into public.offer_products select p_offer, unnest(p_products) on conflict do nothing;
end $$;

create function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'active_members', (select count(*) from public.profiles where last_seen_at > now() - interval '30 days'),
    'courses', (select count(*) from public.courses where is_published),
    'courses_draft', (select count(*) from public.courses where not is_published),
    'resources', (select count(*) from public.resources where is_published),
    'resources_draft', (select count(*) from public.resources where not is_published),
    'orders_paid', (select count(*) from public.orders where status = 'paid'),
    'orders_pending', (select count(*) from public.orders where status = 'pending'),
    'revenue', (select coalesce(jsonb_object_agg(currency, total), '{}') from
      (select currency, sum(amount_cents - refunded_cents) total from public.payments group by currency) s),
    'lessons_completed', (select count(*) from public.lesson_progress where status = 'completed'),
    'downloads', (select count(*) from public.downloads),
    'months', (select jsonb_agg(jsonb_build_object(
        'month', to_char(m, 'YYYY-MM'),
        'signups', (select count(*) from public.profiles where created_at >= m and created_at < m + interval '1 month'),
        'revenue', (select coalesce(sum(amount_cents - refunded_cents), 0) from public.payments
                    where currency = 'eur' and created_at >= m and created_at < m + interval '1 month')) order by m)
      from generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') m)
  );
end $$;

-- RPC Stripe : service_role uniquement ---------------------------------------
create function public.fulfill_order(
  p_event text, p_order uuid, p_session text, p_intent text,
  p_amount integer, p_currency text, p_receipt text
) returns text
language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  insert into public.stripe_events (id, type) values (p_event, 'fulfill') on conflict do nothing;
  if not found then return 'duplicate'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'order_not_found'; end if;
  if o.stripe_session_id is distinct from p_session then raise exception 'session_mismatch'; end if;
  if o.amount_cents <> p_amount or o.currency <> lower(p_currency) then raise exception 'amount_mismatch'; end if;
  if o.status in ('paid', 'refunded') then return 'already_' || o.status; end if;

  update public.orders set status = 'paid', paid_at = now() where id = o.id;
  insert into public.payments (order_id, user_id, stripe_payment_intent_id, amount_cents, currency, receipt_url)
  values (o.id, o.user_id, p_intent, p_amount, lower(p_currency), p_receipt);
  if o.user_id is not null then
    insert into public.user_entitlements (user_id, product_id, order_id)
    select o.user_id, p.id, o.id from public.products p where p.id = any(o.product_ids)
    on conflict do nothing;
  end if;
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, label)
  values (o.user_id, 'order.paid', 'orders', o.id::text, o.offer_name);
  return 'fulfilled';
end $$;

-- p_refunded est le cumul remboursé fourni par Stripe, donc rejouable sans risque.
create function public.record_refund(p_intent text, p_refunded integer) returns text
language plpgsql security definer set search_path = '' as $$
declare p public.payments; v_full boolean;
begin
  select * into p from public.payments where stripe_payment_intent_id = p_intent for update;
  if not found then return 'unknown_payment'; end if;
  if p_refunded <= p.refunded_cents then return 'unchanged'; end if;
  v_full := p_refunded >= p.amount_cents;
  update public.payments set refunded_cents = p_refunded,
    status = case when v_full then 'refunded'::public.payment_status else 'partially_refunded' end where id = p.id;
  if v_full then
    update public.orders set status = 'refunded' where id = p.order_id;
    update public.user_entitlements set revoked_at = now() where order_id = p.order_id and revoked_at is null;
  end if;
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, label)
  select o.user_id, case when v_full then 'order.refunded' else 'order.partially_refunded' end, 'orders', o.id::text, o.offer_name
  from public.orders o where o.id = p.order_id;
  return case when v_full then 'refunded' else 'partially_refunded' end;
end $$;

-- Par défaut PostgreSQL donne EXECUTE à tous : on ne laisse que le nécessaire.
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema app from public;
grant execute on function app.is_admin(), app.has_product(uuid), app.can_access(public.access_level, uuid),
  app.can_read_lesson(uuid), app.can_read_resource(uuid) to anon, authenticated, service_role;
grant execute on function public.touch_last_seen(), public.track_resource_view(uuid), public.course_progress(uuid),
  public.my_products(), public.admin_set_role(uuid, text), public.admin_set_access(uuid, uuid, boolean),
  public.admin_set_offer_products(uuid, uuid[]), public.admin_stats() to authenticated;
grant execute on function public.fulfill_order(text, uuid, text, text, integer, text, text),
  public.record_refund(text, integer) to service_role;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
