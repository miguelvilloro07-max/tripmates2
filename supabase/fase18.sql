-- TripMates fase 18: endurecimiento de seguridad. Ejecutar UNA vez, después de fase17.sql.
-- 1) Nada accesible sin sesión salvo la función de compartir en solo lectura.
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from anon;
grant execute on function public.shared_trip(uuid) to anon;
-- 2) Los enlaces guardados solo pueden ser http/https (evita javascript: y similares).
alter table public.proposals drop constraint if exists proposals_link_http;
alter table public.proposals add constraint proposals_link_http
  check (link is null or link ~* '^https?://');
-- 3) Caducidad de invitaciones: las antiguas sin fecha caducan en 7 días.
update public.trips set invite_expires = now() + interval '7 days' where invite_expires is null;
-- 4) Índices para que las políticas de miembro no escaneen tablas enteras.
create index if not exists trip_members_trip_idx on public.trip_members (trip_id, user_id);
create index if not exists proposals_trip_kind_idx on public.proposals (trip_id, kind);
create index if not exists expenses_trip_idx on public.expenses (trip_id, created_at desc);
