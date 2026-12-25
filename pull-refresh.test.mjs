import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (name) => readFileSync(new URL('./' + name, import.meta.url), 'utf8');
const pull = read('components/PullRefresh.tsx');
const home = read('home.tsx');
const explore = read('explore.tsx');
const videos = read('videos.tsx');
const profile = read('profile.tsx');
const messages = read('private-messages.tsx');
const notifications = read('notifications.tsx');

test('lehúzás OTA-t is ellenőriz, letölt és alkalmaz, hibaüzenet nélkül', () => {
  assert.match(pull, /checkForUpdateAsync/);
  assert.match(pull, /fetchUpdateAsync/);
  assert.match(pull, /reloadAsync/);
  assert.doesNotMatch(pull, /Alert/);
});

test('prémium neon frissítésjelző keret nélkül', () => {
  assert.match(pull, /colors=\{\['#FF2EAA', '#A855F7', '#38BDF8'\]\}/);
  assert.match(pull, /progressBackgroundColor="#160B28"/);
  assert.doesNotMatch(pull, /borderWidth/);
});

test('minden fő képernyőn van pull-to-refresh a saját adatbetöltésével', () => {
  assert.match(explore, /usePullRefresh\(reloadExplore\)/);
  assert.match(videos, /usePullRefresh\(loadVideos\)/);
  assert.match(profile, /usePullRefresh\(loadProfile\)/);
  assert.match(messages, /usePullRefresh\(load\)/);
  assert.match(notifications, /usePullRefresh\(load\)/);
  for (const screen of [explore, videos, profile, messages, notifications]) {
    assert.match(screen, /refreshControl=\{refreshControl\}/);
  }
});

test('videófeed: csak a lista tetején, lefele túlhúzva frissít, lapozás megmarad', () => {
  assert.match(home, /const atTop = posts\.length < 2 \? movieIndex === 0 : postIndex === 0/);
  assert.match(home, /if \(atTop && gesture\.dy > 90\)/);
  assert.match(home, /checkAndApplyAppUpdate\(\)/);
  assert.match(home, /PullRefreshIndicator/);
  // felfele lapozás továbbra is a következő videóra megy
  assert.match(home, /gesture\.dy < 0\s*\n?\s*\? \(postIndex \+ 1\) % posts\.length/);
});
