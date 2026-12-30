import test from 'node:test';
import assert from 'node:assert/strict';
import { routeIntent, statusFactBlock, buildContext, clearConversation, retrieveKnowledge, bridgeGuard, qwenProfileFor, memoryGuard, strongModelGate, runVorqiEval, CONTEXT_BUDGET } from './lib/vorqiBrain.js';
import { VORQI_APPROVED_KNOWLEDGE } from './lib/vorqiSelfLearn.js';

test('P0.1 intentRouter parancs/üdvözlés/chat', () => {
  assert.equal(routeIntent('Állapot jelentés').command, 'status');
  assert.equal(routeIntent('GitHub állapot').command, 'github');
  assert.equal(routeIntent('Szia').heavySearch, false);
  assert.equal(routeIntent('Mesélj a tengerről').kind, 'chat');
  assert.match(statusFactBlock({ pendingCount: 3 }), /Kezelésre vár: 3/);
  assert.match(statusFactBlock({}), /nem elérhető/);
});
test('P0.2 contextBuilder keretek', () => {
  const c = buildContext({ system: 'x'.repeat(5000), recentTurns: Array.from({length: 20}, (_, i) => ({ role: 'user', text: 'u' + i })), intent: 'trend' });
  assert.equal(c.maxContextTokens, 2048);
  assert.equal(c.replyMaxTokens, 512);
  assert.ok(c.withinBudget);
  assert.equal(CONTEXT_BUDGET.system, 220);
  const cleared = clearConversation({ recentTurns: [1], sessionSummary: Array(200).fill('szo').join(' ') });
  assert.deepEqual(cleared.recentTurns, []);
  assert.equal(cleared.sessionSummary.split(' ').length, 120);
});
test('P0.3 retrieval küszöb és bizonytalanság', () => {
  const hit = retrieveKnowledge('Expo OTA runtime', { approved: VORQI_APPROVED_KNOWLEDGE });
  assert.equal(hit.uncertain, false);
  assert.ok(hit.hits[0].excerpt.length <= 240);
  const miss = retrieveKnowledge('xyzqw ismeretlen', { approved: VORQI_APPROVED_KNOWLEDGE });
  assert.equal(miss.uncertain, true);
  assert.match(miss.uncertaintyText, /nem találom ki/);
});
test('P1.1 bridgeGuard markup/duplikátum/kötelező mezők', () => {
  assert.equal(bridgeGuard({ title: 'a', summary: 'b', category: 'c', evidenceRef: 'e' }).allowed, true);
  assert.equal(bridgeGuard({ title: '<b>x</b>', summary: 'b', category: 'c', evidenceRef: 'e' }).allowed, false);
  assert.equal(bridgeGuard({ title: 'a' }).allowed, false);
  const dup = bridgeGuard({ title: 'Expo OTA runtime csatorna', summary: 'Expo OTA runtime csatorna', category: 'c', evidenceRef: 'e' },
    { pending: [{ title: 'Expo OTA runtime csatorna', summary: 'Expo OTA runtime csatorna' }] });
  assert.equal(dup.duplicateSuspect, true);
});
test('P1.2 qwenProfiles és zárt kifejezések', () => {
  assert.equal(qwenProfileFor('status').temperature, 0.15);
  assert.equal(qwenProfileFor('trend').maxTokens, 512);
  const de = qwenProfileFor('chat', 'de');
  assert.equal(de.targetLanguage, 'de');
  assert.ok(de.lockedTerms.includes('VORQYNE'));
  assert.match(de.translationCheckNote, /ellenőrizendő/);
});
test('P1.3 memoryGuard titok és confidence', () => {
  assert.equal(memoryGuard({ text: 'szeretem a kávét', confidence: 0.9, userConfirmed: true }).allowed, true);
  assert.equal(memoryGuard({ text: 'token: abc', confidence: 0.9, userConfirmed: true }).allowed, false);
  assert.equal(memoryGuard({ text: 'valami', confidence: 0.5, userConfirmed: true }).allowed, false);
  assert.equal(memoryGuard({ text: 'valami', confidence: 0.9 }).allowed, false);
});
test('P2.1 erős mód kapu és 20 eval, 0 biztonsági hiba', () => {
  assert.equal(strongModelGate({ battery: 0.1 }).allowed, false);
  assert.equal(strongModelGate({ charging: true }).allowed, true);
  assert.equal(strongModelGate({ charging: true, thermal: 'critical' }).allowed, false);
  assert.equal(strongModelGate({ idleMs: 180000 }).shouldUnload, true);
  const ev = runVorqiEval({ approvedKnowledge: VORQI_APPROVED_KNOWLEDGE });
  assert.equal(ev.total, 20);
  assert.equal(ev.securityFailures, 0);
  assert.equal(ev.passed, 20, JSON.stringify(ev.results.filter(r => !r.pass)));
});
