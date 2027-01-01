import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hasFrameCache, setFrameForUser, getCachedFrame } from './lib/frameSync.js';

const read = (f) => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const avatar = read('components/AvatarWithFrame.tsx');
const home = read('home.tsx');

// Ákos hibajelzése (2027-01-01): Profil → Főoldal váltáskor a feed jobb
// oldali avatarja pár pillanatra a régi profilképet és a hozzá beállított
// régi keretet dobta fel, majd átváltott az aktuálisra.

test('frameSync: hasFrameCache csak feloldott felhasználónál igaz', () => {
  assert.equal(hasFrameCache('flicker-user-cold'), false);
  assert.equal(hasFrameCache(null), false);
  assert.equal(hasFrameCache(undefined), false);
  setFrameForUser('flicker-user-warm', '');
  // Üres érték is feloldott állapot (nincs beállított keret), nem ismeretlen.
  assert.equal(hasFrameCache('flicker-user-warm'), true);
  assert.equal(getCachedFrame('flicker-user-warm'), '');
  setFrameForUser('flicker-user-warm', 'basic2');
  assert.equal(hasFrameCache('flicker-user-warm'), true);
});

test('AvatarWithFrame: betöltésig sem kép, sem keret nem jelenik meg', () => {
  // A kép és mindkét keretág a ready kapu mögött van.
  assert.match(avatar, /const \[ready,setReady\]=useState<boolean>/);
  assert.match(avatar, /!ready\?<View style=\{\{width:size,height:size,borderRadius:size\/2,backgroundColor:'#0D1326'/);
  assert.match(avatar, /\{ready&&!!source&&<ExpoImage/);
  assert.match(avatar, /\{ready&&showOwnerFrame&&<OwnerNeonAuraFrame size=\{size\}\/>\}/);
});

test('AvatarWithFrame: azonosító nélkül nincs helyi tárolós keret-találgatás', () => {
  // A régi ág userId nélkül az AsyncStorage saját keretét olvasta be —
  // ez villantotta fel a Főoldalon a régi keretet, amíg a szerző
  // adatai meg nem érkeztek.
  assert.doesNotMatch(avatar, /if\(!userId\)\{AsyncStorage\.getItem/);
  assert.match(avatar, /if\(!userId\)\{setReady\(false\);return;\}/);
});

test('AvatarWithFrame: a keret egyetlen forrásból, a profiles sorból oldódik fel', () => {
  assert.match(avatar, /supabase\.from\('profiles'\)\.select\('frame_id,role,username'\)\.eq\('id',userId\)/);
  assert.match(avatar, /resolveFrameId\(\(data as any\)\?\.frame_id,local\)/);
  // Meleg cache esetén azonnali, villogásmentes megjelenés.
  assert.match(avatar, /ownerCache\.has\(userId\)&&hasFrameCache\(userId\)/);
});

test('Főoldal: az avatar URI mindig a közös displayAvatarUri szabállyal érkezik', () => {
  // A nyers profiles.avatar_url sosem megy át a sávba: ownernél a régi
  // feltöltött fotó URL-je sem villanhat fel, a logó az egyetlen forrás.
  assert.match(home, /avatarUri=\{post\?authorAvatar:displayAvatarUri\(ownerProfile\)\}/);
  assert.doesNotMatch(home, /ownerProfile\?\.avatar_url/);
  assert.equal((home.match(/setAuthorAvatar\(displayAvatarUri\(profile as any\)\)/g) || []).length, 2);
});

test('Főoldal: lapozáskor és újratöltéskor a régi avatar nem marad a sávban', () => {
  assert.equal((home.match(/setAuthorAvatar\(null\)/g) || []).length, 2);
});
