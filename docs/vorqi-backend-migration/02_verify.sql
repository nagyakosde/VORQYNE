-- Csak olvasás, migráció utáni bizonyítás.
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and (tablename like 'vorqi_%' or tablename like 'veyra_bridge_%')
order by tablename;
-- Várt: 14 tábla, rowsecurity = true minden sorban.

select shadow_mode, version from public.vorqi_backend_state;
-- Várt: shadow_mode = true.

select mode, strictness, shadow_only, auto_sanction,
       auto_permanent_ban, auto_code_deploy
from public.vorqi_shadow_config;
-- Várt: off / lenient / true / false / false / false.

select policyname, tablename, cmd
from pg_policies
where schemaname = 'public'
  and (tablename like 'vorqi_%' or tablename like 'veyra_bridge_%')
order by tablename, policyname;

select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and grantee = 'anon'
  and (table_name like 'vorqi_%' or table_name like 'veyra_bridge_%');
-- Várt: üres eredmény (anon semmit nem kap).
