import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const profile = readFileSync(new URL('./profile-menu.tsx', import.meta.url), 'utf8');
const owner = readFileSync(new URL('./vorqi-owner.tsx', import.meta.url), 'utf8');
const fotel = readFileSync(new URL('./veyra-fotel.tsx', import.meta.url), 'utf8');
const route = readFileSync(new URL('./app/veyra-fotel.tsx', import.meta.url), 'utf8');
test('Veyra fotel külön menüpont Profil menüben, csak OWNER látja', () => {
  assert.match(profile, /role === 'owner' \? \[\{ icon: 'eye-outline', label: 'Veyra fotel'/);
  assert.match(profile, /route: '\/veyra-fotel'/);
  assert.match(profile, /label: 'VORQI háttér mód'/);
});
test('külön útvonal fotel nézettel, OWNER ellenőrzéssel', () => {
  assert.match(fotel, /view="fotel"/);
  assert.match(route, /from '..\/veyra-fotel'/);
  assert.match(owner, /isOwner !== true/);
  assert.match(owner, /Nem OWNER felhasználó nem láthatja és nem érheti el/);
});
test('fotel átlátható szakaszok, mozgó Veyra, buborék, jóváhagyás, monitor, híd', () => {
  for (const x of ['Áttekintés','Üzenet','Jóváhagyás','Monitor · Híd','Animated.View','activity.bubble','Jóváhagyom fotelből','Veyra gépe/monitora','Diagnosztika (normál használatban nem kell)','Diagnosztika: híd szinkron ellenőrzése','Diagnosztika: figyelő jelentés megosztása','15 másodpercenként automatikusan frissül']) assert.ok(owner.includes(x), x);
  assert.ok(!owner.includes('Veyra híd szinkron kísérlet'));
  assert.ok(!owner.includes('Veyra figyelő jelentés küldése'));
  assert.match(owner, /m\.from === 'Veyra' \? 'flex-start' : 'flex-end'/);
  assert.match(owner, /m\.from === 'Veyra' \? '#0A2E1F' : '#3B0A4D'/);
  assert.match(owner, /KeyboardAvoidingView behavior=\{Platform.OS === 'ios' \? 'padding' : 'height'\}/);
  assert.match(owner, /useSafeAreaInsets/);
});
test('fotel nincs VORQI háttér panelben, panel szakaszokra bontva', () => {
  assert.match(owner, /\{isFotel \? \(\(\) => \{ const watchModel/);
  assert.match(owner, /1 · Háttér mód és szigorúság/);
  assert.match(owner, /2 · Önmodell, memória, önfejlesztés és javaslatok/);
});
