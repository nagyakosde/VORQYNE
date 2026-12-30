import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('./' + f, import.meta.url), 'utf8');

test('VORQI kompakt fejléc chat-nézetben, üzenetváltás tágabb', () => {
  const s = read('vorqi.tsx');
  assert.match(s, /messages\.length > 0 \? 64 : 120/);
  assert.match(s, /lineHeight: 22, flexShrink: 1/);
  assert.match(s, /paddingRight: 16/);
  assert.match(s, /showsHorizontalScrollIndicator=\{false\}/);
  assert.match(s, /minHeight: 40/);
});
test('chip nem zsugorodik, felirat egy sor', () => {
  const s = read('PremiumUI.tsx');
  assert.match(s, /flexShrink:0/);
  assert.match(s, /numberOfLines=\{1\}/);
});
test('profil menü teljes alcím, settings egységes alsó térköz', () => {
  assert.match(read('profile-menu.tsx'), /shadow mód, csak javaslat/);
  assert.match(read('settings.tsx'), /scrollBottomPadding\(insets\.bottom\)/);
});
test('fotel/owner tágabb csevegés, komment sáv safe-area', () => {
  assert.match(read('vorqi-owner.tsx'), /height: 360/);
  assert.match(read('comments.tsx'), /insets\.bottom \+ 8/);
});
