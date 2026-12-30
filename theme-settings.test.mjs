import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');

test('egyetlen Gemini dizájn: három témamód törölve', () => {
  const theme = read('theme.ts') + read('lib/vorqyneTokens.ts') + read('lib/tokens.ts');
  assert.match(theme, /export type ThemeMode = 'vorqyne'/);
  assert.doesNotMatch(theme, /light: \{|dark: \{|'light' \| 'dark'/);
  for (const c of ['#070B19','#0D1326','#22D3EE','#EC4899','#9D4EDD','#F59E0B','#F59E0B','rgba(13, 19, 38, 0.72)']) assert.ok(theme.includes(c), c);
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
  assert.ok(nav.includes('TOKENS.gradients.neon') && nav.includes('#F59E0B'));
  assert.match(nav, /rgba\(13,19,38,0\.72\)/);
  const avatar = read('components/VorqiAvatar.tsx');
  assert.ok(avatar.includes('#22D3EE') && avatar.includes('#EC4899'));
  assert.doesNotMatch(read('login.tsx'), /PrimaryNav/);
  assert.doesNotMatch(read('index.tsx'), /PrimaryNav/);
  assert.match(read('PremiumUI.tsx'), /backgroundColor:TOKENS\.colors\.surface/);
  assert.match(read('PremiumUI.tsx'), /<AuroraBackdrop \/>/);
});

test('videófelületen fehér szöveg, Alkotás kártyái olvashatók', () => {
  for (const f of ['home.tsx','live-viewer.tsx','components/VideoActionRail.tsx']) assert.match(read(f), /color: ?'white'|color="white"/, f);
  const create = read('create.tsx');
  assert.match(create, /backgroundColor: 'rgba\(13,19,38,0\.72\)'/);
  assert.match(create, /color: '#FAFCFE', fontWeight: '800', fontSize: 15/);
});
