-- FORCE ROW LEVEL SECURITY 15 operatív vorqi/moderation táblán.
--
-- Élő előzmény (2026-12-30): az élő Supabase-ben alkalmazva és
-- 20261230183600_force_rls_15_owner_tables néven rögzítve,
-- kétszer futtatva idempotensen. Élő ellenőrzés: tables_15=15,
-- forced=15, owner_postgres=15, owner_all_policies=15.
--
-- Mind a 15 táblára owner_all policy (FOR ALL, to postgres,
-- using true, with check true) kerül, hogy a SECURITY DEFINER
-- backend-függvények FORCE RLS mellett is működjenek (ezek
-- operatív táblák, UPDATE/DELETE is kell a backendnek — szemben
-- az append-only audit-táblákkal, ahol csak owner SELECT/INSERT
-- van, lásd 20261230183300). A meglévő authenticated policyk
-- változatlanok.
--
-- Táblák: moderation_actions, moderation_appeals,
-- moderation_email_outbox, vorqi_approvals, vorqi_backend_state,
-- vorqi_change_proposals, vorqi_idempotency_keys,
-- vorqi_owner_memory, vorqi_proposals, vorqi_quarantine,
-- vorqi_shadow_cases, vorqi_shadow_config, vorqi_shadow_outbox,
-- vorqi_shadow_proposals, vorqi_shared_kb.

begin;

do $$
declare
  t text;
begin
  foreach t in array array[
    'moderation_actions',
    'moderation_appeals',
    'moderation_email_outbox',
    'vorqi_approvals',
    'vorqi_backend_state',
    'vorqi_change_proposals',
    'vorqi_idempotency_keys',
    'vorqi_owner_memory',
    'vorqi_proposals',
    'vorqi_quarantine',
    'vorqi_shadow_cases',
    'vorqi_shadow_config',
    'vorqi_shadow_outbox',
    'vorqi_shadow_proposals',
    'vorqi_shared_kb'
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
