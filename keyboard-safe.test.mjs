import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

test('egységes billentyűzet-kezelő padding viselkedéssel mindkét platformon', () => {
  const s = read('./components/KeyboardSafeView.tsx');
  assert.match(s, /behavior="padding"/);
  assert.match(s, /useKeyboardHeight/);
  assert.match(s, /keyboardDidShow/);
  assert.match(s, /keyboardDidHide/);
});

test('Screen űrlapok (regisztráció, jelszó, profil, kiutalás, LIVE cím) védettek', () => {
  const s = read('./PremiumUI.tsx');
  assert.match(s, /<KeyboardSafeView><PullRefreshScrollView/);
  assert.match(s, /automaticallyAdjustKeyboardInsets/);
});

test('közvetlen képernyők írómezője billentyűzet felett marad', () => {
  for (const f of ['./login.tsx', './explore.tsx', './videos.tsx', './settings.tsx', './notifications.tsx', './private-messages.tsx', './shop.tsx']) {
    assert.match(read(f), /KeyboardSafeView/, f);
  }
  assert.match(read('./publish.tsx'), /behavior="padding"/);
  assert.match(read('./comments.tsx'), /behavior="padding"/);
  assert.doesNotMatch(read('./comments.tsx'), /Platform\.OS === 'ios' \? 'padding' : undefined/);
  assert.doesNotMatch(read('./publish.tsx'), /Platform\.OS === 'ios' \? 'padding' : undefined/);
});

test('LIVE host chat írósáv a billentyűzettel emelkedik', () => {
  const s = read('./live-studio.tsx');
  assert.match(s, /useKeyboardHeight\(\)/);
  assert.match(s, /insets\.bottom\+keyboardHeight/);
});
