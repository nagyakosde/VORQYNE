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
const shop = read('shop.tsx');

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
  // a videólapozás valódi lapozós listával működik, túlhúzás nélkül
  assert.match(home, /pagingEnabled/);
  assert.match(home, /snapToInterval=\{viewportHeight\}/);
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

test('boltban is él a lehúzós frissítés (Ákos ott próbálta, hiányzott)', () => {
  assert.match(shop, /usePullRefresh\(reloadShop\)/);
  assert.match(shop, /<PullRefreshScrollView ref=\{scrollRef\} refreshing=\{refreshing\} onRefresh=\{onRefresh\} style=\{\{flex: 1\}\}/);
  assert.doesNotMatch(shop, /refreshControl/);
});

test('lehúzás bárhonnan indítható a tartalom tetején, PanResponder capture-rel', () => {
  // Ákos: ne csak a képernyő tetejétől, hanem bármely részéről lehessen
  // lehúzni, amikor már nincs lehetőség tovább pörgetni (offsetY <= 0).
  assert.match(pull, /PanResponder\.create/);
  assert.match(pull, /onMoveShouldSetPanResponderCapture/);
  assert.match(pull, /offsetY\.current <= 0\.5 && gesture\.dy > 8/);
  assert.match(pull, /gesture\.dy > Math\.abs\(gesture\.dx\) \* 1\.5/);
  assert.match(pull, /onPanResponderMove/);
  assert.match(pull, /updatePull\(gesture\.dy\)/);
  assert.match(pull, /onPanResponderRelease: finishPull/);
  assert.match(pull, /\.\.\.panResponder\.panHandlers/);
  // látható jelző húzás közben
  assert.match(pull, /'Engedd el'/);
});

test('nagy kör alakú neon jelző lebeg felül középen, kis húzásra is azonnal látszik', () => {
  // Ákos nem tudta, aktív-e a lehúzás; a böngészőben látszik az aktiváció.
  // Ezért: már 6 px-es húzásra megjelenik, nem 16 px-től.
  assert.match(pull, /const PULL_SHOW_PX = 6;/);
  assert.match(pull, /const PULL_TRIGGER_PX = 64;/);
  // Nagy kör (64×64, teljesen kerek), neon fényudvarral, keret nélkül.
  assert.match(pull, /width: 64, height: 64, borderRadius: 32/);
  assert.match(pull, /rgba\(255,46,170,0\.28\)/);
  assert.doesNotMatch(pull, /borderWidth/);
  // Húzáskor nyíl fordul át a küszöb felé, frissítéskor forgó ív (spinner).
  assert.match(pull, /arrowRotate/);
  assert.match(pull, /pullProgress \* 180/);
  assert.match(pull, /<ActivityIndicator size="large" color="#FF2EAA" \/>/);
  // Egyértelmű szöveg mindhárom állapotban.
  assert.match(pull, /'Húzd tovább'/);
  assert.match(pull, /'Engedd el'/);
  assert.match(pull, /'Frissítés…'/);
  // A tartalom fölött lebeg, érintést nem vesz el, és csak húzás/
  // frissítés közben látszik (semmit nem takar ki végleg).
  assert.match(pull, /pointerEvents="none"/);
  assert.match(pull, /zIndex: 999, elevation: 24/);
  assert.match(pull, /\{\(refreshing \|\| pullStage > 0\) && \(/);
  // A jelző a húzás mértékét követi (leereszkedés + növekedés).
  assert.match(pull, /indicatorTranslateY/);
  assert.match(pull, /showPullPx\(pull\.current\)/);
});
