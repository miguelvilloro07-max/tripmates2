-- TripMates fase 14: fotos y diario del viaje. Ejecutar UNA vez, después de fase13.sql.
create table public.trip_photos (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  author_id uuid not null default auth.uid() references auth.users on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 80),
  path text not null,
  caption text check (caption is null or char_length(caption) <= 300),
  day date not null default current_date,
  created_at timestamptz not null default now()
);
create index on public.trip_photos (trip_id, day, created_at);
alter table public.trip_photos enable row level security;
revoke all on public.trip_photos from anon, authenticated;
grant select, insert, delete on public.trip_photos to authenticated;
create policy "ver fotos" on public.trip_photos for select to authenticated using (public.is_member(trip_id));
create policy "subir fotos" on public.trip_photos for insert to authenticated
  with check (public.is_member(trip_id) and author_id = auth.uid() and path like trip_id || '/%');
create policy "borrar fotos propias" on public.trip_photos for delete to authenticated
  using (public.is_member(trip_id) and author_id = auth.uid());
alter publication supabase_realtime add table public.trip_photos;
grant select, insert, update, delete on public.trip_photos to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-photos', 'trip-photos', false, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "ver fotos del viaje" on storage.objects for select to authenticated
  using (bucket_id = 'trip-photos' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "subir fotos del viaje" on storage.objects for insert to authenticated
  with check (bucket_id = 'trip-photos' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "borrar fotos del viaje" on storage.objects for delete to authenticated
  using (bucket_id = 'trip-photos' and owner_id = auth.uid()::text and public.is_member(((storage.foldername(name))[1])::uuid));
