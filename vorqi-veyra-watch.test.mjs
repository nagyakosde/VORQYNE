import test from 'node:test'; import assert from 'node:assert/strict';
import { buildVeyraWatch, veyraWatchSummary, VEYRA_WATCH_LIMIT } from './lib/vorqiVeyraWatch.js';
import { createVorqiMemory } from './lib/vorqiMemory.js';
import { buildSelfModel } from './lib/vorqiSelfModel.js';
test('Veyra figyelő őszinte korlát: nem 24 órás élő jelenlét', () => {
  const w = buildVeyraWatch({});
  assert.equal(w.livePresence24h, false);
  assert.equal(w.visibleTo, 'owner_only');
  assert.ok(VEYRA_WATCH_LIMIT.includes('nem szó szerint 24 órás'));
});
test('állapot, karantén, hiba, Veyra státusz, utolsó események', () => {
  const memory = createVorqiMemory();
  const proposals = [
    { title: 'Új javaslat', status: 'pending_owner_and_veyra', createdAt: '2026-12-28T20:00:00Z' },
    { title: 'Gyanús forrás', status: 'quarantined', createdAt: '2026-12-28T20:01:00Z' },
    { title: 'Jóváhagyott', status: 'owner_approved_pending_veyra', createdAt: '2026-12-28T20:02:00Z' },
  ];
  const w = buildVeyraWatch({ selfModel: buildSelfModel({ memory, proposals }), memory, proposals,
    continuity: { reflectionJournal: [{ at: '2026-12-28T20:03:00Z', text: 'Önreflexió szöveg' }] },
    chat: [{ from: 'Ákos', text: 'Állapot?', at: '2026-12-28T20:04:00Z' }],
    learnMsg: 'Tudásgyűjtés hiba: HTTP 503' });
  assert.equal(w.proposals.quarantined, 1);
  assert.ok(w.errors.some(e => e.includes('Karantén')));
  assert.ok(w.errors.some(e => e.includes('hiba')));
  assert.ok(w.veyraReview.pendingCount >= 2);
  assert.ok(w.lastEvents.some(e => e.kind === 'OWNER chat'));
  assert.ok(w.lastEvents.length <= 10);
  const s = veyraWatchSummary(w);
  assert.ok(s.includes('Veyra figyelő jelentés Ákosnak'));
  assert.ok(s.includes('nem szó szerint 24 órás'));
});

import { buildVeyraPresence, addVeyraMessage, sanitizeVeyraMessages, VEYRA_MESSAGE_LIMIT } from './lib/vorqiVeyraWatch.js';
test('Veyra jelenlét OWNER-only, avatar/név/állapot/utolsó ellenőrzés', () => {
  const p = buildVeyraPresence({ dutyLog: [{ at: '2026-12-28T20:55:00Z', action: 'veyra_eloeellenorzes' }],
    watch: { veyraReview: { pendingCount: 2 } } });
  assert.equal(p.visibleTo, 'owner_only'); assert.equal(p.name, 'Veyra'); assert.equal(p.avatarInitial, 'V');
  assert.ok(p.status.includes('előellenőrzésre vár'));
  assert.ok(p.lastCheckLabel.includes('2026-12-28 20:55'));
  assert.equal(p.livePresence24h, false);
});
test('üzenetdoboz naplóz, hamis valós idejű válasz nélkül', () => {
  const r = addVeyraMessage([], 'Veyra, nézd át kérlek a javaslatokat.');
  assert.equal(r.error, null); assert.equal(r.messages.length, 1);
  assert.ok(r.entry.status.includes('küldésre vár'));
  assert.ok(VEYRA_MESSAGE_LIMIT.includes('hamis választ nem írok'));
  assert.equal(addVeyraMessage([], '  ').error, 'üres üzenet');
  assert.equal(sanitizeVeyraMessages([{ text: 'szia' }, { text: '' }, null]).length, 1);
});

import { veyraActivity, buildVeyraMonitor, chairDecision, VEYRA_MONITOR_LIMIT } from './lib/vorqiVeyraWatch.js';
test('tevékenység-buborék állapot szerint', () => {
  assert.ok(veyraActivity({ working: true }).bubble.includes('Dolgozom'));
  assert.ok(veyraActivity({ watch: { proposals: { quarantined: 1 }, veyraReview: { pendingCount: 0 } } }).bubble.includes('karantén'));
  assert.ok(veyraActivity({}).bubble.includes('Figyelek'));
});
test('monitor naplófelület, nem hamis élő gép', () => {
  const m = buildVeyraMonitor({ watch: buildVeyraWatch({}), dutyLog: [], messages: [
    { at: '2026-12-28T21:00:00Z', from: 'Ákos', text: 'Szia Veyra' },
    { at: '2026-12-28T21:01:00Z', from: 'Veyra', text: 'Szia Ákos, látom' }] });
  assert.equal(m.isLiveMachine, false); assert.equal(m.visibleTo, 'owner_only');
  assert.ok(VEYRA_MONITOR_LIMIT.includes('nem hamis élő kép'));
  assert.ok(m.lines.some(l => l.includes('Ákos–Veyra üzenetek')));
  assert.ok(m.lines.some(l => l.includes('Ákos: Szia Veyra')));
  assert.ok(m.lines.some(l => l.includes('Veyra: Szia Ákos, látom')));
  assert.ok(!m.lines.some(l => l.includes('Ákos: Szia Ákos, látom')));
});
test('jóváhagyás fotelből naplózva, Ákos dönt', () => {
  const list = [{ title: 'Tudás', status: 'pending_owner_and_veyra' }];
  const r = chairDecision(list, 0, true);
  assert.equal(r.proposals[0].status, 'owner_approved_pending_veyra');
  assert.equal(r.logEntry.action, 'akos_jovahagyas_fotelbol');
  const r2 = chairDecision(list, 0, false);
  assert.equal(r2.proposals[0].status, 'rejected_by_owner');
  assert.ok(chairDecision(list, 9, true).error);
});
