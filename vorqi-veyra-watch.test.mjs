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
