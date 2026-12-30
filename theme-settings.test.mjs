import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');

test('egyetlen Gemini dizájn: három témamód törölve', () => {
  const theme = read('theme.ts');
  assert.match(theme, /export type ThemeMode = 'vorqyne'/);
  assert.doesNotMatch(theme, /light: \{|dark: \{|'light' \| 'dark'/);
  for (const c of ['#070914','#0D1126','#00E5FF','#FF2E93','#9D4EDD','#F5C563','#C6932C','rgba(20,24,48,0.72)']) assert.ok(theme.includes(c), c);
  const provider = read('lib/appTheme.tsx');
  assert.match(provider, /applyThemeMode\('vorqyne'\)/);
  assert.doesNotMatch(provider, /AsyncStorage|multiGet|getItem/);
  const settings = read('settings.tsx');
  assert.match(settings, /GEMINI DIZÁJN/);
  assert.match(settings, /Gemini dizájn aktív · egyetlen dizájnrendszer/);
  assert.doesNotMatch(settings, /Világos mód|Sötét mód|VORQYNE mód|TÉMA BEÁLLÍTÁS|setThemeMode/);
  assert.match(read('_layout.tsx'), /<StatusBar style="light" \/>/);
  assert.doesNotMatch(read('components/AuroraBackdrop.tsx'), /mode !== 'vorqyne'/);
  assert.doesNotMatch(read('notifications.tsx'), /themeMode==='vorqyne'/);
});

test('Gemini felületek: dokk, avatar, gombok, belépés alsó menü nélkül', () => {
  const nav = read('components/PrimaryNav.tsx');
  assert.ok(nav.includes('#00E5FF') && nav.includes('#FF2E93') && nav.includes('#F5C563'));
  assert.match(nav, /rgba\(20,24,48,0\.88\)/);
  const avatar = read('components/VorqiAvatar.tsx');
  assert.ok(avatar.includes('#00E5FF') && avatar.includes('#FF2E93'));
  assert.doesNotMatch(read('login.tsx'), /PrimaryNav/);
  assert.doesNotMatch(read('index.tsx'), /PrimaryNav/);
  assert.match(read('PremiumUI.tsx'), /backgroundColor:C\.glass/);
  assert.match(read('PremiumUI.tsx'), /<AuroraBackdrop \/>/);
});

test('videófelületen fehér szöveg, Alkotás kártyái olvashatók', () => {
  for (const f of ['home.tsx','live-viewer.tsx','components/VideoActionRail.tsx']) assert.match(read(f), /color: ?'white'|color="white"/, f);
  const create = read('create.tsx');
  assert.match(create, /backgroundColor: 'rgba\(20,24,48,0\.72\)'/);
  assert.match(create, /color: '#FAFCFE', fontWeight: '800', fontSize: 15/);
});
