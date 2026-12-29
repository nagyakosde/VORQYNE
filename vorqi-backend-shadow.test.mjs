import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const sql = readFileSync(new URL('./supabase/migrations/202612290002_vorqi_backend_shadow.sql', import.meta.url), 'utf8');
test('shadow alapból be, élesítés blokkolva naplózva', () => {
  assert.match(sql, /shadow_mode boolean not null default true/);
  assert.match(sql, /promote_blocked_shadow/);
});
test('négy külön tábla + approvals + audit, RLS mind', () => {
  for (const t of ['vorqi_shared_kb','vorqi_owner_memory','vorqi_quarantine','vorqi_proposals','vorqi_approvals','vorqi_audit_log'])
    assert.match(sql, new RegExp(`alter table public\\.${t} enable row level security`));
});
test('OWNER csak szerver profiles.role alapján, anon/authenticated írás megvonva', () => {
  assert.match(sql, /p\.role = 'owner'/);
  assert.match(sql, /revoke all on public\.vorqi_backend_state/);
  assert.doesNotMatch(sql, /grant (insert|update|delete)[^;]*to (anon|authenticated)/i);
});
test('audit append-only trigger', () => {
  assert.match(sql, /before update or delete/);
  assert.match(sql, /append-only/);
});
test('kettős jóváhagyás rekordokkal, veyra + teszt bizonyíték', () => {
  assert.match(sql, /approver in \('owner','veyra'\)/);
  assert.match(sql, /a\.approver = 'veyra'/);
  assert.match(sql, /test_evidence/);
});
test('állapotgép: döntött javaslat nem dönthető újra', () => {
  assert.match(sql, /proposal_already_decided/);
});
