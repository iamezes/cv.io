-- Row Level Security. Aucune policy = aucun accès (hors service_role).
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
    -- Les droits sont accordés explicitement ci-dessous.
    execute format('revoke all on public.%I from anon, authenticated', t.tablename);
    execute format('grant all on public.%I to service_role', t.tablename);
  end loop;
end $$;

-- Profils : un membre ne peut modifier que son nom (droit de colonne), jamais son rôle.
grant select on public.roles, public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;
create policy read_roles on public.roles for select to authenticated using (true);
create policy read_own_profile on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select app.is_admin()));
create policy update_own_profile on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Achats et droits : lecture seule. Écriture par les RPC vérifiées uniquement.
grant select on public.orders, public.payments, public.user_entitlements, public.activity_logs to authenticated;
create policy read_own_orders on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select app.is_admin()));
create policy read_own_payments on public.payments for select to authenticated
  using (user_id = (select auth.uid()) or (select app.is_admin()));
create policy read_own_entitlements on public.user_entitlements for select to authenticated
  using (user_id = (select auth.uid()) or (select app.is_admin()));
create policy read_logs on public.activity_logs for select to authenticated
  using ((actor_id = (select auth.uid()) and not is_admin) or (select app.is_admin()));

-- Données personnelles de l'utilisateur.
grant select, insert, update on public.lesson_progress to authenticated;
create policy read_progress on public.lesson_progress for select to authenticated
  using (user_id = (select auth.uid()) or (select app.is_admin()));
create policy insert_progress on public.lesson_progress for insert to authenticated
  with check (user_id = (select auth.uid()) and app.can_read_lesson(lesson_id));
create policy update_progress on public.lesson_progress for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and app.can_read_lesson(lesson_id));

grant select, insert, delete on public.user_favorites to authenticated;
create policy read_favorites on public.user_favorites for select to authenticated using (user_id = (select auth.uid()));
create policy add_favorites on public.user_favorites for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.resources r where r.id = resource_id));
create policy remove_favorites on public.user_favorites for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert on public.downloads to authenticated;
create policy read_downloads on public.downloads for select to authenticated
  using (user_id = (select auth.uid()) or (select app.is_admin()));
create policy add_downloads on public.downloads for insert to authenticated with check (
  user_id = (select auth.uid())
  and (resource_id is null or app.can_read_resource(resource_id))
  and (document_id is null or exists (select 1 from public.lesson_documents d where d.id = document_id)));

-- Contenus : lecture publique des éléments publiés, écriture administrateur.
do $$
declare t text;
begin
  foreach t in array array['products','offers','offer_products','courses','course_modules','lessons','lesson_contents',
    'lesson_documents','resource_categories','resources','resource_contents','faqs','testimonials','showcases','site_settings'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy admin_insert on public.%I for insert to authenticated with check ((select app.is_admin()))', t);
    execute format('create policy admin_update on public.%I for update to authenticated using ((select app.is_admin())) with check ((select app.is_admin()))', t);
    execute format('create policy admin_delete on public.%I for delete to authenticated using ((select app.is_admin()))', t);
  end loop;
  foreach t in array array['offers','courses','resources','faqs','testimonials','showcases'] loop
    execute format('create policy read_published on public.%I for select using (is_published or (select app.is_admin()))', t);
  end loop;
  foreach t in array array['products','resource_categories','site_settings'] loop
    execute format('create policy read_all on public.%I for select using (true)', t);
  end loop;
end $$;

create policy read_offer_products on public.offer_products for select
  using (exists (select 1 from public.offers o where o.id = offer_id));
create policy read_modules on public.course_modules for select
  using (exists (select 1 from public.courses c where c.id = course_id));
create policy read_lessons on public.lessons for select
  using ((select app.is_admin()) or (is_published and exists (select 1 from public.course_modules m where m.id = module_id)));
create policy read_lesson_contents on public.lesson_contents for select using (app.can_read_lesson(lesson_id));
create policy read_lesson_documents on public.lesson_documents for select using (app.can_read_lesson(lesson_id));
create policy read_resource_contents on public.resource_contents for select using (app.can_read_resource(resource_id));

-- Stockage -------------------------------------------------------------------
-- "media" : images publiques. "private" : vidéos et documents, servis par URL signée après contrôle.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('media', 'media', true, 5242880, array['image/png','image/jpeg','image/webp','image/avif']),
  ('private', 'private', false, null, null)
on conflict (id) do nothing;
create policy admin_read_files on storage.objects for select to authenticated
  using (bucket_id in ('media','private') and (select app.is_admin()));
create policy admin_add_files on storage.objects for insert to authenticated
  with check (bucket_id in ('media','private') and (select app.is_admin()));
create policy admin_delete_files on storage.objects for delete to authenticated
  using (bucket_id in ('media','private') and (select app.is_admin()));
