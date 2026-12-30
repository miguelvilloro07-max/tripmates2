-- TripMates fase 19: endurecimiento tras auditoría. Ejecutar UNA vez, después de fase18.
-- 1) Límite de intentos al unirse con código (contra fuerza bruta).
create table if not exists public.join_attempts (
  user_id uuid primary key,
  attempts int not null default 0,
  window_start timestamptz not null default now()
);
alter table public.join_attempts enable row level security;
revoke all on public.join_attempts from anon, authenticated;
grant select, insert, update, delete on public.join_attempts to service_role;

create or replace function public.join_trip(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t uuid; a public.join_attempts;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  insert into public.join_attempts(user_id) values (auth.uid())
    on conflict (user_id) do update set
      attempts = case when public.join_attempts.window_start < now() - interval '1 hour' then 1 else public.join_attempts.attempts + 1 end,
      window_start = case when public.join_attempts.window_start < now() - interval '1 hour' then now() else public.join_attempts.window_start end
    returning * into a;
  if a.attempts > 20 then raise exception 'Demasiados intentos. Espera una hora.'; end if;
  select id into t from public.trips
    where invite_code = lower(trim(code)) and invite_expires > now() for update;
  if t is null then raise exception 'Código no válido o caducado'; end if;
  insert into public.trip_members values (t, auth.uid()) on conflict do nothing;
  delete from public.join_attempts where user_id = auth.uid();
  return t;
end $$;
revoke execute on function public.join_trip(text) from public, anon;
grant execute on function public.join_trip(text) to authenticated;

-- 2) Nadie firma con el nombre de otro: el nombre sale del perfil.
create or replace function public.set_author_name() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n text;
begin
  if auth.uid() is not null then
    select name into n from public.profiles where id = auth.uid();
    if n is not null and n <> '' then new.author_name := n; end if;
  end if;
  return new;
end $$;
drop trigger if exists author_name on public.trip_messages;
create trigger author_name before insert on public.trip_messages
  for each row execute function public.set_author_name();
drop trigger if exists author_name on public.trip_ideas;
create trigger author_name before insert on public.trip_ideas
  for each row execute function public.set_author_name();
drop trigger if exists author_name on public.proposal_comments;
create trigger author_name before insert on public.proposal_comments
  for each row execute function public.set_author_name();
drop trigger if exists author_name on public.idea_comments;
create trigger author_name before insert on public.idea_comments
  for each row execute function public.set_author_name();

-- 3) Enlaces de propuestas solo https.
alter table public.proposals drop constraint if exists proposals_link_http;
alter table public.proposals add constraint proposals_link_https
  check (link is null or link ~* '^https://');
