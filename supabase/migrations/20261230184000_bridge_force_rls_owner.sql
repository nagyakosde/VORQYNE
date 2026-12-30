-- Veyra-híd táblák FORCE ROW LEVEL SECURITY + tulajdonosi policy.
--
-- Élő előzmény (2026-12-30): az élő Supabase-ben alkalmazva és
-- 20261230184000_bridge_force_rls_owner néven rögzítve, kétszer
-- futtatva idempotensen. A három híd-tábla (veyra_bridge_approvals,
-- veyra_bridge_messages, veyra_bridge_status) tulajdonosa postgres,
-- RLS be volt kapcsolva, FORCE RLS nem. A meglévő két authenticated
-- ALL policy táblánként (*_own_all, *_owner) változatlan marad.
--
-- Mindhárom táblára owner_all policy (FOR ALL, to postgres,
-- using true, with check true) + ENABLE/FORCE ROW LEVEL SECURITY.
-- Élő ellenőrzés FORCE mellett: tulajdonosi SELECT működik
-- mindhárom táblán, forced_tables=3, owner_all_policies=3.
--
-- Megjegyzés: a *_own_all és *_owner policyk duplikációja (a gyengébb
-- saját-sor policy megkerülheti a szigorúbb owner-szerep feltételt)
-- külön biztonsági felülvizsgálat tárgya, ez a fájl nem változtatja.

begin;

do $$
declare
  t text;
begin
  foreach t in array array[
    'veyra_bridge_approvals',
    'veyra_bridge_messages',
    'veyra_bridge_status'
  ]
  loop
    if to_regclass('public.' || t) is null then
      raise exception 'public.% does not exist', t;
    end if;
    execute format('drop policy if exists owner_all on public.%I', t);
    execute format(
      'create policy owner_all on public.%I for all to postgres using (true) with check (true)',
      t
    );
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
  end loop;
end
$$;

commit;
