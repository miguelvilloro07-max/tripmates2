-- TripMates fase 15: bote común, compartir en solo lectura y equipaje.
-- Ejecutar UNA vez, después de fase14.sql.
create table public.pot_entries (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  user_name text not null check (char_length(user_name) between 1 and 80),
  kind text not null check (kind in ('in','out')),
  cents int not null check (cents > 0),
  concept text not null check (char_length(concept) between 1 and 120),
  created_at timestamptz not null default now()
);
create index on public.pot_entries (trip_id, created_at);
alter table public.pot_entries enable row level security;
revoke all on public.pot_entries from anon, authenticated;
grant select, insert, delete on public.pot_entries to authenticated;
create policy "ver bote" on public.pot_entries for select to authenticated using (public.is_member(trip_id));
create policy "mover bote" on public.pot_entries for insert to authenticated
  with check (public.is_member(trip_id) and user_id = auth.uid());
create policy "borrar bote propio" on public.pot_entries for delete to authenticated
  using (public.is_member(trip_id) and user_id = auth.uid());
alter publication supabase_realtime add table public.pot_entries;
grant select, insert, update, delete on public.pot_entries to service_role;

-- Equipaje: nuevo tipo de entrada
alter table public.entries drop constraint if exists entries_kind_check;
alter table public.entries add constraint entries_kind_check check (kind in ('task','note','link','packing'));

-- Compartir en solo lectura: token por viaje y función pública que solo
-- devuelve nombre, destino, fechas, ciudades e itinerario. Nada de gastos.
alter table public.trips add column if not exists share_token uuid;
create unique index if not exists trips_share_token_idx on public.trips (share_token) where share_token is not null;

create or replace function public.shared_trip(token uuid) returns jsonb
language sql security definer set search_path = '' stable as $$
  select jsonb_build_object(
    'name', t.name, 'destination', t.destination,
    'start_date', t.start_date, 'end_date', t.end_date,
    'legs', coalesce((select jsonb_agg(jsonb_build_object('city', l.city, 'arrive', l.arrive, 'depart', l.depart) order by l.arrive)
                      from public.trip_legs l where l.trip_id = t.id), '[]'::jsonb),
    'items', coalesce((select jsonb_agg(jsonb_build_object('day', i.day, 'start_time', i.start_time, 'title', i.title) order by i.day, i.position)
                       from public.itinerary_items i where i.trip_id = t.id and i.day is not null), '[]'::jsonb),
    'stays', coalesce((select jsonb_agg(jsonb_build_object('title', p.title) order by p.created_at)
                       from public.proposals p where p.trip_id = t.id and p.kind = 'stay' and p.favorite), '[]'::jsonb)
  ) from public.trips t where t.share_token = token and token is not null
$$;
revoke execute on function public.shared_trip(uuid) from public;
grant execute on function public.shared_trip(uuid) to anon, authenticated;
