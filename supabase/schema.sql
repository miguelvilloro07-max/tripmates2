-- TripMates fase 2. Ejecutar UNA vez en Supabase > SQL Editor.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null
);
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  destination text not null check (char_length(destination) between 1 and 80),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  budget numeric(12,2) check (budget >= 0),
  description text check (char_length(description) <= 2000),
  image_path text,
  invite_code text not null unique default substr(replace(gen_random_uuid()::text,'-',''),1,12)
);
create table public.trip_members (
  trip_id uuid references public.trips on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  primary key (trip_id, user_id)
);

-- Perfil automático (también para cuentas ya existentes)
create function public.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles values (new.id, coalesce(nullif(new.raw_user_meta_data->>'name',''), 'Viajero'));
  return new;
end $$;
create trigger on_new_user after insert on auth.users for each row execute function public.new_user();
insert into public.profiles select id, coalesce(raw_user_meta_data->>'name','Viajero') from auth.users;

-- Quien crea un viaje queda como miembro
create function public.add_owner() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.trip_members values (new.id, new.owner_id);
  return new;
end $$;
create trigger on_new_trip after insert on public.trips for each row execute function public.add_owner();

-- Si alguien sale, el código antiguo deja de valer
create function public.new_code() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.trips set invite_code = substr(replace(gen_random_uuid()::text,'-',''),1,12) where id = old.trip_id;
  return old;
end $$;
create trigger on_member_removed after delete on public.trip_members for each row execute function public.new_code();

create function public.is_member(t uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.trip_members where trip_id = t and user_id = auth.uid())
$$;

create function public.join_trip(code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  select id into t from public.trips where invite_code = lower(trim(code));
  if t is null then raise exception 'Código no válido'; end if;
  insert into public.trip_members values (t, auth.uid()) on conflict do nothing;
  return t;
end $$;

revoke execute on function public.is_member(uuid), public.join_trip(text) from public, anon;
grant execute on function public.is_member(uuid), public.join_trip(text) to authenticated;

-- ===== SEGURIDAD (Row Level Security) =====
alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_members enable row level security;

revoke all on public.profiles, public.trips, public.trip_members from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, delete on public.trips to authenticated;
-- owner_id e invite_code no se pueden modificar desde la app
grant update (name, destination, start_date, end_date, budget, description, image_path) on public.trips to authenticated;
grant select, delete on public.trip_members to authenticated;

create policy "ver viajes" on public.trips for select to authenticated using (owner_id = auth.uid() or public.is_member(id));
create policy "crear viajes" on public.trips for insert to authenticated with check (owner_id = auth.uid());
create policy "editar viajes" on public.trips for update to authenticated using (public.is_member(id)) with check (public.is_member(id));
create policy "borrar viajes" on public.trips for delete to authenticated using (owner_id = auth.uid());

create policy "ver miembros" on public.trip_members for select to authenticated using (public.is_member(trip_id));
-- Salir (un invitado) o expulsar (el creador). El creador no puede salir.
create policy "quitar miembros" on public.trip_members for delete to authenticated using (
  exists(select 1 from public.trips t where t.id = trip_id and
    ((user_id = auth.uid() and t.owner_id <> auth.uid()) or (t.owner_id = auth.uid() and user_id <> auth.uid()))));

create policy "ver perfiles" on public.profiles for select to authenticated using (
  id = auth.uid() or exists(select 1 from public.trip_members m where m.user_id = profiles.id));

-- ===== IMÁGENES (privadas, máx. 2 MB) =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-images', 'trip-images', false, 2097152, array['image/jpeg','image/png','image/webp']);
create policy "imagenes de mis viajes" on storage.objects for all to authenticated
  using (bucket_id = 'trip-images' and public.is_member(((storage.foldername(name))[1])::uuid))
  with check (bucket_id = 'trip-images' and public.is_member(((storage.foldername(name))[1])::uuid));

-- ===== SINCRONIZACIÓN =====
alter publication supabase_realtime add table public.trips, public.trip_members;
