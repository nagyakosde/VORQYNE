-- Csak olvasás: a 202612300002_vorqi_audit_append_only.sql utáni bizonyítás.
-- Nem módosít adatot vagy sémát, és nem próbál auditrekordot törölni.

-- 1) RLS-állapot. Várt: row_security = true.
-- A force_row_security értékét rögzíteni kell, de ez a javítás nem kapcsolja
-- be külön bizonyítás nélkül.
select
  c.relname as table_name,
  c.relrowsecurity as row_security,
  c.relforcerowsecurity as force_row_security
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'vorqi_audit_log';

-- 2) Policyk. Várt: pontosan két sor, SELECT és INSERT; FOR ALL/UPDATE/DELETE
-- nem szerepelhet.
select policyname, cmd, roles, qual, with_check
from pg_catalog.pg_policies
where schemaname = 'public'
  and tablename = 'vorqi_audit_log'
order by cmd, policyname;

-- 3) Append-only triggerek. Várt: vorqi_audit_no_update és
-- vorqi_audit_no_truncate, mindkettő engedélyezve.
select
  t.tgname as trigger_name,
  t.tgenabled as enabled,
  pg_catalog.pg_get_triggerdef(t.oid) as definition
from pg_catalog.pg_trigger t
join pg_catalog.pg_class c on c.oid = t.tgrelid
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'vorqi_audit_log'
  and not t.tgisinternal
order by t.tgname;

-- 4) Táblajogosultságok. Várt: anon semmit nem kap; authenticated csak
-- SELECT/INSERT jogot kap; UPDATE/DELETE/TRUNCATE egyik felsorolt
-- kliens-/service-szerepkörnél sem szerepelhet.
select grantee, privilege_type, is_grantable
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'vorqi_audit_log'
  and grantee in ('PUBLIC', 'anon', 'authenticated', 'service_role')
order by grantee, privilege_type;

-- 5) Összesített PASS/FAIL ellenőrzés.
select
  (
    select count(*)
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'vorqi_audit_log'
      and cmd in ('ALL', 'UPDATE', 'DELETE')
  ) = 0 as no_mutation_policy,
  (
    select count(*)
    from pg_catalog.pg_trigger t
    join pg_catalog.pg_class c on c.oid = t.tgrelid
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'vorqi_audit_log'
      and not t.tgisinternal
      and t.tgname in ('vorqi_audit_no_update', 'vorqi_audit_no_truncate')
      and t.tgenabled <> 'D'
  ) = 2 as append_only_triggers_enabled,
  (
    select count(*)
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name = 'vorqi_audit_log'
      and grantee in ('PUBLIC', 'anon', 'authenticated', 'service_role')
      and privilege_type in ('UPDATE', 'DELETE', 'TRUNCATE')
  ) = 0 as no_mutation_grants;
-- Várt: mindhárom érték true.
