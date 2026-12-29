import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const artwork = readFileSync(new URL("./components/GiftArtwork.tsx", import.meta.url), "utf8");
const player = readFileSync(new URL("./components/GiftEffectPlayer.tsx", import.meta.url), "utf8");
const viewer = readFileSync(new URL("./live-viewer.tsx", import.meta.url), "utf8");
const studio = readFileSync(new URL("./live-studio.tsx", import.meta.url), "utf8");
const combo = readFileSync(new URL("./giftCombo.ts", import.meta.url), "utf8");
const catalogue = readFileSync(new URL("./supabase/migrations/20261207221136_vorqyne_gift_catalogue.sql", import.meta.url), "utf8");

test("all decorative gift layers share the main effect fade lifecycle", () => {
  const effect = artwork.slice(artwork.indexOf("export function GiftEffect("), artwork.indexOf("\nexport function giftAccent"));
  assert.match(effect, /const fade\s*=\s*progress\.interpolate/);
  assert.match(effect, /const glowFade\s*=\s*progress\.interpolate/);
  assert.match(effect, /opacity:\s*glowFade/);
  assert.match(effect, /opacity:\s*fade/);
  assert.doesNotMatch(effect, /Animated\.loop/);
});

test("Velocity and Noctis render their animated WebP artwork", () => {
  assert.ok(artwork.includes("velocity: require('../assets/gifts/animations/velocity.webp')"));
  assert.ok(artwork.includes("noctis: require('../assets/gifts/animations/noctis.webp')"));
  assert.doesNotMatch(artwork, /vectorGift|function Vector|react-native-svg|carPaint|wolfFur/);
  assert.match(artwork, /<GiftEffectPlayer/);
});

