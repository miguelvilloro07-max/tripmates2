-- TripMates fase 13: chat del grupo. Ejecutar UNA vez, después de fase12.sql.
create table public.trip_messages (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  author_id uuid references auth.users on delete set null,
  author_name text not null check (char_length(author_name) between 1 and 80),
  body text not null check (char_length(body) between 1 and 2000),
  is_muse boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.trip_messages (trip_id, created_at);
alter table public.trip_messages enable row level security;
revoke all on public.trip_messages from anon, authenticated;
grant select, insert, delete on public.trip_messages to authenticated;
create policy "ver mensajes" on public.trip_messages for select to authenticated using (public.is_member(trip_id));
create policy "escribir mensajes" on public.trip_messages for insert to authenticated
  with check (public.is_member(trip_id) and author_id = auth.uid() and is_muse = false);
create policy "borrar mensajes propios" on public.trip_messages for delete to authenticated
  using (public.is_member(trip_id) and author_id = auth.uid());
alter publication supabase_realtime add table public.trip_messages;
grant select, insert, update, delete on public.trip_messages to service_role;
