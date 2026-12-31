import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const profile = readFileSync(new URL('./profile-menu.tsx', import.meta.url), 'utf8');
const owner = readFileSync(new URL('./vorqi-owner.tsx', import.meta.url), 'utf8');
const fotel = readFileSync(new URL('./veyra-fotel.tsx', import.meta.url), 'utf8');
const route = readFileSync(new URL('./app/veyra-fotel.tsx', import.meta.url), 'utf8');
test('Veyra fotel külön menüpont Profil menüben, csak OWNER látja', () => {
  assert.match(profile, /role === 'owner' \? \[\.\.\.\(VEYRA_FOTEL_ENABLED \? \[\{ icon: 'bed', label: 'Veyra fotel'/);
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
  for (const x of ['Ákos–Veyra csevegés','egy ablak','Parancsok','Állapot','Jóváhagyás','Monitor','Híd','Diagnosztika','Normál használatban nem kell','Animated.View','activity.bubble','Jóváhagyom fotelből','Veyra gépe/monitora','Diagnosztika: híd szinkron ellenőrzése','Diagnosztika: figyelő jelentés megosztása','15 másodpercenként automatikusan frissül','VEYRA_AVATAR_URI','resizeMode="cover"','aspectRatio: 1','borderRadius: 28, overflow: \'hidden\'']) assert.ok(owner.includes(x), x);
  assert.ok(!owner.includes('Veyra híd szinkron kísérlet'));
  assert.ok(!owner.includes('Veyra figyelő jelentés küldése'));
  assert.match(owner, /m\.from === 'Veyra' \? 'flex-start' : 'flex-end'/);
  assert.ok(owner.includes("rgba(157,77,221,0.28)") && owner.includes('SanitizedMessageText') && owner.includes('Részletek'));
  // 2026-12-31 billentyűzet-javítás: Androidon is 'padding' viselkedés kell,
  // különben a fotel írómezeje a billentyűzet alatt marad (a korábbi
  // 'height' minta ezt az állítást írta elő, tudatosan frissítve).
  assert.match(owner, /KeyboardAvoidingView behavior="padding"/);
  assert.match(owner, /useSafeAreaInsets/);
});
test('fotel nincs VORQI háttér panelben, panel szakaszokra bontva', () => {
  assert.match(owner, /\{isFotel \? \(\(\) => \{ const watchModel/);
  assert.match(owner, /1 · Háttér mód és szigorúság/);
  assert.match(owner, /Beállítások/);
});
