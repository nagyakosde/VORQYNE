import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
const tr = fs.readFileSync(new URL('./lib/i18n/translations.ts', import.meta.url), 'utf8');
const idx = fs.readFileSync(new URL('./index.tsx', import.meta.url), 'utf8');
test('welcome keys in all 32 languages', () => {
  for (const k of ['welcomeHeadline', 'community', 'createAccount', 'orContinue', 'chooseLanguage']) {
    assert.equal((tr.match(new RegExp(k + ":'", 'g')) || []).length, 32, k);
  }
});
test('welcome has top-right globe selector listing all languages', () => {
  assert.match(idx, /🌐/);
  assert.match(idx, /EUROPEAN_LANGUAGES\.map/);
  assert.match(idx, /setAppLanguage\(l\.code\)/);
  assert.match(idx, /top: insets\.top \+ 8, right: 16/);
  assert.match(idx, /t\('welcomeHeadline'\)/);
  assert.match(idx, /t\('createAccount'\)/);
  assert.doesNotMatch(idx, /Oszd meg a pillanataidat/);
});
