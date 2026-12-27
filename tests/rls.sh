# Uso (Linux con PostgreSQL, como usuario postgres): sh tests/rls.sh
set -e
dropdb --if-exists tm_test; createdb tm_test
psql -q -d tm_test <<'SQL'
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
do $$ begin create role service_role; exception when duplicate_object then null; end $$;
create schema auth; create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('test.uid',true),'')::uuid $f$;
grant usage on schema auth, public to anon, authenticated;
-- Como Supabase: permisos amplios por defecto
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
create schema storage; create table storage.buckets(id text,name text,public bool,file_size_limit int,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text,owner_id text); alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated; grant all on storage.objects to authenticated;
create function storage.foldername(n text) returns text[] language sql as $f$ select string_to_array(n,'/') $f$;
create publication supabase_realtime;
SQL
for f in schema fase3 fase4 fase5 fase6 fase8 fase9; do psql -q -d tm_test -v ON_ERROR_STOP=1 -f supabase/$f.sql >/dev/null; done
psql -q -t -d tm_test -f tests/rls.sql
