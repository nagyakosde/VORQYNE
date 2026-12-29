import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const translations = readFileSync(new URL('./lib/i18n/translations.ts', import.meta.url), 'utf8');
const languages = readFileSync(new URL('./lib/i18n/languages.ts', import.meta.url), 'utf8');

test('i18n: mind a 32 nyelv minden kulcsot tartalmaz, üres fordítás nélkül', () => {
  const codes = [...languages.matchAll(/code:'([a-z]{2})'/g)].map(m => m[1]);
  assert.equal(codes.length, 32);
  const tkeyLine = translations.match(/export type TKey=([^;]+);/)[1];
  const keys = [...tkeyLine.matchAll(/'([A-Za-z]+)'/g)].map(m => m[1]);
  for (const required of ['settings','messages','notifications','live','shop','search','login','register','logout','cancel','delete','edit','back','loading','error','retry','send','accept','decline']) {
    assert.ok(keys.includes(required), `hiányzó kulcs: ${required}`);
  }
  for (const code of codes) {
    const line = translations.match(new RegExp(`^${code}:\\{(.*)\\},$`, 'm'));
    assert.ok(line, `hiányzó nyelv: ${code}`);
    const entries = Object.fromEntries([...line[1].matchAll(/([A-Za-z]+):'([^']*)'/g)].map(m => [m[1], m[2]]));
    assert.deepEqual(Object.keys(entries).sort(), [...keys].sort(), `${code}: kulcskészlet eltér`);
    for (const key of keys) assert.ok(entries[key].trim(), `${code}.${key} üres`);
  }
});

test('i18n: translations nem importál routert (körkörös import ellen)', () => {
  assert.ok(!translations.includes('expo-router'));
});

test('i18n: nyelvváltás eseménnyel frissíti a már megnyitott képernyőket', () => {
  const language = readFileSync(new URL('./language.tsx', import.meta.url), 'utf8');
  assert.ok(translations.includes("LANGUAGE_CHANGED_EVENT='vorqyne-language-changed'"));
  assert.ok(translations.includes('DeviceEventEmitter.addListener(LANGUAGE_CHANGED_EVENT'));
  assert.ok(language.includes('setAppLanguage(code)'));
  assert.ok(translations.includes('DeviceEventEmitter.emit(LANGUAGE_CHANGED_EVENT,currentLang)'));
});

test('i18n: mondatszótár minden nyelven teljes', () => {
  const texts = readFileSync(new URL('./lib/i18n/texts.ts', import.meta.url), 'utf8');
  for (const code of ['en','de','fr','es','it','pt','nl','pl','cs','sk','ro','bg','hr','sr','sl','uk','ru','el','sv','da','fi','nb','et','lv','lt','ga','mt','sq','mk','bs','is']) {
    assert.ok(texts.includes(code+':{'), `hiányzó mondatszótár: ${code}`);
  }
  assert.ok(translations.includes('export function useTr()'));
  assert.ok(texts.includes('"Adatok megjegyzése"'));
});
