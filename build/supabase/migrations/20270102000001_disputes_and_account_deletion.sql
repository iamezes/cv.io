-- Litiges bancaires et suppression de compte.

-- Litiges ----------------------------------------------------------------------
alter type public.order_status add value 'disputed';
create type public.dispute_status as enum ('open', 'won', 'lost');

alter table public.payments
  add column stripe_dispute_id text,
  add column dispute_status public.dispute_status,
  add column lost_cents integer not null default 0 check (lost_cents >= 0);
-- Distingue un accès suspendu par un litige d'un accès révoqué pour une autre raison.
alter table public.user_entitlements add column suspended_by_dispute boolean not null default false;

-- Litige ouvert : accès de la commande suspendus. Gagné : rétablis. Perdu : retirés.
create function public.record_dispute(p_intent text, p_dispute text, p_status public.dispute_status, p_amount integer)
returns text
language plpgsql security definer set search_path = '' as $$
declare p public.payments;
begin
  select * into p from public.payments where stripe_payment_intent_id = p_intent for update;
  if not found then return 'unknown_payment'; end if;
  if p.stripe_dispute_id = p_dispute and (p.dispute_status = p_status or p_status = 'open') then
    return 'unchanged'; -- rejeu, ou ouverture reçue après la clôture
  end if;

  update public.payments set stripe_dispute_id = p_dispute, dispute_status = p_status,
    lost_cents = case when p_status = 'lost' then p_amount else 0 end where id = p.id;

  if p_status = 'won' then
    if p.status <> 'refunded' then
      update public.orders set status = 'paid' where id = p.order_id;
      update public.user_entitlements set revoked_at = null, suspended_by_dispute = false
      where order_id = p.order_id and suspended_by_dispute;
    end if;
  else
    if p.status <> 'refunded' then
      update public.orders set status = 'disputed' where id = p.order_id;
    end if;
    update public.user_entitlements set revoked_at = now(), suspended_by_dispute = true
    where order_id = p.order_id and revoked_at is null;
  end if;

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, label)
  select o.user_id, 'dispute.' || p_status, 'orders', o.id::text, o.offer_name from public.orders o where o.id = p.order_id;
  return p_status::text;
end $$;
revoke execute on function public.record_dispute(text, text, public.dispute_status, integer) from public, anon, authenticated;
grant execute on function public.record_dispute(text, text, public.dispute_status, integer) to service_role;

create or replace function public.fulfill_order(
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
  if o.status in ('paid', 'refunded', 'disputed') then return 'already_' || o.status; end if;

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

create or replace function public.admin_set_access(p_user uuid, p_product uuid, p_granted boolean) returns void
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
    -- Une révocation manuelle l'emporte : gagner un litige ne rouvrira pas cet accès.
    update public.user_entitlements set suspended_by_dispute = false
    where user_id = p_user and product_id = p_product and suspended_by_dispute;
  end if;
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, label, metadata, is_admin)
  values (auth.uid(), case when p_granted then 'access.granted' else 'access.revoked' end,
    'user_entitlements', p_user::text, v_email, jsonb_build_object('acces', v_name), true);
end $$;

create or replace function public.admin_stats() returns jsonb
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
      (select currency, sum(greatest(0, amount_cents - refunded_cents - lost_cents)) total from public.payments group by currency) s),
    'disputes_open', (select count(*) from public.payments where dispute_status = 'open'),
    'lessons_completed', (select count(*) from public.lesson_progress where status = 'completed'),
    'downloads', (select count(*) from public.downloads),
    'months', (select jsonb_agg(jsonb_build_object(
        'month', to_char(m, 'YYYY-MM'),
        'signups', (select count(*) from public.profiles where created_at >= m and created_at < m + interval '1 month'),
        'revenue', (select coalesce(sum(greatest(0, amount_cents - refunded_cents - lost_cents)), 0) from public.payments
                    where currency = 'eur' and created_at >= m and created_at < m + interval '1 month')) order by m)
      from generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') m)
  );
end $$;

-- Suppression de compte ----------------------------------------------------------
-- Progression, favoris, téléchargements et droits disparaissent en cascade. Commandes payées et
-- paiements sont conservés sans lien avec le compte, pour la comptabilité.
-- Déclencheur : la règle vaut aussi pour une suppression faite depuis le tableau de bord Supabase.
create function app.before_profile_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role_id = 'admin' then
    perform 1 from public.profiles where role_id = 'admin' order by id for update;
    if (select count(*) from public.profiles where role_id = 'admin') <= 1 then raise exception 'last_admin'; end if;
  end if;
  delete from public.orders where user_id = old.id and status in ('failed', 'expired');
  delete from public.activity_logs where actor_id = old.id and not is_admin;
  -- Le journal d'administration reste, sans l'email de la personne.
  update public.activity_logs set label = 'Compte supprimé'
  where entity_type in ('profiles', 'user_entitlements') and entity_id = old.id::text;
  insert into public.activity_logs (action, entity_type, entity_id, label, is_admin)
  values ('account.deleted', 'profiles', old.id::text, 'Compte supprimé', true);
  return old;
end $$;
create trigger before_profile_delete before delete on public.profiles
  for each row execute function app.before_profile_delete();
revoke execute on function app.before_profile_delete() from public;
