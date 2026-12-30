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
  assert.match(home, /<VideoView key="movie" player=\{moviePlayer\}/);
  assert.match(home, /<VideoView key="real" player=\{player\}/);
  assert.match(home, /const active=post&&postMovieIndex===null\?player:moviePlayer;/);
});

// Állapotgép-szimuláció a bizonyított régi mintára: minden aktív-index
// változáskor replace(forrás) + play()/pause() autoplay szerint.
// Koppintás a tényleges playing állapot alapján dönt.
function simulateFeedArrival(postIndex, autoplay = true) {
  const calls = [];
  const player = {
    loaded: 0, playing: false,
    replace(i) { calls.push(`replace:${i}`); this.loaded = i; this.playing = false; },
    play() { calls.push('play'); this.playing = true; },
    pause() { calls.push('pause'); this.playing = false; },
  };
  const effect = (activeMovieIndex) => {
    if (activeMovieIndex === null) { player.pause(); return; }
    player.replace(activeMovieIndex);
    if (autoplay) player.play(); else player.pause();
  };
  effect(0);
  effect(postIndex);
  return { calls, playing: player.playing, loaded: player.loaded, tap: () => { if (player.playing) player.pause(); else player.play(); return player.playing; } };
}

test('szimuláció: mind a 4 Movie post megérkezése után játszik, lapozás vált', () => {
  for (let i = 0; i < 4; i++) {
    const result = simulateFeedArrival(i);
    assert.equal(result.loaded, i);
    assert.equal(result.playing, true, `movie-${i} nem játszik: ${result.calls.join(',')}`);
  }
});

test('szimuláció: autoplay kikapcsolva nem indul magától, koppintásra igen, újra megáll', () => {
  const result = simulateFeedArrival(2, false);
  assert.equal(result.playing, false);
  assert.equal(result.tap(), true);
  assert.equal(result.tap(), false);
});

test('home.tsx: bizonyított replace+play minta, nincs őrzött replace/statusChange', () => {
  assert.doesNotMatch(home, /loadedMovieIndex/);
  assert.doesNotMatch(home, /statusChange/);
  assert.match(home, /moviePlayer\.replace\(\[vorqyneMovie, vorqyneMovie2, vorqyneMovie3, vorqyneMovie4\]\[activeMovieIndex\] as any\); moviePlayer\.loop = true; moviePlayer\.muted = false; moviePlayer\.volume = 1; setUserPaused\(false\); if \(autoplay\) \{ moviePlayer\.play\(\);/);
  assert.match(home, /<VideoView key="movie" player=\{moviePlayer\}/);
  assert.match(home, /<VideoView key="real" player=\{player\}/);
  // Koppintás tényleges állapot alapján; lapozás capture fázisban.
  assert.match(home, /if\(active\.playing\)\{active\.pause\(\);setPaused\(true\);setUserPaused\(true\);\}else\{active\.play\(\);/);
  assert.match(home, /onStartShouldSetPanResponder: \(\) => false/);
  assert.match(home, /onMoveShouldSetPanResponderCapture/);
  assert.match(home, /onPanResponderTerminationRequest: \(\) => false/);
});

test('feed: szerző profilnévből, play jel csak felhasználói megállásnál, nincs ajándék', () => {
  assert.match(home, /setAuthorName\(formatProfileHandle\(profile\)\)/);
  assert.match(home, /postMovieIndex!==null \? \(ownerVideoStates\[movieIndex\]\?\.author/);
  assert.match(home, /\{userPaused&&<View pointerEvents="none"/);
  assert.doesNotMatch(home, /gift/i);
  assert.match(home, /<VideoActionRail/);
  assert.match(home, /name="search" size=\{24\} color="#F59E0B"/);
});

test('lapozás: profilból megnyitva (post=null) Movie-k között lép, nem post állapotra', () => {
  assert.match(home, /if \(!post \|\| posts\.length < 2\)/);
  assert.match(home, /\[posts, postIndex, post, currentUserId, tab, ownerVideoStates\]/);
});
