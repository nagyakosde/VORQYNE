import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');

test('P1 kanonikus tokenek egyetlen forrásból', () => {
  const t = read('lib/tokens.ts');
  for (const c of ['#070B19', '#0D1326', 'rgba(13, 19, 38, 0.72)', '#22D3EE', '#EC4899', '#F59E0B',
    'rgba(226, 232, 240, 0.14)', 'rgba(34, 211, 238, 0.45)', 'rgba(245, 158, 11, 0.45)']) assert.ok(t.includes(c), c);
  assert.match(t, /shadowOpacity: 0\.2, shadowRadius: 14, elevation: 4/);
  assert.match(read('lib/vorqyneTokens.ts'), /from '\.\/tokens'/);
});

test('P0 egységes alsó puffer és felső safe-area', () => {
  assert.match(read('lib/tokens.ts'), /return DOCK_HEIGHT \+ insetsBottom \+ 16/);
  for (const f of ['profile-menu.tsx', 'explore.tsx', 'videos.tsx', 'profile.tsx', 'PremiumUI.tsx']) {
    assert.match(read(f), /scrollBottomPadding\(insets\.bottom\)/, f);
    assert.match(read(f), /insets\.top ?\+ ?8/, f);
  }
  assert.match(read('vorqi-owner.tsx'), /const bottomPad = DOCK_HEIGHT \+ insets\.bottom \+ 16/);
});

test('P0 feed teljes képernyős videó, háttér minden fő képernyőn', () => {
  const home = read('home.tsx');
  assert.match(home, /<AuroraBackdrop \/>/);
  assert.match(home, /top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%'.*contentFit="cover"/);
  for (const f of ['vorqi.tsx', 'vorqi-owner.tsx', 'login.tsx', 'index.tsx', 'explore.tsx', 'profile-menu.tsx']) {
    assert.match(read(f), /AuroraBackdrop/, f);
  }
  const bg = read('components/AuroraBackdrop.tsx');
  assert.match(bg, /rgba\(34,211,238,0\.20\)/);
  assert.match(bg, /rgba\(157,77,221,0\.22\)/);
});

test('P0 fotel szanitizált buborék, rövid Profil menü alcím', () => {
  const owner = read('vorqi-owner.tsx');
  assert.match(owner, /sanitizeChatText/);
  assert.match(owner, /Részletek/);
  assert.doesNotMatch(owner, /backgroundColor:c\.from==='Ákos'?'#F59E0B'/);
  assert.match(read('profile-menu.tsx'), /BEKAPCSOLVA · shadow mód, csak javaslat/);
});

test('P1 egyetlen BottomDock, GlassCard blur, AccordionCard, parancs-rács', () => {
  const nav = read('components/PrimaryNav.tsx');
  assert.match(nav, /export function BottomDock/);
  assert.match(nav, /export const PrimaryNav = BottomDock/);
  assert.match(nav, /BlurView/);
  assert.doesNotMatch(nav, /pathname === '\/explore' \|\| pathname === '\/vorqi'/);
  const ui = read('PremiumUI.tsx');
  assert.match(ui, /BlurView/);
  assert.match(ui, /export function AccordionCard/);
  const owner = read('vorqi-owner.tsx');
  assert.match(owner, /AccordionCard title="⚙ Beállítások"/);
  assert.match(owner, /AccordionCard title=\{`◎ Célok/);
  assert.match(owner, /AccordionCard title="◇ Memória és szerkesztés"/);
  assert.match(owner, /width: '48%'/);
});
