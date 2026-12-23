-- TripMates fase 4. Ejecutar UNA vez, después de fase3.sql.
create table public.polls (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  created_by uuid not null references auth.users on delete cascade,
  topic text not null check (topic in ('destino','fechas','vuelo','alojamiento','actividad','restaurante')),
  question text not null check (char_length(question) between 1 and 200),
  deadline timestamptz not null,
  created_at timestamptz not null default now()
);
create table public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls on delete cascade,
  label text not null check (char_length(label) between 1 and 200),
  proposal_id uuid references public.proposals on delete set null,
  unique (id, poll_id)
);
create table public.votes (
  poll_id uuid not null references public.polls on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  option_id uuid not null,
  primary key (poll_id, user_id), -- un voto por persona
  foreign key (option_id, poll_id) references public.poll_options (id, poll_id) on delete cascade
);
create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  day date, -- null = pendiente
  start_time time,
  title text not null check (char_length(title) between 1 and 200),
  notes text check (char_length(notes) <= 1000),
  category text,
  proposal_id uuid references public.proposals on delete set null,
  lat double precision, lon double precision,
  price numeric(12,2) check (price >= 0),
  position int not null default 0
);

create function public.poll_member(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.polls where id = p and public.is_member(trip_id))
$$;
create function public.check_deadline() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from public.polls where id = new.poll_id and deadline > clock_timestamp()) then
    raise exception 'Votación cerrada';
  end if;
  return new;
end $$;
create trigger vote_deadline before insert or update on public.votes for each row execute function public.check_deadline();

-- Crea la votación y sus opciones a la vez; después no se pueden cambiar
create function public.create_poll(t uuid, topic text, question text, deadline timestamptz, options jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare p uuid;
begin
  if not public.is_member(t) then raise exception 'Sin permiso'; end if;
  if deadline <= now() or jsonb_array_length(options) not between 2 and 20 then raise exception 'Datos no válidos'; end if;
  insert into public.polls (trip_id, created_by, topic, question, deadline)
    values (t, auth.uid(), topic, question, deadline) returning id into p;
  insert into public.poll_options (poll_id, label, proposal_id)
    select p, o->>'label', (select id from public.proposals where id = (o->>'proposal_id')::uuid and trip_id = t)
    from jsonb_array_elements(options) o;
  return p;
end $$;

-- Quien sale del viaje deja de contar en las votaciones abiertas
create function public.drop_votes() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.votes v using public.polls p
    where v.poll_id = p.id and p.trip_id = old.trip_id and v.user_id = old.user_id and p.deadline > now();
  return old;
end $$;
create trigger on_member_removed_votes after delete on public.trip_members for each row execute function public.drop_votes();

revoke execute on function public.poll_member(uuid), public.create_poll(uuid,text,text,timestamptz,jsonb) from public, anon;
grant execute on function public.poll_member(uuid), public.create_poll(uuid,text,text,timestamptz,jsonb) to authenticated;

alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.votes enable row level security;
alter table public.itinerary_items enable row level security;
revoke all on public.polls, public.poll_options, public.votes, public.itinerary_items from anon, authenticated;
grant select, delete on public.polls to authenticated;
grant select on public.poll_options to authenticated;
grant select, insert, update on public.votes to authenticated;
grant select, insert, update, delete on public.itinerary_items to authenticated;

create policy "ver" on public.polls for select to authenticated using (public.is_member(trip_id));
create policy "borrar propia" on public.polls for delete to authenticated using (created_by = auth.uid() and public.is_member(trip_id));
create policy "ver" on public.poll_options for select to authenticated using (public.poll_member(poll_id));
create policy "ver" on public.votes for select to authenticated using (public.poll_member(poll_id));
create policy "votar" on public.votes for insert to authenticated with check (user_id = auth.uid() and public.poll_member(poll_id));
create policy "cambiar" on public.votes for update to authenticated using (user_id = auth.uid() and public.poll_member(poll_id)) with check (user_id = auth.uid() and public.poll_member(poll_id));
create policy "miembros" on public.itinerary_items for all to authenticated using (public.is_member(trip_id)) with check (public.is_member(trip_id));

alter publication supabase_realtime add table public.polls, public.votes, public.itinerary_items;
