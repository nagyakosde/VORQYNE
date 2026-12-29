import test from 'node:test'; import assert from 'node:assert/strict';
import { VORQI_MIXED_LOCKS, VORQI_MIXED_LIMITS, defaultMixedState, sanitizeMixedState, isMixedDue, recordMixedRun, mixedDailyLogText, dayKey } from './lib/vorqiMixedCollect.js';
test('vegyes: Wi-Fi és mobilnet is, nincs automata beépítés', () => {
  assert.equal(VORQI_MIXED_LOCKS.wifiOnly, false);
  assert.equal(VORQI_MIXED_LOCKS.mobileAllowed, true);
  assert.equal(VORQI_MIXED_LOCKS.autoApplyKnowledge, false);
  assert.equal(VORQI_MIXED_LOCKS.visibleToUsers, false);
  assert.equal(VORQI_MIXED_LIMITS.intervalMs, 3600000);
});
test('óránként esedékes, kikapcsolva nem', () => {
  const now = new Date('2026-12-29T18:00:00');
  assert.equal(isMixedDue(defaultMixedState(), now), true);
  assert.equal(isMixedDue({ enabled: true, lastRunAt: '2026-12-29T17:30:00', days: {} }, now), false);
  assert.equal(isMixedDue({ enabled: true, lastRunAt: '2026-12-29T16:59:00', days: {} }, now), true);
  assert.equal(isMixedDue({ enabled: false, lastRunAt: null, days: {} }, now), false);
});
test('napi napló összesít, karantén külön, napi plafon megállít', () => {
  const now = new Date('2026-12-29T18:00:00');
  let s = recordMixedRun(defaultMixedState(), { proposals: [{ title: 'A', sourceUrl: 'https://a.example' }, { title: 'B', status: 'quarantined' }], skipped: [1, 2], errors: ['x'] }, now);
  s = recordMixedRun(s, { proposals: [], skipped: [1], errors: [] }, new Date('2026-12-29T19:00:00'));
  const text = mixedDailyLogText(s, now);
  assert.match(text, /2 kör/); assert.match(text, /2 új javaslat/); assert.match(text, /1 karantén/); assert.match(text, /3 kihagyott/);
  const capped = { enabled: true, lastRunAt: null, days: { [dayKey(now)]: { runs: 12, fresh: 24, quarantined: 0, skipped: 0, errors: 0, sources: [], lastRunAt: null } } };
  assert.equal(isMixedDue(capped, now), false);
});
test('sérült állapot biztonságosan tisztul', () => {
  const s = sanitizeMixedState({ enabled: 'x', days: { rossz: { runs: 9 }, '2026-12-29': { runs: -2, fresh: '3' } } });
  assert.equal(s.enabled, true); assert.equal(s.days['2026-12-29'].runs, 0); assert.equal(s.days['2026-12-29'].fresh, 3);
});

test('napi napló hiba okát is mutatja', () => {
  const now = new Date('2026-12-29T18:51:00');
  const s = recordMixedRun(defaultMixedState(), { proposals: [], skipped: [], errors: ['moderation: keresés hiba'] }, now);
  assert.match(mixedDailyLogText(s, now), /1 hiba/);
  assert.match(mixedDailyLogText(s, now), /Hiba oka: moderation/);
});
