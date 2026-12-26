import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Ákos döntése (2026-12-26): ajándék csak LIVE adásban küldhető.
// Sima videón (saját vagy másé) nincs ajándékküldési lehetőség.

const read = (name) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');

const videoSurfaces = [
  'home.tsx',
  'videos.tsx',
  'video-player.tsx',
  'comments.tsx',
  'explore.tsx',
  'creator-profile.tsx',
];

test('sima videós felületeken nincs ajándék útvonal vagy ajándék ikon', () => {
  for (const name of videoSurfaces) {
    const source = read(name);
    assert.doesNotMatch(source, /['"]\/gifts['"]/, `${name}: videós ajándék útvonal maradt`);
    assert.doesNotMatch(source, /name=["']gift/, `${name}: ajándék ikon maradt videós felületen`);
  }
});

test('ajándék oldal videós postId hivatkozásra LIVE-only üzenetet ad', () => {
  const gifts = read('gifts.tsx');
  assert.match(gifts, /useLocalSearchParams<\{ postId\?: string \}>/);
  assert.match(gifts, /Ajándék csak LIVE adásban küldhető/);
});

test('LIVE néző ajándékküldése változatlanul élő adáshoz kötött', () => {
  const liveViewer = read('live-viewer.tsx');
  assert.match(liveViewer, /rpc\('send_gift', \{ p_receiver_id: session\.host_id, p_gift_id: selectedGift\.id, p_quantity: giftQuantity, p_live_session_id: session\.id \}\)/);
  assert.doesNotMatch(liveViewer, /p_post_id/);
});
