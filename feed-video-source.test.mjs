import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('./' + path, import.meta.url), 'utf8');
const lib = read('lib/ownerVideos.ts');
const home = read('home.tsx');
const videos = read('videos.tsx');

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

test('feed nem ad vorqyne:// sémát a natív lejátszónak', () => {
  assert.match(home, /select\('id,user_id,caption,media_type,media_url,external_key,thumbnail_url'\)/);
  assert.match(home, /const ownerMovieIndex = ownerMovieIndexFromSource\(post\.external_key, post\.media_url\)/);
  assert.match(home, /const source = ownerMovieIndex !== null \? movieAssets\[ownerMovieIndex\] : post\.media_url/);
  assert.match(home, /player\.replace\(source as any\)/);
  assert.doesNotMatch(home, /player\.replace\(post\.media_url\)/);
  for (const asset of ['vorqyneMovie', 'vorqyneMovie2', 'vorqyneMovie3', 'vorqyneMovie4']) {
    assert.ok(home.includes(asset), asset);
  }
});

test('automatikus indulás, hang, borító és koppintásos szünet megvan', () => {
  assert.match(home, /player\.muted = false/);
  assert.match(home, /player\.volume = 1/);
  assert.match(home, /if \(autoplay\) \{ player\.play\(\); setPaused\(false\); \} else \{ player\.pause\(\); setPaused\(true\); \}/);
  assert.match(home, /vorqynePosters\[activeOwnerMovieIndex\]/);
  assert.match(home, /activePoster/);
  assert.match(home, /const active=post\?player:moviePlayer/);
});

test('owner szerző mindenhol @nagyakos, valódi feltöltő neve megmarad', () => {
  assert.match(lib, /profile\?\.role === 'owner'\) return OWNER_VIDEO_AUTHOR/);
  assert.match(home, /isOwnerMoviePost\(selected\) \? OWNER_VIDEO_AUTHOR : authorDisplayName\(profile\)/);
  assert.match(home, /isOwnerMoviePost\(nextPost\) \? OWNER_VIDEO_AUTHOR : authorDisplayName\(profile\)/);
  assert.match(videos, /author: authorDisplayName\(profile\)/);
  assert.match(videos, /select\('id,username,display_name,avatar_url,role'\)/);
});

test('prémium ikonok megmaradtak, ajándék nincs sima videón', () => {
  for (const icon of ['heart', 'comment', 'bookmark', 'share', 'edit', 'search']) {
    assert.match(home, new RegExp(`PremiumIcon name="${icon}"`), icon);
  }
  assert.doesNotMatch(home, /['"]\/gifts['"]/);
  assert.doesNotMatch(home, /name=["']gift/);
});

// CI újrapróba: Android bundle export.
