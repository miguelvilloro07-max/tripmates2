-- TripMates fase 3. Ejecutar UNA vez, después de schema.sql.
create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('flight','stay','activity')),
  title text not null check (char_length(title) between 1 and 200),
  link text check (link ~* '^https?://' and char_length(link) <= 2000),
  price numeric(12,2) check (price >= 0),
  source text not null default 'manual' check (source in ('manual','osm')),
  data jsonb not null default '{}' check (pg_column_size(data) <= 8000),
  created_at timestamptz not null default now()
);
create index on public.proposals (trip_id, kind);
create unique index on public.proposals (trip_id, link) where source = 'osm';

alter table public.proposals enable row level security;
revoke all on public.proposals from anon, authenticated;
grant select, insert, delete on public.proposals to authenticated;
create policy "ver propuestas" on public.proposals for select to authenticated using (public.is_member(trip_id));
create policy "crear propuestas" on public.proposals for insert to authenticated
  with check (public.is_member(trip_id) and created_by = auth.uid());
create policy "borrar propuestas" on public.proposals for delete to authenticated using (public.is_member(trip_id));

alter publication supabase_realtime add table public.proposals;
