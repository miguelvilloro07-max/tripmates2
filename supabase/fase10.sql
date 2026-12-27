-- TripMates fase 10: peticiones a Muse. Ejecutar UNA vez, después de fase9.sql.
-- Los participantes de un viaje dejan una petición; el Muse de Miguel la lee
-- con la clave service_role (guardada fuera de la web, nunca en el frontend),
-- hace la búsqueda y deja los resultados como propuestas del viaje.
create table public.assistant_requests (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null default 'general' check (kind in ('flight','stay','activity','general')),
  prompt text not null check (char_length(prompt) between 3 and 1000),
  status text not null default 'pending' check (status in ('pending','working','done','error')),
  answer text check (answer is null or char_length(answer) <= 8000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.assistant_requests (trip_id, created_at desc);
create index on public.assistant_requests (status, created_at) where status = 'pending';

alter table public.assistant_requests enable row level security;
revoke all on public.assistant_requests from anon, authenticated;
grant select, insert, delete on public.assistant_requests to authenticated;
create policy "ver peticiones" on public.assistant_requests for select to authenticated
  using (public.is_member(trip_id));
create policy "crear peticiones" on public.assistant_requests for insert to authenticated
  with check (public.is_member(trip_id) and created_by = auth.uid() and status = 'pending' and answer is null);
create policy "borrar peticiones" on public.assistant_requests for delete to authenticated
  using (public.is_member(trip_id) and created_by = auth.uid());
-- Sin política de update para authenticated: solo service_role (Muse) cambia
-- status/answer, porque service_role salta RLS.

alter publication supabase_realtime add table public.assistant_requests;
