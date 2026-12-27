-- TripMates fase 11: tramos por ciudad y vigilancia de precios. Ejecutar UNA vez, después de fase10.sql.
create table public.trip_legs (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  city text not null check (char_length(city) between 2 and 80),
  arrive date not null,
  depart date not null check (depart >= arrive),
  created_at timestamptz not null default now()
);
create index on public.trip_legs (trip_id, arrive);
alter table public.trip_legs enable row level security;
revoke all on public.trip_legs from anon, authenticated;
grant select, insert, delete on public.trip_legs to authenticated;
create policy "ver tramos" on public.trip_legs for select to authenticated using (public.is_member(trip_id));
create policy "crear tramos" on public.trip_legs for insert to authenticated with check (public.is_member(trip_id));
create policy "borrar tramos" on public.trip_legs for delete to authenticated using (public.is_member(trip_id));
alter publication supabase_realtime add table public.trip_legs;

create table public.price_watches (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  proposal_id uuid references public.proposals on delete cascade,
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  link text check (link ~* '^https?://' and char_length(link) <= 2000),
  last_price numeric(12,2) check (last_price >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  checked_at timestamptz
);
create index on public.price_watches (trip_id, active);
alter table public.price_watches enable row level security;
revoke all on public.price_watches from anon, authenticated;
grant select, insert, delete on public.price_watches to authenticated;
create policy "ver vigilancias" on public.price_watches for select to authenticated using (public.is_member(trip_id));
create policy "crear vigilancias" on public.price_watches for insert to authenticated
  with check (public.is_member(trip_id) and created_by = auth.uid());
create policy "borrar vigilancias" on public.price_watches for delete to authenticated using (public.is_member(trip_id));
alter publication supabase_realtime add table public.price_watches;

grant select, insert, update, delete on public.trip_legs to service_role;
grant select, insert, update, delete on public.price_watches to service_role;