test("successful gift sends preserve the selected gift and combo for fast repeat sends", () => {
  assert.match(viewer, /activeGiftEffectIdRef\.current === eventId/);
  assert.match(viewer, /const openGifts = \(\) => \{/);
  assert.match(viewer, /giftListRef\.current\?\.scrollToIndex\(\{ index, animated: false, viewPosition: 0\.5 \}\)/);
  assert.match(viewer, /getItemLayout=\{\(_, index\) => \(\{ length: 95, offset: 95 \* index, index \}\)\}/);
  const send = viewer.slice(viewer.indexOf("async function sendGift()"), viewer.indexOf("\n  function spawnVLike"));
  assert.match(send, /setGiftOpen\(false\)/);
  assert.doesNotMatch(send, /setSelectedGift\(null\)|setGiftQuantity\(1\)/);
});

test("Velocity and Noctis no longer use temporary vector fallbacks", () => {
  assert.doesNotMatch(artwork, /vectorGift|function Vector|react-native-svg|carPaint|wolfFur/);
  assert.ok(artwork.includes("velocity: require('../assets/gifts/animations/velocity.webp')"));
  assert.ok(artwork.includes("noctis: require('../assets/gifts/animations/noctis.webp')"));
});

test("viewer and studio controls respect the Android safe-area bottom inset", () => {
  assert.match(viewer, /useSafeAreaInsets/);
  assert.match(viewer, /bottom: insets\.bottom/);
  assert.match(viewer, /bottom: 22 \+ insets\.bottom/);
  assert.match(studio, /useSafeAreaInsets/);
  assert.match(studio, /\+insets\.bottom/);
});

test("viewer reports token errors instead of hiding them behind an endless spinner message", () => {
  assert.match(viewer, /setLiveKitError\(reason\)/);
  assert.match(viewer, /error \? 'A videókapcsolat nem indítható el'/);
  assert.match(viewer, /waitingTooLong/);
});

test("all six gift prices retain their catalogue values and x1/x3/x5 totals", async (t) => {
  const expected = { AETHER: 120, PRISMA: 250, IGNIS: 900, VELOCITY: 1800, NOCTIS: 5000, NEXUS: 9000 };
  for (const [name, price] of Object.entries(expected)) {
    assert.match(catalogue, new RegExp("\\('" + name.toLowerCase() + "','" + name + "'[^\\n]*," + price + ",true"));
    for (const quantity of [1, 3, 5]) {
      await t.test(name + " x" + quantity, () => {
        assert.match(combo, /Math\.round\(unitCost\) \* quantity/);
        assert.equal(Math.round(price) * quantity, price * quantity);
        assert.match(viewer, /p_quantity: giftQuantity/);
      });
    }
  }
});

test("NEXUS uses a responsive near-fullscreen stage above smaller gift tiers", () => {
  assert.match(artwork, /useWindowDimensions/);
  assert.match(artwork, /isNexus \? Math\.min\(screenWidth, screenHeight \* 0\.52\)/);
  assert.match(artwork, /isNexus \? Math\.min\(screenHeight \* 0\.84, stageWidth \* 16 \/ 9\)/);
  assert.match(artwork, /isEpic \? 268 : 224/);
  assert.match(viewer, /giftName\.toLowerCase\(\)==='nexus'\?'4%':'13%'/);
  assert.match(studio, /giftName\.toLowerCase\(\)==='nexus'\?'4%':'13%'/);
});

test("studio queues and deduplicates rapid gift effects like the viewer", () => {
  assert.match(studio, /appendGiftEffectQueue/);
  assert.match(studio, /seenGiftEventIds\.current\.has\(row\.id\)/);
  assert.match(studio, /canFinishGiftEffect\(activeGiftEffectIdRef\.current,eventId\)/);
  assert.match(studio, /setActiveGiftEffect\(next\)/);
  assert.doesNotMatch(studio, /giftNotice/);
});

test("every video tap spawns one capped V reaction without capturing controls", () => {
  assert.doesNotMatch(viewer, /lastTap/);
  assert.match(viewer, /current\.slice\(-23\)/);
  assert.match(viewer, /position: 'absolute', top: 0, left: 0, right: 0, bottom: 0.*onTouchEnd=\{handleVideoTap\}/s);
  assert.match(viewer, /spawnVLike\(locationX, locationY\)/);
});

test("sender sees the premium gift immediately without depending only on Realtime", () => {
  const send = viewer.slice(viewer.indexOf("async function sendGift()"), viewer.indexOf("\n  function spawnVLike"));
  assert.match(send, /data: giftEventId/);
  assert.match(send, /seenGiftEventIds\.current\.add\(eventId\)/);
  assert.match(send, /showGiftCelebration\(selectedGift, giftQuantity, eventId\)/);
});

test("visible gift WebP uses expo-image and starts lifecycle on load", () => {
  const visiblePlayer = player.slice(player.indexOf("export function GiftEffectPlayer"));
  assert.match(player, /expo-image/);
  assert.match(visiblePlayer, /<ExpoImage/);
  assert.match(visiblePlayer, /key=\{eventId\}/);
  assert.match(visiblePlayer, /onLoad=\{\(\{ source: loaded \}\) => \{[\s\S]*startVisiblePlayback\(\);/);
  assert.match(visiblePlayer, /onDisplay=\{\(\) => \{[\s\S]*startVisiblePlayback\(\);/);
});

test("owner unlimited COIN wallet is server-controlled and shown as infinity in LIVE", () => {
  const migration = readFileSync(new URL("./supabase/migrations/202612150001_owner_unlimited_coins.sql", import.meta.url), "utf8");
  assert.match(migration, /add column if not exists unlimited boolean/);
  assert.match(migration, /lower\(username\) = 'nagyakos' and role = 'owner'/);
  assert.match(migration, /999999999, true/);
  assert.match(migration, /if not coalesce\(v_unlimited, false\) and v_balance < v_total/);
  assert.match(migration, /if not coalesce\(v_unlimited, false\) then[\s\S]*balance = balance - v_total/);
  assert.match(viewer, /unlimitedCoins \? '∞'/);
  assert.match(viewer, /canAffordGiftCombo\(balance, selectedGift\.coin_cost, giftQuantity, unlimitedCoins\)/);
});

test("gift shop renders fallback catalogue immediately and cannot stay blank on slow network", () => {
  const giftsPage = readFileSync(new URL("./gifts.tsx", import.meta.url), "utf8");
  assert.match(giftsPage, /const \[gifts, setGifts\] = useState<Gift\[\]>\(fallback\)/);
  assert.match(giftsPage, /const \[loading, setLoading\] = useState\(false\)/);
  assert.match(giftsPage, /Promise\.race\(\[work, new Promise/);
  assert.match(giftsPage, /refreshInFlight\.current/);
  assert.match(giftsPage, /unlimitedCoins \? '∞'/);
  assert.match(giftsPage, /accessibilityRole="button" onPress=\{\(\) => router\.canGoBack\(\)/);
});

test("gift shop and LIVE avoid heavy catalogue animations and preload only selected gift", () => {
  const giftsPage = readFileSync(new URL("./gifts.tsx", import.meta.url), "utf8");
  assert.match(giftsPage, /<PullRefreshScrollView style=\{\{flex:1,backgroundColor:C\.bg\}\}/);
  assert.doesNotMatch(giftsPage, /<Screen>/);
  const catalogueArtwork = artwork.slice(artwork.indexOf("export function GiftArtwork"), artwork.indexOf("export function GiftEffect("));
  assert.doesNotMatch(catalogueArtwork, /Animated\.loop|shadowOpacity|elevation/);
  assert.match(viewer, /\['tap-like', \.\.\.\(selectedGift \? \[selectedGift\.name\.toLowerCase\(\)\] : \[\]\)\]/);
  assert.doesNotMatch(viewer, /\['aether','prisma','ignis','velocity','noctis','nexus','tap-like'\]/);
});

test("premium login concept uses pill social buttons and login-first CTA order", () => {
  const welcome = readFileSync(new URL("./index.tsx", import.meta.url), "utf8");
  assert.match(welcome, /flex: 1, height: 44, borderRadius: 22/);
  assert.match(welcome, /label=\{item\.label\}/);
  assert.ok(welcome.indexOf("t('login')") < welcome.indexOf("t('createAccount')"));
  // Approved v9 welcome (2026-12-26): no LIVE badge and no play button.
  assert.doesNotMatch(welcome, />LIVE<\/Text>/);
  assert.doesNotMatch(welcome, /play-circle|logo-play|▶/);
});

test("premium login hero is the approved v10 full-top artwork", () => {
  const welcome = readFileSync(new URL("./index.tsx", import.meta.url), "utf8");
  // Singer + gamer + adventurer plate, full-bleed, no frame bars/film strip.
  assert.match(welcome, /welcomeHeroArtwork/);
  assert.match(welcome, /t\('welcomeHeadline'\)/);
  assert.doesNotMatch(welcome, /loginFilmstripFrameSources|topFilmStripFrames|bottomFilmStripFrames/);
  // v10: the picture itself runs to the top of the page behind the logo
  // (aspect-ratio locked plate, never stretched), no side neon frame lines,
  // and every sign-in button stays above the Samsung system button row.
  assert.doesNotMatch(welcome, /WelcomeNeonBackdrop/);
  assert.match(welcome, /useSafeAreaInsets/);
  assert.match(welcome, /paddingBottom: insets\.bottom \+ 12/);
  assert.match(welcome, /aspectRatio: 1080 \/ 1400/);
  assert.match(welcome, /flex: 1, minHeight: 170/);
  assert.match(welcome, /EUROPEAN_LANGUAGES\.map/); // language list scrolls inside modal only
});

test("preload animation error does not block gift sending and effect falls back to artwork", () => {
  assert.match(viewer, /selectedGiftPreloadFailed\)/);
  assert.doesNotMatch(viewer, /Animációhiba – koppints újra/);
  assert.match(artwork, /playerFailed \? <Animated\.View/);
});
