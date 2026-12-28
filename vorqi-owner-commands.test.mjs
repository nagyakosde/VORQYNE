import test from 'node:test';
import assert from 'node:assert/strict';
import { VORQI_OWNER_COMMANDS, matchOwnerCommand, ownerReply } from './lib/vorqiOwnerCommands.js';

test('parancs gombok tudásbázis témákkal', () => {
  assert.ok(VORQI_OWNER_COMMANDS.length >= 10);
  for (const id of ['status','moderation','development','knowledge','github','supabase','proposals','knowledge-base','strictness','help'])
    assert.ok(VORQI_OWNER_COMMANDS.some(c => c.id === id), id);
});
test('sima magyar írás értelmes válasz', () => {
  assert.match(ownerReply('Szia, hogy állunk?'), /Ákos/);
  assert.match(ownerReply('mi van a moderációval és a panaszokkal'), /Moderáció/);
  assert.match(ownerReply('fejleszteni kéne valamit, hiba van'), /Fejlesztés/);
  assert.match(ownerReply('tanulj internetről'), /Önfejlesztés/);
  assert.match(ownerReply('github ota állapot'), /GitHub/);
  assert.match(ownerReply('supabase backend'), /Supabase/);
  assert.match(ownerReply('valami teljesen más'), /Értem, Ákos/);
});
test('ékezet nélkül is ért', () => {
  assert.equal(matchOwnerCommand('moderacio panasz').id, 'moderation');
  assert.equal(matchOwnerCommand('tudasbazis mit tudsz').id, 'knowledge-base');
});
test('állapot válasz magyar ékezetekkel, lenient nélkül', () => {
  const r = ownerReply('Állapot jelentés', { strictness: 'lenient', github: 'GitHub: 2a3bc63 · elérhető', supabase: 'Supabase: elérhető (csak olvasás)', pendingCount: 0, approvedCount: 4, rejectedCount: 2 });
  assert.match(r, /szigorúság enyhe/);
  assert.doesNotMatch(r, /lenient|valaszok|tudasbazisbol/);
});
import { readFileSync } from 'node:fs';
test('OWNER chat lapozható dobozban, nem telíti el képernyőt', () => {
  const src = readFileSync(new URL('./vorqi-owner.tsx', import.meta.url), 'utf8');
  assert.match(src, /height: 340/);
  assert.match(src, /nestedScrollEnabled/);
  assert.match(src, /Korábbi üzenetek betöltése/);
  assert.match(src, /chat\.slice\(-visibleChatCount\)/);
  assert.match(src, /scrollToEnd/);
  assert.match(src, /Írj VORQI-nak OWNER-ként/);
  assert.match(src, /OWNER parancsok/);
});
