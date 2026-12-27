-- TripMates: buscador de vuelos. Ejecutar UNA vez, después de fase8.sql.
create table public.flight_cache (key text primary key, body jsonb not null, created_at timestamptz not null default now());
create table public.flight_usage (user_id uuid not null, at timestamptz not null default now());
create index on public.flight_usage (at);
alter table public.flight_cache enable row level security;
alter table public.flight_usage enable row level security;
revoke all on public.flight_cache, public.flight_usage from anon, authenticated; -- solo la función
grant all on public.flight_cache, public.flight_usage to service_role;

create function public.take_flight_search(u uuid) returns text language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(727201);
  delete from public.flight_cache where created_at < now() - interval '3 hours';
  if (select count(*) from public.flight_usage where at >= date_trunc('month', now())) >= 240 then return 'month'; end if;
  if (select count(*) from public.flight_usage where at > now() - interval '1 hour') >= 45 then return 'hour'; end if;
  if (select count(*) from public.flight_usage where user_id = u and at > now() - interval '1 day') >= 12 then return 'user'; end if;
  insert into public.flight_usage (user_id) values (u);
  return 'ok';
end $$;
revoke execute on function public.take_flight_search(uuid) from public, anon, authenticated;
grant execute on function public.take_flight_search(uuid) to service_role;

alter table public.proposals drop constraint proposals_source_check;
alter table public.proposals add constraint proposals_source_check check (source in ('manual','osm','google'));
create unique index proposals_vuelo on public.proposals (trip_id, (data->>'vuelo')) where kind = 'flight';
