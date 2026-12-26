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
  assert.match(home, /player=\{postMovieIndex!==null\?moviePlayer:player\}/);
  assert.match(home, /const active=post&&postMovieIndex===null\?player:moviePlayer;/);
});
