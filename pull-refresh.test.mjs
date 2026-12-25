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
const settings = read('settings.tsx');

test('lehúzás OTA-t is ellenőriz, letölt és alkalmaz, hibaüzenet nélkül', () => {
  assert.match(pull, /checkForUpdateAsync/);
  assert.match(pull, /fetchUpdateAsync/);
  assert.match(pull, /reloadAsync/);
  assert.doesNotMatch(pull, /Alert/);
});

test('prémium neon frissítésjelző keret nélkül, natív RefreshControl nélkül', () => {
  assert.match(pull, /#FF2EAA/);
  assert.match(pull, /backgroundColor: '#160B28'/);
  assert.doesNotMatch(pull, /borderWidth/);
  // Regresszió: natív RefreshControl (SwipeRefreshLayout) S23-on teljes
  // sötétségbe borította a Felfedezés/Profil tartalmát (0.4.8/0.4.9).
  assert.doesNotMatch(pull, /import \{[^}]*RefreshControl/); assert.doesNotMatch(pull, /<RefreshControl/);
  assert.match(pull, /PullRefreshScrollView/);
});

test('minden fő képernyőn van pull-to-refresh a saját adatbetöltésével', () => {
  assert.match(explore, /usePullRefresh\(reloadExplore\)/);
  assert.match(profile, /usePullRefresh\(loadProfile\)/);
  assert.match(messages, /usePullRefresh\(load\)/);
  assert.match(notifications, /usePullRefresh\(load\)/);
  for (const screen of [explore, profile, messages, notifications, settings]) {
    assert.match(screen, /<PullRefreshScrollView refreshing=\{refreshing\} onRefresh=\{onRefresh\}/);
  }
});

test('videós tartalmaknál nincs túlhúzásos frissítés', () => {
  assert.doesNotMatch(home, /PullRefresh|refreshControl|checkAndApplyAppUpdate/);
  assert.doesNotMatch(videos, /PullRefresh|refreshControl|checkAndApplyAppUpdate/);
  // a videólapozás változatlanul működik
  assert.match(home, /gesture\.dy < 0/);
});

test('beállításokban is él a túlhúzásos frissítés', () => {
  assert.match(settings, /usePullRefresh\(reloadSettings\)/);
});

test('túlhúzásos ScrollView flex:1, tartalom nem esik össze Androidon', () => {
  for (const screen of [explore, profile, messages, notifications, settings]) {
    assert.match(screen, /<PullRefreshScrollView refreshing=\{refreshing\} onRefresh=\{onRefresh\} style=\{\{ ?flex: ?1 ?\}\}/);
    assert.doesNotMatch(screen, /refreshControl/);
  }
});
