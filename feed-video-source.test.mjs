import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('./' + path, import.meta.url), 'utf8');
const lib = read('lib/ownerVideos.ts');
const home = read('home.tsx');
const videos = read('videos.tsx');
const videoPlayer = read('video-player.tsx');
const profile = read('profile.tsx');
const explore = read('explore.tsx');
const creatorProfile = read('creator-profile.tsx');
const posters = read('components/VorqynePosters.ts');

// A lib leképező logikájának tükre: external_key és vorqyne:// séma is
// ugyanarra a helyi Movie indexre mutat, valódi URL nem képeződik át.
function ownerMovieIndexFromSource(externalKey, mediaUrl) {
  for (const candidate of [externalKey, mediaUrl]) {
    const match = String(candidate || '').trim().match(/^(?:vorqyne:\/\/)?movie-([0-3])$/);
    if (match) return Number(match[1]);
  }
  return null;
}

test('mind a négy owner Movie forrása helyi assetre képeződik', () => {
  for (let index = 0; index < 4; index += 1) {
    assert.equal(ownerMovieIndexFromSource('movie-' + index, 'vorqyne://movie-' + index), index);
    assert.equal(ownerMovieIndexFromSource(null, 'vorqyne://movie-' + index), index);
    assert.equal(ownerMovieIndexFromSource('movie-' + index, null), index);
  }
  assert.equal(ownerMovieIndexFromSource(null, 'https://example.com/video.mp4'), null);
  assert.equal(ownerMovieIndexFromSource('movie-4', 'vorqyne://movie-4'), null);
  assert.match(lib, /ownerMovieIndexFromSource/);
  assert.match(lib, /vorqyne:\\\/\\\//);
});

test('owner Movie egyetlen bizonyított lejátszón fut, valódi URL külön lejátszón', () => {
  assert.match(home, /select\('id,user_id,caption,media_type,media_url,external_key,thumbnail_url'\)/);
  // Régi bizonyított minta: egyetlen Movie-lejátszó forrással létrehozva,
  // lapozáskor replace() + play(). Négy egyidejű data URI lejátszó tilos.
  assert.equal((home.match(/useVideoPlayer\(/g) || []).length, 2);
  assert.match(home, /const moviePlayer = useVideoPlayer\(vorqyneMovie as any/);
  assert.doesNotMatch(home, /moviePlayers/);
  assert.doesNotMatch(home, /moviePlayer\d/);
  assert.match(home, /moviePlayer\.replace\(movieAssets\[activeIndex\] as any\)/);
  assert.match(home, /if \(autoplay\) \{ if \(!userPausedRef\.current\) moviePlayer\.play\(\); \} else \{ moviePlayer\.pause\(\); \}/);
  assert.match(home, /ownerMovieIndex === null\) \{\s+try \{\s+player\.replace\(post\.media_url\)/);
  assert.match(home, /VideoView player=\{ownerIdx !== null \? moviePlayer : player\}/);
  assert.doesNotMatch(home, /player\.replace\(source as any\)/);
  for (const asset of ['vorqyneMovie', 'vorqyneMovie2', 'vorqyneMovie3', 'vorqyneMovie4']) assert.ok(home.includes(asset), asset);
});

test('minden felület ugyanarra a Movie lejátszóútra jut', () => {
  assert.match(videos, /pathname: '\/home', params: \{ movieIndex:/);
  assert.match(profile, /pathname:'\/home',params:\{movieIndex:/);
  assert.match(explore, /pathname: '\/home', params: \{ movieIndex:/);
  assert.match(creatorProfile, /movieIndex/);
  assert.match(videoPlayer, /ownerMovieIndexFromSource\(null, url\)/);
  assert.match(videoPlayer, /useVideoPlayer\(source as any/);
});

test('automatikus indulás, hang, borító és koppintásos szünet megvan', () => {
  assert.match(home, /player\.muted = false/);
  assert.match(home, /player\.volume = 1/);
  assert.match(home, /useState\(true\);\n  const \[posterVisible/);
  assert.match(home, /if \(autoplay\) \{ if \(!userPausedRef\.current\) player\.play\(\); \} else \{ player\.pause\(\); \}/);
  assert.match(home, /vorqynePosters\[ownerIdx\]/);
  assert.match(home, /posterVisible && !!poster/);
  assert.match(home, /playingChange/);
  assert.match(home, /activePlayer\.playing/);
  assert.match(home, /userPaused && !isPlaying && hasActiveVideo/);
});

test('feed valódi lapozós lista, koppintás nem blokkolja a görgetést', () => {
  assert.match(home, /<FlatList/);
  assert.match(home, /pagingEnabled/);
  assert.match(home, /snapToInterval=\{viewportHeight\}/);
  assert.match(home, /disableIntervalMomentum/);
  assert.match(home, /getItemLayout=/);
  assert.match(home, /itemVisiblePercentThreshold: 65/);
  assert.match(home, /onMomentumScrollEnd=/);
  assert.match(home, /<Pressable onPress=\{onMediaPress\}/);
  assert.doesNotMatch(home, /PanResponder/);
  assert.doesNotMatch(home, /onTouchEnd/);
  assert.doesNotMatch(home, /swipeResponder/);
  assert.equal((home.match(/PremiumIcon name="heart"/g) || []).length, 1);
  assert.match(home, /contentFit="cover"/);
  assert.doesNotMatch(home, /contentFit="contain"/);
});

test('borítók nagy felbontásúak, nem pixeles nyújtott képek', () => {
  const images = [...posters.matchAll(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/g)].map(match => Buffer.from(match[1], 'base64'));
  assert.equal(images.length, 4);
  const dimensions = images.map(buffer => {
    let offset = 2;
    while (offset < buffer.length) {
      assert.equal(buffer[offset], 0xff);
      const marker = buffer[offset + 1];
      const length = buffer.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return [buffer.readUInt16BE(offset + 7), buffer.readUInt16BE(offset + 5)];
      }
      offset += 2 + length;
    }
    throw new Error('JPEG méret nem található');
  });
  assert.deepEqual(dimensions, [[1080, 1920], [1080, 1920], [1080, 1920], [1920, 1080]]);
});

test('owner szerző mindenhol @nagyakos, valódi feltöltő neve megmarad', () => {
  assert.match(lib, /profile\?\.role === 'owner'\) return OWNER_VIDEO_AUTHOR/);
  assert.match(home, /isOwnerMoviePost\(item\) \? OWNER_VIDEO_AUTHOR : authorDisplayName\(profile\)/);
  assert.match(home, /isOwnerMoviePost\(nextPost\) \? OWNER_VIDEO_AUTHOR : authorDisplayName\(profile\)/);
  assert.match(videos, /author: authorDisplayName\(profile\)/);
  assert.match(videos, /select\('id,username,display_name,avatar_url,role'\)/);
  assert.match(profile, /profile\?\.role === 'owner' \? 'nagyakos'/);
});

test('prémium ikonok megmaradtak, ajándék nincs sima videón', () => {
  for (const icon of ['heart', 'comment', 'bookmark', 'share', 'edit', 'search']) {
    assert.match(home, new RegExp(`PremiumIcon name="${icon}"`), icon);
  }
  assert.doesNotMatch(home, /['"]\/gifts['"]/);
  assert.doesNotMatch(home, /name=["']gift/);
});

test('play jel csak felhasználói megálláskor, nincs előre beállított indítógomb', () => {
  // setUserPaused(true) kizárólag a koppintásos megállás ágában szerepelhet
  assert.equal((home.match(/setUserPaused\(true\)/g) || []).length, 1);
  assert.match(home, /activePlayer\.playing\) \{ userPausedRef\.current=true; activePlayer\.pause\(\); setUserPaused\(true\);/);
  assert.doesNotMatch(home, /setUserPaused\(!autoplayRef\.current\)/);
  assert.match(home, /userPaused && !isPlaying && hasActiveVideo && <View[^>]*><Ionicons name="play"/);
  // betöltéskor töltésjelző van play gomb helyett
  assert.match(home, /!userPaused && !isPlaying && hasActiveVideo && autoplay !== false && posterVisible/);
  assert.match(home, /ActivityIndicator size="large" color="#F02BAF"/);
  // forrás készre válásakor újraindítás, ha nem felhasználó állította meg
  assert.match(home, /statusChange/);
  assert.match(home, /readyToPlay' && autoplayRef\.current && !userPausedRef\.current/);
  // lejátszás indulásakor borító eltűnik
  assert.match(home, /if \(playing\) setPosterVisible\(false\);/);
});
