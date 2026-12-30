import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const profile = readFileSync(new URL('./profile.tsx', import.meta.url), 'utf8');
const nav = readFileSync(new URL('./components/PrimaryNav.tsx', import.meta.url), 'utf8');
test('profil gombok squircle üveges stílusban, eredeti elrendezéssel', () => {
  assert.match(profile, /flexDirection:'row',gap:8,marginHorizontal:16,marginTop:14/);
  assert.match(profile, /flex:1\.35,borderRadius:16/);
  assert.match(profile, /t\('profileEdit'\)/);
  assert.match(profile, /t\('share'\)/);
  assert.match(profile, /t\('messages'\)/);
  assert.doesNotMatch(profile, /borderRadius:24/);
});
test('fülek szegmentált üvegsávban, eredeti pozícióban', () => {
  assert.match(profile, /flexDirection:'row',marginTop:16,paddingHorizontal:10/);
  assert.match(profile, /borderRadius:18/);
});
test('alsó navigáció lebegő dokk, Profil jobb alsó, eredeti méret és alsó pozíció', () => {
  assert.match(nav, /left: 14, right: 14, bottom: Platform\.OS === 'ios' \? 12 : 30, height: 68/);
  const labels = [...nav.matchAll(/labelKey: '([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(labels, ['home','explore','create','videos','profile']);
});
