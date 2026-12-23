-- TripMates fase 5. Ejecutar UNA vez, después de fase4.sql.
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  concept text not null check (char_length(concept) between 1 and 120),
  amount_cents bigint not null check (amount_cents between 1 and 100000000000),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  rate numeric(18,8) not null check (rate > 0),
  rate_date date not null,
  rate_source text not null check (rate_source in ('eur','frankfurter','manual')),
  eur_cents bigint not null default 0,
  paid_by uuid not null,
  day date not null,
  category text not null check (category in ('transporte','alojamiento','comida','actividades','compras','otros')),
  notes text check (char_length(notes) <= 1000),
  receipt_path text,
  shares jsonb not null check (jsonb_typeof(shares) = 'object')
);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  from_user uuid not null, to_user uuid not null check (to_user <> from_user),
  cents bigint not null check (cents > 0)
);
create table public.budget_lines (
  trip_id uuid references public.trips on delete cascade,
  category text check (category in ('transporte','alojamiento','comida','actividades','compras','otros')),
  cents bigint not null check (cents >= 0),
  primary key (trip_id, category)
);

create function public.check_expense() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.eur_cents := round(new.amount_cents * new.rate);
  if new.currency = 'EUR' and new.rate <> 1 then raise exception 'Tipo no válido'; end if;
  if new.receipt_path is not null and new.receipt_path not like new.trip_id || '/%' then raise exception 'Justificante no válido'; end if;
  if exists(select 1 from (select new.paid_by::text u union all select jsonb_object_keys(new.shares)) x
      where not exists(select 1 from public.trip_members m where m.trip_id = new.trip_id and m.user_id::text = x.u)) then
    raise exception 'Solo pueden participar miembros del viaje';
  end if;
  if exists(select 1 from jsonb_each_text(new.shares) where value !~ '^[0-9]+$')
     or (select sum(value::bigint) from jsonb_each_text(new.shares)) is distinct from new.eur_cents then
    raise exception 'El reparto no suma el total';
  end if;
  return new;
end $$;
create trigger expense_check before insert on public.expenses for each row execute function public.check_expense();

-- Saldo de una persona: positivo = le deben
create function public.balance(t uuid, u uuid) returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce(sum(v), 0)::bigint from (
    select eur_cents v from public.expenses where trip_id = t and paid_by = u
    union all select -(shares->>u::text)::bigint from public.expenses where trip_id = t and shares ? u::text
    union all select cents from public.payments where trip_id = t and from_user = u
    union all select -cents from public.payments where trip_id = t and to_user = u) x
$$;
revoke execute on function public.balance(uuid, uuid) from public, anon, authenticated;

-- No se puede pagar más de lo que se debe (ni marcar dos veces)
create function public.check_payment() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.trips where id = new.trip_id for update;
  if new.cents > -public.balance(new.trip_id, new.from_user) or new.cents > public.balance(new.trip_id, new.to_user) then
    raise exception 'El pago no coincide con una deuda pendiente';
  end if;
  return new;
end $$;
create trigger payment_check before insert on public.payments for each row execute function public.check_payment();

alter table public.expenses enable row level security;
alter table public.payments enable row level security;
alter table public.budget_lines enable row level security;
revoke all on public.expenses, public.payments, public.budget_lines from anon, authenticated;
grant select, insert, delete on public.expenses, public.payments to authenticated;
grant select, insert, update on public.budget_lines to authenticated;

create policy "ver" on public.expenses for select to authenticated using (public.is_member(trip_id));
create policy "crear" on public.expenses for insert to authenticated with check (public.is_member(trip_id) and created_by = auth.uid());
create policy "borrar" on public.expenses for delete to authenticated using (public.is_member(trip_id) and
  (created_by = auth.uid() or exists(select 1 from public.trips t where t.id = trip_id and t.owner_id = auth.uid())));
create policy "ver" on public.payments for select to authenticated using (public.is_member(trip_id));
create policy "crear" on public.payments for insert to authenticated with check (public.is_member(trip_id) and created_by = auth.uid()
  and (auth.uid() in (from_user, to_user) or exists(select 1 from public.trips t where t.id = trip_id and t.owner_id = auth.uid())));
create policy "borrar" on public.payments for delete to authenticated using (public.is_member(trip_id) and created_by = auth.uid());
create policy "miembros" on public.budget_lines for all to authenticated using (public.is_member(trip_id)) with check (public.is_member(trip_id));

-- Justificantes privados (máx. 5 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf']);
create policy "ver justificantes" on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "subir justificantes" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "borrar justificantes" on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and owner_id = auth.uid()::text and public.is_member(((storage.foldername(name))[1])::uuid));

alter publication supabase_realtime add table public.expenses, public.payments, public.budget_lines;
