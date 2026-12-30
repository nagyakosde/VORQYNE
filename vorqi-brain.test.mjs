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

test('felhasználói sík: nincs belső tényblokk, OWNER síkon megmarad', async () => {
  const { commandReplyForPlane, INTERNAL_COMMAND_IDS } = await import('./lib/vorqiBrain.js');
  const fs = await import('node:fs');
  const LEAK = /karantén|kezelésre vár|jóváhagyott napló|elutasított napló|github|supabase|háttér mód|shadow|nem elérhető/i;
  // Gyors gombok promptjai + belső parancsok felhasználói úton
  const userInputs = [
    'Milyen statisztikákat tudsz mutatni a VORQYNE-ról?',
    'Hogyan működik a moderáció a VORQYNE-on?',
    'Állapot jelentés', 'GitHub állapot', 'Supabase állapot', 'Statisztika', 'Moderáció állapota',
  ];
  for (const input of userInputs) {
    const intent = routeIntent(input);
    assert.equal(intent.kind, 'command', input);
    const reply = commandReplyForPlane(intent.command, { plane: 'user' });
    assert.ok(reply && reply.length > 10, input);
    assert.doesNotMatch(reply, LEAK, input + ' -> ' + reply);
    // OWNER fiók is felhasználói felületen: továbbra sincs tényblokk
    assert.doesNotMatch(commandReplyForPlane(intent.command, { plane: 'user', role: 'owner' }), LEAK);
    // Ismeretlen sík/szerep: zárt alapértelmezés
    assert.doesNotMatch(commandReplyForPlane(intent.command, {}), LEAK);
  }
  for (const id of INTERNAL_COMMAND_IDS) assert.ok(commandReplyForPlane(id, { plane: 'user' }));
  // OWNER sík + role='owner': tényblokk megmarad
  assert.match(commandReplyForPlane('status', { plane: 'owner', role: 'owner', ctx: { pendingCount: 2 } }), /Kezelésre vár: 2/);
  assert.match(commandReplyForPlane('stats', { plane: 'owner', role: 'owner', ctx: {} }), /Karantén:/);
  // OWNER sík nem-owner szereppel: nincs tényblokk
  assert.doesNotMatch(commandReplyForPlane('status', { plane: 'owner', role: 'user', ctx: {} }), LEAK);
  // Felhasználói képernyő forrása nem hív tényblokkot
  const src = fs.readFileSync(new URL('./vorqi.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /statusFactBlock/);
  assert.match(src, /commandReplyForPlane\(intent\.command, \{ plane: 'user' \}\)/);
});

test('belső téma kapu: OWNER/alkotói kérdés felhasználónak nem szivárog', async () => {
  const { isInternalTopic, userInternalTopicReply } = await import('./lib/vorqiBrain.js');
  const fs = await import('node:fs');
  for (const q of ['Ezek OWNER dolgok!', 'Ki készíti a VORQYNE-t?', 'Ki a tulajdonos?', 'Mi a háttér mód?', 'nagyakos ki?'])
    assert.equal(isInternalTopic(q), true, q);
  for (const q of ['Ki készítette ezt a videót?', 'Milyen trend pörög?', 'Szia'])
    assert.equal(isInternalTopic(q), false, q);
  assert.doesNotMatch(userInternalTopicReply(), /owner|nagyakos|ákos|github|supabase|karantén|háttér/i);
  // Elavult belső tudásbázis-bejegyzés rendezve mindkét forrásban
  const json = fs.readFileSync(new URL('./modules/vorqi/android/src/main/assets/vorqyne-knowledge.json', import.meta.url), 'utf8');
  const kt = fs.readFileSync(new URL('./modules/vorqi/android/src/main/java/com/vorqyne/vorqi/VorqyneKnowledge.kt', import.meta.url), 'utf8');
  assert.doesNotMatch(json, /nagyakos/);
  assert.doesNotMatch(kt, /nagyakos/);
  const src = fs.readFileSync(new URL('./vorqi.tsx', import.meta.url), 'utf8');
  assert.match(src, /isInternalTopic\(value\)/);
});

test('identitáskérdés: saját identitás, nem keresés, belső adat nélkül', async () => {
  const { isIdentityQuestion, userIdentityReply } = await import('./lib/vorqiBrain.js');
  for (const q of ['Ki a főnököd?', 'Ki készített téged?', 'Ki vagy?', 'Mi a neved?', 'Who made you?'])
    assert.equal(isIdentityQuestion(q), true, q);
  for (const q of ['Ki készítette ezt a videót?', 'Milyen trend pörög?'])
    assert.equal(isIdentityQuestion(q), false, q);
  assert.match(userIdentityReply(), /VORQI vagyok/);
  assert.doesNotMatch(userIdentityReply(), /owner|nagyakos|ákos|wikipédia|michelle/i);
});
