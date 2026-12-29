-- TripMates fase 17: comentarios en propuestas, reacciones en el chat y contactos de emergencia.
-- Ejecutar UNA vez, después de fase16.sql.
create table public.proposal_comments (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals on delete cascade,
  trip_id uuid not null references public.trips on delete cascade,
  author_id uuid not null default auth.uid() references auth.users on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 80),
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create table public.message_reactions (
  message_id uuid not null references public.trip_messages on delete cascade,
  trip_id uuid not null references public.trips on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  emoji text not null check (emoji in ('👍','❤️','😂','🎉')),
  primary key (message_id, user_id, emoji)
);
create table public.emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  user_name text not null check (char_length(user_name) between 1 and 80),
  contact_name text not null check (char_length(contact_name) between 1 and 80),
  phone text not null check (char_length(phone) between 3 and 30),
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now()
);
alter table public.proposal_comments enable row level security;
alter table public.message_reactions enable row level security;
alter table public.emergency_contacts enable row level security;
revoke all on public.proposal_comments, public.message_reactions, public.emergency_contacts from anon, authenticated;
grant select, insert, delete on public.proposal_comments, public.message_reactions, public.emergency_contacts to authenticated;
create policy "ver comentarios propuesta" on public.proposal_comments for select to authenticated using (public.is_member(trip_id));
create policy "comentar propuesta" on public.proposal_comments for insert to authenticated with check (public.is_member(trip_id) and author_id = auth.uid());
create policy "borrar comentarios propuesta" on public.proposal_comments for delete to authenticated using (public.is_member(trip_id) and author_id = auth.uid());
create policy "ver reacciones" on public.message_reactions for select to authenticated using (public.is_member(trip_id));
create policy "reaccionar" on public.message_reactions for insert to authenticated with check (public.is_member(trip_id) and user_id = auth.uid());
create policy "quitar reaccion" on public.message_reactions for delete to authenticated using (public.is_member(trip_id) and user_id = auth.uid());
create policy "ver contactos" on public.emergency_contacts for select to authenticated using (public.is_member(trip_id));
create policy "crear contactos" on public.emergency_contacts for insert to authenticated with check (public.is_member(trip_id) and user_id = auth.uid());
create policy "borrar contactos" on public.emergency_contacts for delete to authenticated using (public.is_member(trip_id) and user_id = auth.uid());
alter publication supabase_realtime add table public.proposal_comments, public.message_reactions, public.emergency_contacts;
grant select, insert, update, delete on public.proposal_comments, public.message_reactions, public.emergency_contacts to service_role;
grant update on public.trips to service_role;
