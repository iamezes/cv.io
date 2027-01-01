-- Import de contenus et fichiers inutilisés.

-- Import d'une formation, en une transaction : tout passe ou rien. Exécuté avec les droits de
-- l'appelant, donc soumis au RLS. Une formation existante garde sa fiche ; seuls les modules
-- dont le titre n'y figure pas encore sont ajoutés, ce qui rend un second import sans effet.
create function public.admin_import_course(p_course jsonb, p_publish boolean default false) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  c public.courses;
  created boolean := false;
  visible boolean;
  m jsonb; l jsonb; m_id uuid; l_id uuid; m_pos integer; l_pos integer;
  n_modules integer := 0; n_lessons integer := 0;
begin
  if not app.is_admin() then raise exception 'forbidden'; end if;
  select * into c from public.courses where slug = p_course->>'slug' for update;
  if not found then
    insert into public.courses (slug, title, summary, description, category, skills, access, product_id, position)
    values (p_course->>'slug', p_course->>'title', p_course->>'summary', p_course->>'description', p_course->>'category',
      array(select jsonb_array_elements_text(p_course->'skills')), (p_course->>'access')::public.access_level,
      (select id from public.products where slug = p_course->>'product'),
      (select coalesce(max(position), 0) + 1 from public.courses))
    returning * into c;
    created := true;
  end if;
  -- Dans une formation en brouillon, les chapitres sont prêts : publier la formation suffit.
  visible := not c.is_published or p_publish;
  select coalesce(max(position), 0) into m_pos from public.course_modules where course_id = c.id;

  for m in select value from jsonb_array_elements(p_course->'modules') loop
    continue when exists (select 1 from public.course_modules x where x.course_id = c.id and lower(x.title) = lower(m->>'title'));
    m_pos := m_pos + 1;
    insert into public.course_modules (course_id, title, summary, position)
    values (c.id, m->>'title', m->>'summary', m_pos) returning id into m_id;
    n_modules := n_modules + 1;
    l_pos := 0;
    for l in select value from jsonb_array_elements(m->'lessons') loop
      l_pos := l_pos + 1;
      insert into public.lessons (module_id, title, duration_minutes, is_preview, is_published, position)
      values (m_id, l->>'title', (l->>'duration')::integer, (l->>'preview')::boolean, visible, l_pos) returning id into l_id;
      insert into public.lesson_contents (lesson_id, body, video_url) values (l_id, l->>'body', l->>'video');
      n_lessons := n_lessons + 1;
    end loop;
  end loop;
  return jsonb_build_object('id', c.id, 'created', created, 'modules', n_modules, 'lessons', n_lessons);
end $$;

-- Une ressource dont l'identifiant existe déjà est laissée telle quelle.
create function public.admin_import_resource(p_resource jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare r_id uuid;
begin
  if not app.is_admin() then raise exception 'forbidden'; end if;
  select id into r_id from public.resources where slug = p_resource->>'slug';
  if found then return jsonb_build_object('id', r_id, 'created', false); end if;
  insert into public.resources (slug, name, description, category_id, difficulty, tags, access, product_id)
  values (p_resource->>'slug', p_resource->>'name', p_resource->>'description',
    (select id from public.resource_categories where slug = p_resource->>'category'),
    (p_resource->>'difficulty')::public.difficulty, array(select jsonb_array_elements_text(p_resource->'tags')),
    (p_resource->>'access')::public.access_level, (select id from public.products where slug = p_resource->>'product'))
  returning id into r_id;
  insert into public.resource_contents (resource_id, content, instructions)
  values (r_id, p_resource->>'content', p_resource->>'instructions');
  return jsonb_build_object('id', r_id, 'created', true);
end $$;

-- Fichiers envoyés depuis l'administration et plus cités nulle part. Le délai d'un jour protège un
-- formulaire en cours de saisie ; le format du nom exclut les fichiers déposés par un autre moyen.
create function public.admin_orphan_files() returns table (bucket text, path text, size bigint, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_admin() then raise exception 'forbidden'; end if;
  return query
  with refs as materialized (
    select concat_ws(' ', x.body, x.video_url, x.video_path) as t from public.lesson_contents x
    union all select x.file_path from public.lesson_documents x
    union all select concat_ws(' ', x.content, x.instructions, x.file_path) from public.resource_contents x
    union all select concat_ws(' ', x.image_url, x.description) from public.resources x
    union all select concat_ws(' ', x.image_url, x.description, x.summary) from public.courses x
    union all select x.summary from public.course_modules x
    union all select concat_ws(' ', x.image_url, x.link_url, x.description) from public.showcases x
    union all select x.answer from public.faqs x
    union all select x.description from public.offers x
    union all select x.content from public.testimonials x
    union all select x.value from public.site_settings x
  )
  select o.bucket_id::text, o.name::text, coalesce((o.metadata->>'size')::bigint, 0), o.created_at
  from storage.objects o
  where o.bucket_id in ('media', 'private')
    and o.name ~ '^[0-9]{4}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-'
    and o.created_at < now() - interval '1 day'
    and not exists (select 1 from refs where strpos(refs.t, o.name) > 0)
  order by o.created_at;
end $$;

revoke execute on function public.admin_import_course(jsonb, boolean), public.admin_import_resource(jsonb), public.admin_orphan_files() from public, anon;
grant execute on function public.admin_import_course(jsonb, boolean), public.admin_import_resource(jsonb), public.admin_orphan_files() to authenticated;
