-- Csak olvasás: a 202612300002_vorqi_audit_append_only.sql utáni bizonyítás,
-- az ÉLŐ Supabase-állapothoz igazítva (mindkét audit-tábla).
-- Nem módosít adatot vagy sémát, és nem próbál auditrekordot törölni.

-- 1) RLS-állapot. Várt: mindkét táblán row_security = true.
-- A force_row_security értékét rögzíteni kell, de a javítás nem kapcsolja
-- be külön bizonyítás nélkül.
select
  c.relname as table_name,
  c.relrowsecurity as row_security,
  c.relforcerowsecurity as force_row_security
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('vorqi_audit_log', 'vorqi_shadow_audit')
order by c.relname;

-- 2) Policyk. Várt pontosan három sor:
--   vorqi_audit_log    admin_select  SELECT  authenticated  vorqi_is_admin()
--   vorqi_audit_log    admin_insert  INSERT  authenticated  vorqi_is_admin()
--   vorqi_shadow_audit vorqi_shadow_audit_owner_select SELECT authenticated
--                      owner_id = auth.uid()
-- FOR ALL/UPDATE/DELETE policy nem szerepelhet.
select tablename, policyname, cmd, roles, qual, with_check
from pg_catalog.pg_policies
where schemaname = 'public'
  and tablename in ('vorqi_audit_log', 'vorqi_shadow_audit')
order by tablename, cmd, policyname;

-- 3) Append-only triggerek. Várt táblánként két engedélyezett trigger:
-- *_append_only (BEFORE UPDATE OR DELETE) és *_no_truncate
-- (BEFORE TRUNCATE), mind public.prevent_audit_change() függvénnyel.
select
  c.relname as table_name,
  t.tgname as trigger_name,
  t.tgenabled as enabled,
  pg_catalog.pg_get_triggerdef(t.oid) as definition
from pg_catalog.pg_trigger t
join pg_catalog.pg_class c on c.oid = t.tgrelid
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('vorqi_audit_log', 'vorqi_shadow_audit')
  and not t.tgisinternal
order by c.relname, t.tgname;

-- 4) Táblajogosultságok. Várt: anon/PUBLIC semmit nem kap; authenticated
-- és service_role csak SELECT/INSERT jogot kap mindkét táblán.
select table_name, grantee, privilege_type, is_grantable
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('vorqi_audit_log', 'vorqi_shadow_audit')
  and grantee in ('PUBLIC', 'anon', 'authenticated', 'service_role')
order by table_name, grantee, privilege_type;

-- 5) Effektív jogosultság-mátrix (az élő ellenőrzéssel azonos módszer).
-- Várt mindkét táblán: anon minden false; authenticated/service_role
-- SELECT/INSERT true, UPDATE/DELETE/TRUNCATE false.
select
  t.table_name,
  r.role_name,
  pg_catalog.has_table_privilege(r.role_name, 'public.' || t.table_name, 'SELECT') as can_select,
  pg_catalog.has_table_privilege(r.role_name, 'public.' || t.table_name, 'INSERT') as can_insert,
  pg_catalog.has_table_privilege(r.role_name, 'public.' || t.table_name, 'UPDATE') as can_update,
  pg_catalog.has_table_privilege(r.role_name, 'public.' || t.table_name, 'DELETE') as can_delete,
  pg_catalog.has_table_privilege(r.role_name, 'public.' || t.table_name, 'TRUNCATE') as can_truncate
from (values ('vorqi_audit_log'), ('vorqi_shadow_audit')) as t(table_name)
cross join (values ('anon'), ('authenticated'), ('service_role')) as r(role_name)
order by t.table_name, r.role_name;

-- 6) Összesített PASS/FAIL ellenőrzés. Várt: minden érték true.
select
  (
    select count(*)
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename in ('vorqi_audit_log', 'vorqi_shadow_audit')
      and cmd in ('ALL', 'UPDATE', 'DELETE')
  ) = 0 as no_mutation_policy,
  (
    select count(*)
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and (
        (tablename = 'vorqi_audit_log' and policyname in ('admin_select', 'admin_insert'))
        or (tablename = 'vorqi_shadow_audit'
            and policyname = 'vorqi_shadow_audit_owner_select')
      )
  ) = 3 as expected_policies_present,
  (
    select count(*)
    from pg_catalog.pg_trigger t
    join pg_catalog.pg_class c on c.oid = t.tgrelid
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname in ('vorqi_audit_log', 'vorqi_shadow_audit')
      and not t.tgisinternal
      and t.tgname in (
        'vorqi_audit_log_append_only', 'vorqi_audit_log_no_truncate',
        'vorqi_shadow_audit_append_only', 'vorqi_shadow_audit_no_truncate'
      )
      and t.tgenabled <> 'D'
  ) = 4 as append_only_triggers_enabled,
  (
    select count(*)
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name in ('vorqi_audit_log', 'vorqi_shadow_audit')
      and grantee in ('PUBLIC', 'anon', 'authenticated', 'service_role')
      and privilege_type in ('UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER')
  ) = 0 as no_mutation_grants,
  (
    select count(*)
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name in ('vorqi_audit_log', 'vorqi_shadow_audit')
      and grantee = 'anon'
  ) = 0 as anon_has_no_grants;
