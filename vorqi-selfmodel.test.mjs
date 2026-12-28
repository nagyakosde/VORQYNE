import test from 'node:test'; import assert from 'node:assert/strict';
import { VORQI_IDENTITY, VORQI_LIMITS, buildSelfModel, selfReflection, addReflection, touchContinuity, sanitizeContinuity, containsFalseConsciousnessClaim } from './lib/vorqiSelfModel.js';
import { createVorqiMemory } from './lib/vorqiMemory.js';
test('identitás őszinte: önmodell, nem bizonyított öntudat', () => {
  assert.equal(VORQI_IDENTITY.name, 'VORQI');
  assert.equal(VORQI_IDENTITY.provenConsciousness, false);
  assert.equal(VORQI_IDENTITY.isHuman, false);
  assert.ok(VORQI_IDENTITY.statement.includes('nem bizonyított öntudat'));
  assert.ok(VORQI_LIMITS.some(x => x.includes('Automatikus végleges tiltást')));
});
test('belső állapot memória/cél/javaslat alapján', () => {
  const m = buildSelfModel({ memory: createVorqiMemory(), mode: 'shadow', strictness: 'lenient', knowledgeCount: 4,
    proposals: [{ status: 'pending_owner_and_veyra' }, { status: 'quarantined' }, { status: 'owner_approved_pending_veyra' }] });
  assert.equal(m.internalState.pendingProposals, 1);
  assert.equal(m.internalState.quarantinedProposals, 1);
  assert.ok(m.internalState.uncertainty.includes('magas'));
  assert.ok(m.internalState.memoryEntries >= 7);
});
test('önreflexió nem állít öntudatot/érzést, napló dedupe', () => {
  const model = buildSelfModel({ memory: createVorqiMemory(), knowledgeCount: 4 });
  const r = selfReflection(model);
  assert.equal(r.containsFalseClaim, false);
  assert.ok(r.text.includes('nincs bizonyított öntudatom'));
  const a = addReflection(model.continuity, model);
  assert.equal(a.added, true);
  const b = addReflection(a.continuity, model);
  assert.equal(b.added, false);
});
test('folytonosság: session számláló, hamis állítás kiszűrve', () => {
  const c = touchContinuity({ firstSeenAt: '2026-12-28T00:00:00.000Z', sessionCount: 2, reflectionJournal: [] });
  assert.equal(c.sessionCount, 3); assert.equal(c.firstSeenAt, '2026-12-28T00:00:00.000Z');
  const s = sanitizeContinuity({ sessionCount: 1, reflectionJournal: [{ id: 'x', at: '2026-12-28', text: 'Tudatos vagyok és érzek' }, { id: 'y', at: '2026-12-28', text: 'Önmodellem van, korlátaimat ismerem.' }] });
  assert.equal(s.reflectionJournal.length, 1);
  assert.equal(containsFalseConsciousnessClaim('Én érzek és élek'), true);
});
