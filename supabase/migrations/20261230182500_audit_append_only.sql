-- VORQI auditnapló append-only javítás — az ÉLŐ Supabase-állapothoz igazítva.
--
-- Repó-szinkron (2026-12-30): az élő Supabase ezt a javítást
-- 20261230182500_audit_append_only néven rögzítette a
-- supabase_migrations.schema_migrations táblában (13 utasítás,
-- created_by=sql-editor). A repó korábbi 202612300002 fájlja ugyanezt
-- a konvergens, idempotens tartalmat hordozza; ez a fájl az élő
-- verziónévvel szerepel, hogy a repó és az élő migrációs napló
-- egyezzen. Mindkettő újrafuttatása ugyanoda konvergál.
--
-- Jóváhagyás: Ákos, 2026-12-30 („Engedélyezem az auditnapló javítását”,
-- majd „Csináljátok” az élő állapothoz igazításra).
--
-- Élő előzmény (2026-12-30, VORQYNE Supabase projekt): a javítást az SQL
-- Editorban már alkalmazták és ellenőrizték, de a repóba került korábbi
-- változat eltért tőle (csak vorqi_audit_log, OWNER SELECT/INSERT
-- actor_id-feltétellel, saját triggerfüggvény). Ez a fájl a ténylegesen
-- élő állapotot rögzíti, hogy új környezetben is ugyanaz jöjjön létre,
-- és az élőben újrafuttatva is ugyanoda konvergáljon (idempotens):
--
--   1. Mindkét audit-táblán (public.vorqi_audit_log és
--      public.vorqi_shadow_audit) BEFORE UPDATE OR DELETE trigger
--      (*_append_only) és BEFORE TRUNCATE trigger (*_no_truncate) fut,
--      a meglévő public.prevent_audit_change() függvénnyel, amely
--      'Audit log is immutable' hibát dob.
--   2. A vorqi_audit_log korábbi vorqi_audit_log_admin_all FOR ALL
--      policyja megszűnt; helyette admin_select (SELECT) és admin_insert
--      (INSERT) policy van, mindkettő authenticated szerepkörre,
--      public.vorqi_is_admin() feltétellel.
--   3. A vorqi_shadow_audit meglévő owner-SELECT policyja
--      (vorqi_shadow_audit_owner_select, owner_id = auth.uid()) megmarad.
--   4. Jogosultságok mindkét táblán: anon semmit nem kap; authenticated
--      és service_role csak SELECT/INSERT jogot kap (UPDATE, DELETE,
--      TRUNCATE, REFERENCES, TRIGGER visszavonva). Élő ellenőrzés:
--      has_table_privilege alapján anon/authenticated/service_role
--      esetén UPDATE/DELETE/TRUNCATE = false mindkét táblán, INSERT csak
--      authenticated/service_role részére true.
--
-- Nem hoz létre és nem töröl táblát, meglévő auditrekordot nem módosít.
-- A táblatulajdonos (postgres) továbbra is képes triggert kikapcsolni;
-- ez adatbázis-szinten nem zárható ki teljesen.
-- Futtatás után: docs/vorqi-backend-migration/03_audit_append_only_verify.sql

begin;

-- Fail closed: ha az élő katalógusban ellenőrzött táblák/függvények
-- hiányoznak, álljunk le, ne hozzunk létre csendben másik sémát.
-- (A vorqi_shadow_audit és a két függvény az élő, kézi átírással készült
-- sémából származik; a repó 202612300001 migrációja önmagában nem
-- hozza létre őket, ezért hiányuk esetén ez a fájl szándékosan hibázik.)
do $$
begin
  if to_regclass('public.vorqi_audit_log') is null then
    raise exception 'public.vorqi_audit_log does not exist';
  end if;
  if to_regclass('public.vorqi_shadow_audit') is null then
    raise exception 'public.vorqi_shadow_audit does not exist';
  end if;
  if to_regprocedure('public.prevent_audit_change()') is null then
    raise exception 'public.prevent_audit_change() does not exist';
  end if;
  if to_regprocedure('public.vorqi_is_admin()') is null then
    raise exception 'public.vorqi_is_admin() does not exist';
  end if;
