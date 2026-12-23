-- TripMates fase 8 (seguridad). Ejecutar UNA vez, después de fase6.sql.

-- Invitaciones: caducan a los 7 días y se pueden revocar
alter table public.trips add column invite_expires timestamptz default (now() + interval '7 days');

create or replace function public.join_trip(code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  select id into t from public.trips where invite_code = lower(trim(code)) and invite_expires > now() for update;
  if t is null then raise exception 'Código no válido o caducado'; end if;
  insert into public.trip_members values (t, auth.uid()) on conflict do nothing;
  return t;
end $$;

-- revoke = true anula la invitación; false crea un código nuevo
create function public.renew_invite(t uuid, revoke_it boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.trips set invite_code = substr(replace(gen_random_uuid()::text,'-',''),1,12),
    invite_expires = case when revoke_it then now() else now() + interval '7 days' end
  where id = t and owner_id = auth.uid();
  if not found then raise exception 'Solo quien creó el viaje'; end if;
end $$;
revoke execute on function public.renew_invite(uuid, boolean) from public, anon;
grant execute on function public.renew_invite(uuid, boolean) to authenticated;

-- Nadie puede firmar tareas o documentos con el nombre de otro
create function public.set_author() returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null then new.created_by := auth.uid(); end if;
  return new;
end $$;
create trigger author before insert on public.entries for each row execute function public.set_author();
create trigger author before insert on public.documents for each row execute function public.set_author();

-- Documentos: no se pueden sobrescribir
drop policy "documentos de mis viajes" on storage.objects;
create policy "ver documentos" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "subir documentos" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "borrar documentos" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.is_member(((storage.foldername(name))[1])::uuid));

-- El creador puede borrar los justificantes al eliminar el viaje
create policy "creador borra justificantes" on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and exists(select 1 from public.trips t
    where t.id::text = (storage.foldername(name))[1] and t.owner_id = auth.uid()));
