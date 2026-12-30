-- Csak olvasás. Futtatás előtt: ha bármelyik sor létező objektumot mutat,
-- a migrációt nem vakon kell futtatni, hanem oszlop/policy diff kell.
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and (tablename like 'vorqi_%' or tablename like 'veyra_bridge_%')
order by tablename;

select policyname, tablename, cmd, roles
from pg_policies
where schemaname = 'public'
  and (tablename like 'vorqi_%' or tablename like 'veyra_bridge_%')
order by tablename, policyname;

select proname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and proname like 'vorqi_%'
order by proname;

-- OWNER ellenőrzés alapja megvan-e (profiles.role oszlop)
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'profiles' and column_name = 'role';
