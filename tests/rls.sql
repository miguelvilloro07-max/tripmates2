-- Prueba de privacidad en un Postgres LOCAL (nunca en Supabase). Ver tests/rls.sh
\set a '00000000-0000-0000-0000-00000000000a'
\set c '00000000-0000-0000-0000-00000000000c'
insert into auth.users values (:'a','{}'),(:'c','{}');
set role authenticated; set test.uid=:'a';
insert into trips(name,destination,start_date,end_date) values('privado','Roma','2027-01-01','2027-01-03') returning id t, invite_code k \gset
insert into proposals(trip_id,kind,title) values(:'t','activity','museo');
select create_poll(:'t','destino','q',now()+interval '1 day','[{"label":"x"},{"label":"y"}]') p \gset
insert into votes(poll_id,option_id) select :'p',id from poll_options limit 1;
insert into itinerary_items(trip_id,title) values(:'t','plan');
insert into expenses(trip_id,concept,amount_cents,currency,rate,rate_date,rate_source,paid_by,day,category,shares)
  values(:'t','cena',100,'EUR',1,'2027-01-01','eur',:'a','2027-01-01','comida',jsonb_build_object(:'a',100));
insert into budget_lines values(:'t','comida',100);
insert into entries(trip_id,kind,title) values(:'t','task','dni');
insert into documents(trip_id,category,name,path) values(:'t','otro','d',:'t'||'/d');
insert into storage.objects(bucket_id,name,owner_id) select b,:'t'||'/f',:'a' from unnest(array['trip-images','documents','receipts']) b;

set test.uid=:'c';
select set_config('test.trip', :'t', false) \g /dev/null
do $$
declare tb text; n bigint;
begin
  foreach tb in array array['trips','trip_members','proposals','polls','poll_options','votes','itinerary_items','expenses','payments','budget_lines','entries','documents','storage.objects'] loop
    execute format('select count(*) from %s', tb) into n;
    if n <> 0 then raise exception 'FUGA: lee %', tb; end if;
  end loop;
  foreach tb in array array[
    'update public.trips set name=''x''', 'delete from public.trips', 'delete from public.trip_members',
    'update public.proposals set favorite=true', 'delete from public.proposals', 'delete from public.polls',
    'update public.votes set option_id=option_id', 'update public.itinerary_items set title=''x''', 'delete from public.expenses',
    'update public.budget_lines set cents=0', 'update public.entries set done=true', 'delete from public.documents',
    'delete from storage.objects', 'update storage.objects set name=name'] loop
    execute tb; get diagnostics n = row_count;
    if n <> 0 then raise exception 'FUGA: %', tb; end if;
  end loop;
  foreach tb in array array[
    format('insert into public.entries(trip_id,kind,title) values(%L,''note'',''x'')', current_setting('test.trip')),
    format('insert into storage.objects(bucket_id,name) values(''documents'',%L)', current_setting('test.trip') || '/z'),
    format('select public.renew_invite(%L,false)', current_setting('test.trip')),
    format('select public.duplicate_trip(%L,''2027-02-01'')', current_setting('test.trip'))] loop
    begin execute tb; exception when others then continue; end;
    raise exception 'FUGA: %', tb;
  end loop;
  raise notice 'AJENO: sin lectura ni escritura. OK';
end $$;

set test.uid=:'a'; select renew_invite(:'t', true); select invite_code k2 from trips \gset
set test.uid=:'c';
\echo --- código antiguo y revocado: deben fallar
select join_trip(:'k');
select join_trip(:'k2');
set test.uid=:'a'; select renew_invite(:'t', false); select invite_code k3 from trips \gset
set test.uid=:'c'; select join_trip(:'k3') \g /dev/null
\echo --- tras unirse ve 1 viaje
select count(*) from trips;
\echo --- invitado: borrar viaje y expulsar no hacen nada (DELETE 0); anular falla
\set QUIET off
delete from trips;
delete from trip_members where user_id=:'a';
\set QUIET on
select renew_invite(:'t', true);
\echo --- voto duplicado y pago de más: deben fallar
insert into votes(poll_id,option_id) select :'p',id from poll_options limit 1;
insert into votes(poll_id,option_id) select :'p',id from poll_options limit 1;
insert into payments(trip_id,from_user,to_user,cents) values(:'t',:'c',:'a',1);
\echo --- perfiles creados al registrarse: 2
select count(*) from profiles;
set test.uid=:'a';
\echo --- el creador borra el viaje con datos: quedan 0
delete from trips;
select count(*) from trips;
reset role; set role anon;
\echo --- anónimo: debe fallar
select * from trips;
\echo --- vuelos: un usuario no puede tocar la cuota ni la caché (2 errores)
reset role; set role authenticated;
select public.take_flight_search('00000000-0000-0000-0000-00000000000a');
select count(*) from flight_cache;
\echo --- límite por usuario: ok x12 y luego user
reset role; grant usage on schema public to service_role; set role service_role;
select string_agg(public.take_flight_search('00000000-0000-0000-0000-00000000000a'), ',') from generate_series(1,13);
\echo --- mismo vuelo dos veces: falla el segundo
reset role; set role authenticated; set test.uid='00000000-0000-0000-0000-00000000000a';
insert into trips(name,destination,start_date,end_date) values('v','Roma','2027-01-01','2027-01-03') returning id t \gset
insert into proposals(trip_id,kind,title,source,data) values(:'t','flight','X','google','{"vuelo":"1"}');
insert into proposals(trip_id,kind,title,source,data) values(:'t','flight','X','google','{"vuelo":"1"}');
select count(*) from proposals where trip_id=:'t';
