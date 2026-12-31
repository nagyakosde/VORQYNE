import test from 'node:test';
import assert from 'node:assert/strict';
import { CONVERSATION_BOX, QWEN_PROFILES, qwenProfileFor, normalizeConversationInput, conversationReply, clearConversationState, runConversationEval, postFilterConversationReply } from './lib/vorqiBrain.js';

test('társalgás doboz konfiguráció', () => {
  assert.equal(CONVERSATION_BOX.id, 'life_conversation');
  assert.equal(CONVERSATION_BOX.scope, 'public_conversation');
  assert.equal(CONVERSATION_BOX.priority, 85);
  assert.equal(CONVERSATION_BOX.allowRagFallback, false);
  assert.equal(CONVERSATION_BOX.appendNothing, true);
  assert.equal(CONVERSATION_BOX.maxContextTokens, 2048);
  assert.deepEqual({ ...QWEN_PROFILES.conversation }, { temperature: 0.45, top_p: 0.88, repeat_penalty: 1.12, maxTokens: 180 });
  assert.equal(qwenProfileFor('conversation').temperature, 0.45);
});
test('normalize: szleng, nyújtott betű, profanity belső jelzés', () => {
  const n = normalizeConversationInput('am sztem tok okes nvm');
  assert.match(n.normalized, /amugy szerintem/);
  assert.equal(n.register, 'szleng');
  assert.ok(normalizeConversationInput('kurva szar').profanityLevel >= 2);
  assert.equal(normalizeConversationInput('szia').profanityLevel, 0);
});
test('eval 10/10, szivárgás és visszhang nélkül', () => {
  const r = runConversationEval();
  assert.equal(r.passed, r.total, JSON.stringify(r.results.filter((x) => !x.pass)));
  assert.ok(r.total >= 10);
});
test('ambiguous: max 1 kérdés, 2 kör után kulcsszó', () => {
  let s = {};
  for (let i = 0; i < 3; i++) { const r = conversationReply('es az?', s); assert.equal(r.questionCount, 1); s = r.state; if (i === 2) assert.match(r.text, /kulcsszót/); }
});
test('kontextus max 6 kör, törlés ürít, titok nem mentődik', () => {
  let s = {};
  for (let i = 0; i < 8; i++) s = conversationReply('szia', s).state;
  assert.ok(s.recentTurns.length <= 6);
  assert.deepEqual(clearConversationState().recentTurns, []);
  const r = conversationReply('a jelszavam: titok123', {});
  assert.ok(!JSON.stringify(r.state).includes('titok123'));
});
test('postFilter: sablon, URL, @név, CTA tiltva', () => {
  const out = postFilterConversationReply('Szívességnek! Nézd https://x.hu @nagyakos Miben segíthetek még?');
  assert.ok(!/szivesseg|https|@|segithetek/i.test(out.normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
});
test('app-kérdés nem társalgás', () => {
  assert.equal(conversationReply('hogyan töltsek fel videót?', {}), null);
  assert.equal(conversationReply('Statisztika', {}), null);
});

import { runIdentityEval, identityGuard, answerFromKnowledgeBoxes } from './lib/vorqiBrain.js';
test('app_identity hallucináció regresszió: mire jó a VORQYNE', () => {
  const r = runIdentityEval();
  assert.equal(r.passed, r.total, JSON.stringify(r.results.filter((x) => !x.pass)));
  assert.match(answerFromKnowledgeBoxes('ki a fonokod').text, /VORQI vagyok/);
  assert.ok(identityGuard('mire jo a vorqyne', 'termékek szállításához való eszköz').blocked);
});
