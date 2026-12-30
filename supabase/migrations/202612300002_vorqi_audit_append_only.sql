-- VORQI auditnapló append-only javítás.
--
-- Jóváhagyás: Ákos, 2026-12-30 („Engedélyezem az auditnapló javítását”).
-- Élő katalógus alapján készült: public.vorqi_audit_log létezik, RLS be van
-- kapcsolva, de a vorqi_audit_log_admin_all policy FOR ALL, és nincs
-- UPDATE/DELETE-t tiltó trigger. Ez a migráció ezért:
--   1. megszünteti az auditnapló FOR ALL policyját;
--   2. kliensoldalon csak OWNER SELECT és saját actor_id-val történő INSERT
--      lehetőséget hagy;
--   3. visszavonja az UPDATE/DELETE/TRUNCATE jogosultságot;
--   4. triggerrel is tiltja az UPDATE, DELETE és TRUNCATE műveletet.
--
-- Nem hoz létre és nem töröl táblát, meglévő auditrekordot nem módosít.
-- A service_role RLS-t megkerülő beszúrása továbbra is lehetséges, de a
-- trigger a meglévő sorok módosítását/törlését számára is tiltja.
-- Futtatás után: docs/vorqi-backend-migration/03_audit_append_only_verify.sql

begin;

-- Fail closed: ne hozzunk létre csendben másik sémájú auditnaplót, ha az
-- előfeltételként ellenőrzött tábla hiányzik.
do $$
begin
  if to_regclass('public.vorqi_audit_log') is null then
    raise exception 'public.vorqi_audit_log does not exist';
  end if;
end
$$;

alter table public.vorqi_audit_log enable row level security;

create or replace function public.vorqi_audit_append_only()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception using
    errcode = '42501',
    message = 'vorqi_audit_log append-only: UPDATE/DELETE/TRUNCATE forbidden';
end;
$$;

drop trigger if exists vorqi_audit_no_update on public.vorqi_audit_log;
create trigger vorqi_audit_no_update
before update or delete on public.vorqi_audit_log
for each row
execute function public.vorqi_audit_append_only();

drop trigger if exists vorqi_audit_no_truncate on public.vorqi_audit_log;
create trigger vorqi_audit_no_truncate
before truncate on public.vorqi_audit_log
for each statement
execute function public.vorqi_audit_append_only();

-- A korábbi széles policy és az esetleges korábbi, külön SELECT-policy
-- helyett egyetlen, egyértelmű OWNER SELECT + INSERT policy-pár marad.
drop policy if exists vorqi_audit_log_admin_all on public.vorqi_audit_log;
drop policy if exists vorqi_audit_owner_read on public.vorqi_audit_log;
drop policy if exists vorqi_audit_log_owner_select on public.vorqi_audit_log;
drop policy if exists vorqi_audit_log_owner_insert on public.vorqi_audit_log;

create policy vorqi_audit_log_owner_select
on public.vorqi_audit_log
for select
to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'owner'
  )
);

create policy vorqi_audit_log_owner_insert
on public.vorqi_audit_log
for insert
to authenticated
with check (
  actor_id = auth.uid()
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'owner'
  )
);

revoke all on table public.vorqi_audit_log from public;
revoke all on table public.vorqi_audit_log from anon;
revoke all on table public.vorqi_audit_log from authenticated;
grant select, insert on table public.vorqi_audit_log to authenticated;

-- Supabase-specifikus szerepkörök csak akkor módosulnak, ha léteznek; így a
-- fájl sima PostgreSQL tesztkörnyezetben sem akad el hiányzó role miatt.
do $$
begin
  if exists (select 1 from pg_catalog.pg_roles where rolname = 'service_role') then
    execute 'revoke update, delete, truncate on table public.vorqi_audit_log from service_role';
    execute 'grant select, insert on table public.vorqi_audit_log to service_role';
  end if;
end
$$;

revoke all on function public.vorqi_audit_append_only() from public;

commit;
