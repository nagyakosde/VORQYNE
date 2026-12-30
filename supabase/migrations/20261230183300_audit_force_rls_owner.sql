-- Audit-táblák FORCE ROW LEVEL SECURITY + tulajdonosi policyk.
--
-- Élő előzmény (2026-12-30): az élő Supabase-ben alkalmazva és
-- 20261230183300_audit_force_rls_owner néven rögzítve. A két
-- audit-tábla (public.vorqi_audit_log, public.vorqi_shadow_audit)
-- tulajdonosa postgres, RLS be volt kapcsolva, FORCE RLS nem.
-- Ez a fájl az élő állapotot rögzíti idempotensen (kétszer futtatva
-- élőben is hiba és duplikáció nélkül ment):
--
--   1. Mindkét táblán owner_select (SELECT, to postgres, using true)
--      és owner_insert (INSERT, to postgres, with check true) policy,
--      hogy a SECURITY DEFINER audit-író függvények és a tulajdonosi
--      olvasás FORCE RLS mellett is működjenek.
--   2. ENABLE + FORCE ROW LEVEL SECURITY mindkét táblán.
--   3. UPDATE/DELETE policy továbbra sincs; az append-only triggerek
--      (20261230182500) és a jogosultság-visszavonások változatlanok.
--
-- Funkcionális élő teszt (rollbackolt tranzakció): INSERT és SELECT
-- működött mindkét táblán, UPDATE/DELETE blokkolva append-only
-- hibával, tesztadat nem maradt (mindkét tábla 0 sor).

begin;

do $$
begin
  if to_regclass('public.vorqi_audit_log') is null then
    raise exception 'public.vorqi_audit_log does not exist';
  end if;
  if to_regclass('public.vorqi_shadow_audit') is null then
    raise exception 'public.vorqi_shadow_audit does not exist';
  end if;
end
$$;

drop policy if exists owner_select on public.vorqi_audit_log;
create policy owner_select
on public.vorqi_audit_log
for select
to postgres
using (true);

drop policy if exists owner_insert on public.vorqi_audit_log;
create policy owner_insert
on public.vorqi_audit_log
for insert
to postgres
with check (true);

drop policy if exists owner_select on public.vorqi_shadow_audit;
create policy owner_select
on public.vorqi_shadow_audit
for select
to postgres
using (true);

drop policy if exists owner_insert on public.vorqi_shadow_audit;
create policy owner_insert
on public.vorqi_shadow_audit
for insert
to postgres
with check (true);

alter table public.vorqi_audit_log enable row level security;
alter table public.vorqi_audit_log force row level security;
alter table public.vorqi_shadow_audit enable row level security;
alter table public.vorqi_shadow_audit force row level security;

commit;
