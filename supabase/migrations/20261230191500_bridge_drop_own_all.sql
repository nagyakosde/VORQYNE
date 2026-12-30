-- 20261230191500_bridge_drop_own_all
-- Élőben alkalmazva 2026-12-30-án (SQL Editor, rögzítve a
-- supabase_migrations.schema_migrations naplóban:
-- version 20261230191500, name bridge_drop_own_all).
--
-- A gyengébb *_own_all policy (authenticated, ALL,
-- owner_id = auth.uid()) törlése a 3 veyra_bridge tábláról.
-- A megengedő (PERMISSIVE) policyk OR-kapcsolatban állnak, ezért az
-- own_all mellett egy hitelesített nem-owner felhasználó is elérte a
-- saját bridge sorait, hiába volt mellette a szigorúbb *_owner policy.
-- Marad: owner_all (postgres, ALL, true) és *_owner (authenticated,
-- ALL, owner_id = auth.uid() AND profiles.role = 'owner').
-- FORCE RLS változatlanul bekapcsolva mindhárom táblán.
-- Verify élőben: public policy 115 -> 112; owner tesztben a saját
-- sorok láthatók, nem-owner tesztben 0 sor.
-- Idempotens: DROP POLICY IF EXISTS, újrafuttatása nem hibázik.

drop policy if exists veyra_bridge_approvals_own_all
  on public.veyra_bridge_approvals;

drop policy if exists veyra_bridge_messages_own_all
  on public.veyra_bridge_messages;

drop policy if exists veyra_bridge_status_own_all
  on public.veyra_bridge_status;