end
$$;

alter table public.vorqi_audit_log enable row level security;
alter table public.vorqi_shadow_audit enable row level security;

-- Append-only triggerek mindkét audit-táblán, az élő nevekkel.
-- A korábbi repó-változat triggerneveit is eldobjuk, hogy újrafuttatáskor
-- ne maradjon duplikált védelem eltérő néven.
drop trigger if exists vorqi_audit_no_update on public.vorqi_audit_log;
drop trigger if exists vorqi_audit_no_truncate on public.vorqi_audit_log;

drop trigger if exists vorqi_audit_log_append_only on public.vorqi_audit_log;
create trigger vorqi_audit_log_append_only
before update or delete on public.vorqi_audit_log
for each row
execute function public.prevent_audit_change();

drop trigger if exists vorqi_audit_log_no_truncate on public.vorqi_audit_log;
create trigger vorqi_audit_log_no_truncate
before truncate on public.vorqi_audit_log
for each statement
execute function public.prevent_audit_change();

drop trigger if exists vorqi_shadow_audit_append_only on public.vorqi_shadow_audit;
create trigger vorqi_shadow_audit_append_only
before update or delete on public.vorqi_shadow_audit
for each row
execute function public.prevent_audit_change();

drop trigger if exists vorqi_shadow_audit_no_truncate on public.vorqi_shadow_audit;
create trigger vorqi_shadow_audit_no_truncate
before truncate on public.vorqi_shadow_audit
for each statement
execute function public.prevent_audit_change();

-- vorqi_audit_log policyk: a FOR ALL és a korábbi repó-változat
-- OWNER-policyjai helyett csak admin SELECT + INSERT marad.
drop policy if exists vorqi_audit_log_admin_all on public.vorqi_audit_log;
drop policy if exists vorqi_audit_owner_read on public.vorqi_audit_log;
drop policy if exists vorqi_audit_log_owner_select on public.vorqi_audit_log;
drop policy if exists vorqi_audit_log_owner_insert on public.vorqi_audit_log;
drop policy if exists admin_select on public.vorqi_audit_log;
drop policy if exists admin_insert on public.vorqi_audit_log;

create policy admin_select
on public.vorqi_audit_log
for select
to authenticated
using (public.vorqi_is_admin());

create policy admin_insert
on public.vorqi_audit_log
for insert
to authenticated
with check (public.vorqi_is_admin());

-- vorqi_shadow_audit policy: a meglévő owner-SELECT marad, pontosan
-- egy policyként, az élő katalógusban szereplő névvel és feltétellel.
drop policy if exists vorqi_shadow_audit_owner_select on public.vorqi_shadow_audit;
drop policy if exists owner_select_shadow_audit on public.vorqi_shadow_audit;

create policy vorqi_shadow_audit_owner_select
on public.vorqi_shadow_audit
for select
to authenticated
using (owner_id = auth.uid());

-- Jogosultságok mindkét táblán az élő állapot szerint:
-- anon/PUBLIC semmit; authenticated csak SELECT/INSERT.
revoke all on table public.vorqi_audit_log from public;
revoke all on table public.vorqi_audit_log from anon;
revoke all on table public.vorqi_audit_log from authenticated;
grant select, insert on table public.vorqi_audit_log to authenticated;

revoke all on table public.vorqi_shadow_audit from public;
revoke all on table public.vorqi_shadow_audit from anon;
revoke all on table public.vorqi_shadow_audit from authenticated;
grant select, insert on table public.vorqi_shadow_audit to authenticated;

-- service_role: SELECT/INSERT megmarad, UPDATE/DELETE/TRUNCATE nem.
-- Csak akkor módosítjuk, ha a szerepkör létezik (Supabase-specifikus).
do $$
begin
  if exists (select 1 from pg_catalog.pg_roles where rolname = 'service_role') then
    execute 'revoke all on table public.vorqi_audit_log from service_role';
    execute 'grant select, insert on table public.vorqi_audit_log to service_role';
    execute 'revoke all on table public.vorqi_shadow_audit from service_role';
    execute 'grant select, insert on table public.vorqi_shadow_audit to service_role';
  end if;
end
$$;

commit;
