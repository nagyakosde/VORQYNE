import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const artwork = readFileSync(new URL("./components/GiftArtwork.tsx", import.meta.url), "utf8");
const player = readFileSync(new URL("./components/GiftEffectPlayer.tsx", import.meta.url), "utf8");
const viewer = readFileSync(new URL("./live-viewer.tsx", import.meta.url), "utf8");
const queue = readFileSync(new URL("./lib/giftEffectQueue.ts", import.meta.url), "utf8");

test("preload is separate from visible playback and uses expo-image native build", () => {
  const preloader = player.slice(player.indexOf("export function GiftEffectPreloader"), player.indexOf("type PlayerProps"));
  const visible = player.slice(player.indexOf("export function GiftEffectPlayer"), player.indexOf("const styles"));
  assert.match(preloader, /<ExpoImage/);
  assert.match(player, /expo-image/);
  assert.match(preloader, /onLoad=/);
  assert.match(preloader, /autoplay=\{false\}/);
  assert.match(visible, /<ExpoImage/);
  assert.match(visible, /autoplay/); assert.match(visible, /recyclingKey=\{eventId\}/);
  assert.match(visible, /startAnimating/);
  assert.match(visible, /stopAnimating/);
  assert.match(visible, /onDisplay=\{\(\) =>/);
});

test("visible playback starts the visual lifecycle only after first display", () => {
  assert.match(artwork, /const startEffect\s*=\s*useCallback\(/);
  assert.match(artwork, /Animated\.timing\(progress/);
  assert.match(artwork, /onDisplay=\{startEffect\}/);
  assert.match(artwork, /startedRef\.current\) return/);
});

test("effect completion uses unique event IDs and rejects stale timers", () => {
  assert.match(viewer, /activeGiftEffectIdRef\.current === eventId/);
  assert.match(viewer, /displayedGiftEffectId !== activeGiftEffect\.id/);
  assert.match(viewer, /const eventId = activeGiftEffect\.id/);
  assert.match(viewer, /finishGiftEffect\(eventId\)/);
  assert.match(viewer, /setActiveGiftEffect\(next\)/);
});

test("gift durations are centralized and the AETHER lifecycle is three seconds", () => {
  assert.match(queue, /aether:\s*2999/);
  assert.match(queue, /export function getGiftEffectDuration/);
  assert.match(artwork, /getGiftEffectDuration\(giftKey\)/);
  assert.match(artwork, /aether\.webp/);
  assert.match(artwork, /prisma\.webp/);
  assert.match(artwork, /ignis\.webp/);
  assert.match(artwork, /velocity\.webp/);
  assert.match(artwork, /noctis\.webp/);
  assert.match(artwork, /nexus\.webp/);
  assert.match(artwork, /tap-like\.webp/);
  assert.match(viewer, /LiveTapLikeArtwork/);
  assert.match(viewer, /GiftAnimationPreloader/);
  assert.match(viewer, /giftName=\{giftName\}/);
});

test("playback telemetry measures load, display and JS responsiveness separately", () => {
  assert.match(player, /\[GiftEffectMetrics\] loaded/);
  assert.match(player, /\[GiftEffectMetrics\] displayed/);
  assert.match(player, /averageJsFps/);
  assert.match(player, /native image decoder FPS requires Android profiling/);
});

test("preload timeout and errors unlock sending with fallback", () => {
  assert.match(player, /timeoutMs = 6000/);
  assert.match(player, /onTimeout/);
  assert.match(player, /settledRef\.current = true/);
  assert.match(viewer, /preloadTimedOutGiftAssets\.includes\(selectedGiftKey\)/);
  assert.match(viewer, /selectedGiftPreloadFailed/);
  assert.doesNotMatch(viewer, /Animációhiba – koppints újra az ajándékra/);
  assert.match(viewer, /disabled=\{!selectedGiftReadyToSend \|\| giftSending\}/);
});
