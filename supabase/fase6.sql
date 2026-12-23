-- TripMates fase 6. Ejecutar UNA vez, después de fase5.sql.
create table public.entries (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  created_by uuid not null default auth.uid(), created_at timestamptz not null default now(),
  kind text not null check (kind in ('task','note','link')),
  title text not null check (char_length(title) between 1 and 200),
  body text check (char_length(body) <= 4000),
  url text check (url ~* '^https?://' and char_length(url) <= 2000),
  assignee uuid, due date, done boolean not null default false,
  priority text not null default 'media' check (priority in ('baja','media','alta'))
);
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  created_by uuid not null default auth.uid(), created_at timestamptz not null default now(),
  category text not null check (category in ('reserva','billete','confirmación','entrada','otro')),
  name text not null check (char_length(name) between 1 and 200),
  path text not null unique,
  check (path like trip_id::text || '/%')
);
alter table public.entries enable row level security;
alter table public.documents enable row level security;
revoke all on public.entries, public.documents from anon, authenticated;
grant select, insert, delete on public.entries, public.documents to authenticated;
grant update (title, body, url, assignee, due, done, priority) on public.entries to authenticated;
create policy "miembros" on public.entries for all to authenticated using (public.is_member(trip_id)) with check (public.is_member(trip_id));
create policy "miembros" on public.documents for all to authenticated using (public.is_member(trip_id)) with check (public.is_member(trip_id));

-- Favoritos (compartidos) y coordenadas de propuestas
alter table public.proposals add column favorite boolean not null default false;
grant update (favorite, data) on public.proposals to authenticated;
create policy "editar propuestas" on public.proposals for update to authenticated using (public.is_member(trip_id)) with check (public.is_member(trip_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 10485760, array['application/pdf','image/jpeg','image/png','image/webp']);
create policy "documentos de mis viajes" on storage.objects for all to authenticated
  using (bucket_id = 'documents' and public.is_member(((storage.foldername(name))[1])::uuid))
  with check (bucket_id = 'documents' and public.is_member(((storage.foldername(name))[1])::uuid));

-- Duplicar: sin gastos, pagos, documentos, votaciones ni imagen
create function public.duplicate_trip(t uuid, new_start date) returns uuid language plpgsql security definer set search_path = '' as $$
declare n uuid; shift int;
begin
  if not public.is_member(t) then raise exception 'Sin permiso'; end if;
  select new_start - start_date into shift from public.trips where id = t;
  insert into public.trips (owner_id, name, destination, start_date, end_date, budget, description)
    select auth.uid(), left(name || ' (copia)', 80), destination, new_start, end_date + shift, budget, description
    from public.trips where id = t returning id into n;
  insert into public.proposals (id, trip_id, created_by, kind, title, link, price, source, data, favorite)
    select md5(n::text || id::text)::uuid, n, auth.uid(), kind, title, link, price, source, data, favorite from public.proposals where trip_id = t;
  insert into public.itinerary_items (trip_id, day, start_time, title, notes, category, proposal_id, lat, lon, price, position)
    select n, day + shift, start_time, title, notes, category, case when proposal_id is not null then md5(n::text || proposal_id::text)::uuid end, lat, lon, price, position
    from public.itinerary_items where trip_id = t;
  insert into public.entries (trip_id, created_by, kind, title, body, url, due, priority)
    select n, auth.uid(), kind, title, body, url, due + shift, priority from public.entries where trip_id = t;
  insert into public.budget_lines select n, category, cents from public.budget_lines where trip_id = t;
  return n;
end $$;
revoke execute on function public.duplicate_trip(uuid, date) from public, anon;
grant execute on function public.duplicate_trip(uuid, date) to authenticated;
alter publication supabase_realtime add table public.entries, public.documents;
