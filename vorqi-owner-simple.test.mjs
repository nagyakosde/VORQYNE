import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const s = fs.readFileSync(new URL('./vorqi-owner.tsx', import.meta.url), 'utf8');
test('OWNER VORQI egyablakos avatarral és lenyitható részekkel', () => {
  assert.match(s, /VorqiAvatarView state="idle" size=\{58\}/);
  assert.match(s, /OWNER csevegés/);
  assert.match(s, /Parancsra kattintva válasz azonnal itt jelenik meg/);
  assert.match(s, /scrollToEnd/);
  assert.match(s, /⚙ Beállítások/);
  assert.match(s, /◇ Memória és szerkesztés/);
  assert.match(s, /◎ Célok/);
  assert.match(s, /Írj VORQI-nak magyarul/);
  assert.doesNotMatch(s, /OWNER parancsok · tudásbázis alapján/);
});
test('Célok egyértelmű Aktív/Inaktív jelzéssel', () => {
  assert.match(s, /● Aktív · zárolt/);
  assert.match(s, /● Aktív/);
  assert.match(s, /○ Inaktív/);
  assert.match(s, /smallBtn\('Kikapcsolás'/);
  assert.match(s, /btn\('Bekapcsolás', true/);
  assert.match(s, /smallBtn\('Jegyzet mentése'/);
  assert.doesNotMatch(s, /Cél kikapcsolása:/);
  assert.doesNotMatch(s, /Cél bekapcsolása:/);
  assert.doesNotMatch(s, /Céljegyzet mentése:/);
});
