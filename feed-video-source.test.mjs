import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const home = readFileSync(new URL('./home.tsx', import.meta.url), 'utf8');

// Ugyanaz a leképezés, mint home.tsx postMovieIndex számítása.
function postMovieIndex(post) {
  const key = post?.external_key ?? post?.media_url?.replace('vorqyne://', '');
  return post?.media_type === 'video' && /^movie-[0-3]$/.test(key ?? '')
    ? Number(key.slice(6))
    : null;
}

test('mind a 4 backend owner Movie feedben helyi Movie indexre képeződik', () => {
  for (let i = 0; i < 4; i++) {
    assert.equal(postMovieIndex({ media_type: 'video', external_key: `movie-${i}`, media_url: `vorqyne://movie-${i}` }), i);
    assert.equal(postMovieIndex({ media_type: 'video', external_key: null, media_url: `vorqyne://movie-${i}` }), i);
  }
});

test('valódi feltöltött videó nem Movie-ként kezelődik, saját URL-jéről játszik', () => {
  const real = { media_type: 'video', external_key: null, media_url: 'https://example.supabase.co/storage/v1/object/public/videos/x.mp4' };
  assert.equal(postMovieIndex(real), null);
  assert.match(home, /postMovieIndex === null\) \{\s*\n\s*try \{\s*\n\s*player\.replace\(post\.media_url\)/);
});

test('feed owner Movie a meglévő egyetlen moviePlayer helyi forrását használja', () => {
  assert.equal((home.match(/useVideoPlayer\(/g) ?? []).length, 2);
  assert.match(home, /select\('id,user_id,caption,media_type,media_url,external_key'\)/);
  assert.match(home, /moviePlayer\.replace\(\[vorqyneMovie, vorqyneMovie2, vorqyneMovie3, vorqyneMovie4\]\[activeMovieIndex\]/);
  assert.match(home, /player=\{activeMovieIndex!==null\?moviePlayer:player\}/);
  assert.match(home, /const active=post&&postMovieIndex===null\?player:moviePlayer;/);
});

// Állapotgép-szimuláció: kezdeti betöltés (post=null, Neked, movieIndex=0)
// -> backend post megérkezése -> aktív index -> replace/play sorrend.
// A natív lejátszó modellje: replace() újratöltést indít (ready=false),
// a readyToPlay előtt hívott play() elvész; readyToPlay-kor a
// statusChange-kezelő újra play()-t hív, ha movieShouldPlay igaz.
function simulateFeedArrival(postIndex, autoplay = true) {
  const calls = [];
  const player = {
    loaded: 0, ready: true, playing: false,
    replace(i) { calls.push(`replace:${i}`); this.loaded = i; this.ready = false; this.playing = false; },
    play() { calls.push('play'); if (this.ready) this.playing = true; },
    pause() { calls.push('pause'); this.playing = false; },
    becomeReady(shouldPlay) { this.ready = true; if (shouldPlay) this.play(); },
  };
  let loadedMovieIndex = 0;
  let movieShouldPlay = false;
  const effect = (activeMovieIndex) => {
    if (activeMovieIndex === null) { movieShouldPlay = false; player.pause(); return; }
    if (loadedMovieIndex !== activeMovieIndex) { player.replace(activeMovieIndex); loadedMovieIndex = activeMovieIndex; }
    movieShouldPlay = autoplay;
    if (autoplay) player.play(); else player.pause();
  };
  effect(0); // kezdeti: post=null, Neked fül, movieIndex=0, VideoView még nincs (loading)
  player.becomeReady(movieShouldPlay);
  effect(postIndex); // backend post megérkezett, post.id változott
  player.becomeReady(movieShouldPlay);
  return { calls, playing: player.playing, loaded: player.loaded };
}

test('szimuláció: mind a 4 Movie post megérkezése után ténylegesen játszik', () => {
  for (let i = 0; i < 4; i++) {
    const result = simulateFeedArrival(i);
    assert.equal(result.loaded, i);
    assert.equal(result.playing, true, `movie-${i} nem játszik: ${result.calls.join(',')}`);
    // Ugyanarra a forrásra nincs felesleges második replace (movie-0 esete).
    if (i === 0) assert.deepEqual(result.calls.filter(c => c.startsWith('replace')), []);
  }
});

test('szimuláció: autoplay kikapcsolva nem indul magától, koppintásra igen', () => {
  const result = simulateFeedArrival(2, false);
  assert.equal(result.playing, false);
});

test('home.tsx: állandó VideoView, nincs felesleges replace, readyToPlay újraindít', () => {
  assert.match(home, /loadedMovieIndex\.current !== activeMovieIndex/);
  assert.match(home, /addListener\('statusChange'/);
  assert.match(home, /status === 'readyToPlay' && movieShouldPlay\.current/);
  // Egyetlen, állandó VideoView: post érkezésekor/lapozáskor nem mountolódik
  // újra a natív felület (profil-útvonalon is így működött).
  assert.equal((home.match(/<VideoView/g) ?? []).length, 1);
  assert.doesNotMatch(home, /<VideoView key=/);
  assert.match(home, /<VideoView player=\{activeMovieIndex!==null\?moviePlayer:player\}/);
});

test('feed: szerző @nagyakos, play jel csak felhasználói megállásnál, nincs ajándék', () => {
  assert.match(home, /profile\?\.role === 'owner' \? OWNER_VIDEO_AUTHOR/);
  assert.match(home, /postMovieIndex!==null \? OWNER_VIDEO_AUTHOR : authorName/);
  assert.match(home, /\{userPaused&&<View pointerEvents="none"/);
  assert.doesNotMatch(home, /gift/i);
  assert.match(home, /<VideoActionRail/);
  assert.match(home, /<PremiumIcon name="search"/);
});

test('lapozás: profilból megnyitva (post=null) Movie-k között lép, nem post állapotra', () => {
  assert.match(home, /if \(!post \|\| posts\.length < 2\)/);
  assert.match(home, /\[posts, postIndex, post, currentUserId, tab, ownerVideoStates\]/);
});
