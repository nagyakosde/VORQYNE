import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL('./' + name, import.meta.url), 'utf8');
const profile = read('profile.tsx');
const creatorProfile = read('creator-profile.tsx');
const profileVideo = read('profile-video.tsx');
const appProfileVideo = read('app/profile-video.tsx');
const rail = read('components/VideoActionRail.tsx');
const primaryNav = read('components/PrimaryNav.tsx');
const gifts = read('gifts.tsx');
const liveViewer = read('live-viewer.tsx');
const home = read('home.tsx');
const videos = read('videos.tsx');
const explore = read('explore.tsx');

test('profilvideó saját lejátszófelület: profilból nem Főoldalra ugrik', () => {
  assert.match(appProfileVideo, /export \{ default \} from '\.\.\/profile-video';/);
  assert.match(profile, /pathname:'\/profile-video',params:\{movieIndex:String\(video\.index\)\}/);
  assert.match(profile, /pathname: '\/profile-video', params: \{ postId: post\.id \}/);
  assert.doesNotMatch(profile, /pathname:'\/home',params:\{movieIndex/);
  assert.match(creatorProfile, /pathname: '\/profile-video', params: \{ movieIndex: String\(item\.index\), userId: profile\.id \}/);
  // Vissza gomb profilba tér, alsó navigációban Profil aktív.
  assert.match(profileVideo, /router\.canGoBack\(\)\) router\.back\(\); else router\.replace\('\/profile'\)/);
  assert.match(primaryNav, /pathname === '\/profile-video'/);
  assert.match(profileVideo, /Profilvideók/);
});

test('profil-lejátszó: lapozás, pause/resume, play jel csak megállított videón', () => {
  assert.match(profileVideo, /PanResponder\.create/);
  assert.match(profileVideo, /setIndex\(i => \(i \+ \(direction > 0 \? 1 : items\.length - 1\)\) % items\.length\)/);
  assert.match(profileVideo, /\{userPaused && item && <View pointerEvents="none"/);
  assert.match(profileVideo, /moviePlayer\.replace\(movieSources\[item\.movieIndex\]/);
  assert.match(profileVideo, /player\.replace\(item\.mediaUrl\)/);
  assert.doesNotMatch(profileVideo, /statusChange|loadedMovieIndex|shouldPlay/);
  assert.match(profileVideo, /onStartShouldSetPanResponder: \(\) => false/);
  assert.match(profileVideo, /onMoveShouldSetPanResponderCapture/);
  assert.match(profileVideo, /onPanResponderTerminationRequest: \(\) => false/);
  assert.match(profileVideo, /if \(active\.playing\) \{ active\.pause\(\);/);
  assert.match(profileVideo, /<VideoView key="movie" player=\{moviePlayer\}/);
  assert.match(profileVideo, /item && item\.mediaType === 'video'/);
  // Like/Komment/Mentés/Megosztás/Módosítás backend post alapján.
  assert.match(profileVideo, /post_likes/);
  assert.match(profileVideo, /post_bookmarks/);
  assert.match(profileVideo, /pathname: '\/comments'/);
  assert.match(profileVideo, /pathname: '\/video-edit'/);
});

test('prémium ikonok videók mellett, ajándék nélkül', () => {
  for (const name of ['heart', 'chatbubble-ellipses', 'bookmark', 'arrow-redo']) {
    assert.ok(rail.includes(name), name);
  }
  assert.doesNotMatch(rail, /gift/i);
  assert.doesNotMatch(rail, /create-outline/);
  assert.match(home, /<VideoActionRail/);
  assert.match(profileVideo, /<VideoActionRail/);
  assert.match(primaryNav, /Ionicons name=\{\(selected \? item\.activeIcon : item\.icon\)/);
});

test('ajándék csak LIVE adásban: sima videón sehol nincs ajándék útvonal', () => {
  for (const [name, source] of [['home', home], ['videos', videos], ['explore', explore], ['profile', profile], ['profile-video', profileVideo]]) {
    assert.doesNotMatch(source, /pathname: '\/gifts'[^}]*postId/, name);
    assert.doesNotMatch(source, /name="gift"/, name);
  }
  // Régi videós hivatkozás magyar üzenetet ad.
  assert.match(gifts, /useLocalSearchParams<\{ postId\?: string \}>/);
  assert.match(gifts, /Ajándék csak LIVE adásban küldhető az élőzőnek, sima videóhoz nem\./);
  // LIVE ajándékozás változatlan.
  assert.match(liveViewer, /supabase\.rpc\('send_gift', \{ p_receiver_id: session\.host_id, p_gift_id: selectedGift\.id, p_quantity: giftQuantity, p_live_session_id: session\.id \}\)/);
});

// OTA CI újrapróba: bundle ellenőrzés.
// OTA CI újrapróba 2.

// OTA CI újrapróba 3: feed/profil lejátszás javítás.
// OTA CI újrapróba 4.
