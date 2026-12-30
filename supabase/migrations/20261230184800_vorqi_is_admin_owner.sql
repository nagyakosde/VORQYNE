-- vorqi_is_admin() bővítése OWNER szerepre.
--
-- Élő előzmény (2026-12-30): az élő Supabase-ben alkalmazva és
-- 20261230184800_vorqi_is_admin_owner néven rögzítve, kétszer
-- futtatva idempotensen.
--
-- Hiba volt: a függvény csak profiles.role = 'admin' esetén adott
-- true-t, miközben 1 owner és 0 admin profil van, így a
-- vorqi_is_admin()-ra épülő policyk (pl. audit admin_select /
-- admin_insert) az authenticated OWNER számára sem engedtek.
-- A feltétel role in ('admin', 'owner') lett, az attribútumok
-- megőrzésével (language sql, stable, security definer,
-- set search_path = public).
--
-- Élő teszt (rollbackolt tranzakció, szimulált JWT): auth nélkül
-- false, nem-owner/non-admin profilnál false, owner profilnál
-- true (korábban false), is_owner() ownernél true.

begin;

create or replace function public.vorqi_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('admin', 'owner')
  );
$$;

commit;
