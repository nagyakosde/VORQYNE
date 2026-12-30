import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');

test('Gemini pixel: háttér nem aurora fotó, dokk referencia méret', () => {
  const bg = read('./components/AuroraBackdrop.tsx');
  assert.match(bg, /#070914/); assert.doesNotMatch(bg, /notificationsBackdrop/);
  const nav = read('./components/PrimaryNav.tsx');
  assert.match(nav, /left: 16, right: 16/); assert.match(nav, /height: 64/);
  assert.match(nav, /width: 60, height: 60/); assert.match(nav, /home-outline/);
});

test('Gemini pixel: Felfedezés chips a LIVE kártya előtt, VORQI kártya', () => {
  const s = read('./explore.tsx');
  assert.ok(s.indexOf("label: 'Trend'") >= 0);
  assert.ok(s.indexOf('filters.map') < s.indexOf("<TouchableOpacity onPress={() => router.push('/live-grid'"));
  assert.match(s, /CREATE • CONNECT • INSPIRE/);
  assert.match(s, /Keress alkotókat, trendeket/);
});

test('Gemini pixel: Alkotás/Videók/Profil/Profil menü referencia elrendezés', () => {
  assert.match(read('./create.tsx'), /Élő adás indítása/);
  assert.match(read('./create.tsx'), /TARTALOM LÉTREHOZÁSA • VÁLASSZ FORMÁTUMOT/);
  const v = read('./videos.tsx');
  assert.match(v, /height: 108, borderRadius: 14/);
  assert.doesNotMatch(v, /alignSelf: 'center', top: 72/);
  assert.match(read('./profile.tsx'), /width: 156, height: 156/);
  assert.match(read('./profile-menu.tsx'), /COIN egyenleg/);
  assert.match(read('./profile-menu.tsx'), /isVorqi/);
});

test('Gemini pixel: VORQI chat fejléc, chipek, hangmintás pill, dokk', () => {
  const s = read('./vorqi.tsx');
  assert.match(s, /VORQI AI SEGÉD/); assert.match(s, /Hangminta:/);
  assert.match(s, /ScrollView horizontal/); assert.match(s, /<PrimaryNav \/>/);
  assert.match(read('./components/VideoActionRail.tsx'), /\+1/);
});
