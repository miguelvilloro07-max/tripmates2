-- TripMates fase 16: ideas con votos y comentarios. Ejecutar UNA vez, después de fase15.sql.
create table public.trip_ideas (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  author_id uuid not null default auth.uid() references auth.users on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 80),
  title text not null check (char_length(title) between 2 and 200),
  created_at timestamptz not null default now()
);
create table public.idea_votes (
  idea_id uuid not null references public.trip_ideas on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  trip_id uuid not null references public.trips on delete cascade,
  value int not null check (value in (-1, 1)),
  primary key (idea_id, user_id)
);
create table public.idea_comments (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.trip_ideas on delete cascade,
  trip_id uuid not null references public.trips on delete cascade,
  author_id uuid not null default auth.uid() references auth.users on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 80),
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
alter table public.trip_ideas enable row level security;
alter table public.idea_votes enable row level security;
alter table public.idea_comments enable row level security;
revoke all on public.trip_ideas, public.idea_votes, public.idea_comments from anon, authenticated;
grant select, insert, delete on public.trip_ideas, public.idea_comments to authenticated;
grant select, insert, update, delete on public.idea_votes to authenticated;
create policy "ver ideas" on public.trip_ideas for select to authenticated using (public.is_member(trip_id));
create policy "crear ideas" on public.trip_ideas for insert to authenticated with check (public.is_member(trip_id) and author_id = auth.uid());
create policy "borrar ideas propias" on public.trip_ideas for delete to authenticated using (public.is_member(trip_id) and author_id = auth.uid());
create policy "ver votos idea" on public.idea_votes for select to authenticated using (public.is_member(trip_id));
create policy "votar idea" on public.idea_votes for insert to authenticated with check (public.is_member(trip_id) and user_id = auth.uid());
create policy "cambiar voto idea" on public.idea_votes for update to authenticated using (public.is_member(trip_id) and user_id = auth.uid()) with check (public.is_member(trip_id) and user_id = auth.uid());
create policy "quitar voto idea" on public.idea_votes for delete to authenticated using (public.is_member(trip_id) and user_id = auth.uid());
create policy "ver comentarios" on public.idea_comments for select to authenticated using (public.is_member(trip_id));
create policy "comentar" on public.idea_comments for insert to authenticated with check (public.is_member(trip_id) and author_id = auth.uid());
create policy "borrar comentarios propios" on public.idea_comments for delete to authenticated using (public.is_member(trip_id) and author_id = auth.uid());
alter publication supabase_realtime add table public.trip_ideas, public.idea_votes, public.idea_comments;
grant select, insert, update, delete on public.trip_ideas, public.idea_votes, public.idea_comments to service_role;
