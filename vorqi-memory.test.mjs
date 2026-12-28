import test from 'node:test'; import assert from 'node:assert/strict';
import { VORQI_CORE_GOALS, createVorqiMemory, updateGoal, addMemoryEntry, removeMemoryEntry, sanitizeVorqiMemory, bindProposalToGoal, memorySummary, isGoalEnabled } from './lib/vorqiMemory.js';
test('célok: Ákos 7 célja, zároltak nem kapcsolhatók ki', () => {
  assert.deepEqual(VORQI_CORE_GOALS.map(g => g.id), ['biztonsagos-moderacio','fejlesztesi-javaslat','32-nyelv','sajat-szerver-kivalas','felhasznaloi-segitseg','kritikus-hiba-nelkul','akos-veyra-jovahagyas']);
  const m = createVorqiMemory();
  const r = updateGoal(m, 'kritikus-hiba-nelkul', { enabled: false });
  assert.equal(isGoalEnabled(r.memory, 'kritikus-hiba-nelkul'), true);
  assert.ok(r.error.includes('zárolt'));
  const r2 = updateGoal(m, '32-nyelv', { enabled: false, note: 'előbb hu/de/en' });
  assert.equal(isGoalEnabled(r2.memory, '32-nyelv'), false);
  assert.equal(memorySummary(r2.memory).goals.find(g => g.id === '32-nyelv').note, 'előbb hu/de/en');
});
test('memória seed, hozzáadás, dedupe, titok tiltás, törlés', () => {
  const m = createVorqiMemory();
  assert.ok(m.entries.length >= 7);
  const ok = addMemoryEntry(m, { text: 'Ákos célja: nyugodt, kapkodás nélküli fejlesztés.', goalId: 'fejlesztesi-javaslat' });
  assert.equal(ok.error, null); assert.equal(ok.memory.entries.length, m.entries.length + 1);
  assert.ok(addMemoryEntry(ok.memory, { text: 'Ákos célja: nyugodt, kapkodás nélküli fejlesztés.' }).error.includes('már szerepel'));
  assert.ok(addMemoryEntry(m, { text: 'a jelszó: titok123' }).error.includes('titok'));
  assert.equal(removeMemoryEntry(ok.memory, ok.entry.id).entries.length, m.entries.length);
});
test('sanitize: sérült/titkos bejegyzés kiesik, zárolt cél visszaáll', () => {
  const m = sanitizeVorqiMemory({ goals: [{ id: 'akos-veyra-jovahagyas', enabled: false }], entries: [
    { id: 'a', text: 'api_key = xyz', goalId: 'fejlesztesi-javaslat' },
    { id: 'b', text: 'Hasznos döntés', goalId: 'nincs-ilyen' },
  ] });
  assert.equal(isGoalEnabled(m, 'akos-veyra-jovahagyas'), true);
  assert.equal(m.entries.length, 1); assert.equal(m.entries[0].goalId, null);
});
test('javaslat célhoz kötése memória-kontextussal', () => {
  const m = createVorqiMemory();
  const p = bindProposalToGoal({ title: 'Moderation appeal guide', detail: 'community moderation policy report' }, m);
  assert.equal(p.goalId, 'biztonsagos-moderacio');
  assert.ok(p.detail.includes('Cél: Biztonságos moderáció'));
  assert.ok(p.memoryContext.length >= 1);
  const q = bindProposalToGoal({ title: 'Valami teljesen más', detail: 'xyz qqq' }, m);
  assert.equal(q.goalId, null); assert.ok(q.goalBinding.includes('Ákos döntése'));
});
