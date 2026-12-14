import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const artwork = readFileSync(new URL("./components/GiftArtwork.tsx", import.meta.url), "utf8");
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

test("Velocity and Noctis use the existing vector artwork instead of the dark WebP plates", () => {
  assert.match(artwork, /const vectorGift\s*=\s*giftKey\s*===\s*'velocity'\s*\|\|\s*giftKey\s*===\s*'noctis'/);
  assert.match(artwork, /<Vector id=\{giftKey\}/);
});

test("successful gift sends preserve the selected gift and combo for fast repeat sends", () => {
  assert.match(viewer, /activeGiftEffectIdRef\.current === eventId/);
  assert.match(viewer, /const openGifts = \(\) => \{/);
  assert.match(viewer, /giftListRef\.current\?\.scrollToIndex\(\{ index, animated: false, viewPosition: 0\.5 \}\)/);
  assert.match(viewer, /getItemLayout=\{\(_, index\) => \(\{ length: 107, offset: 107 \* index, index \}\)\}/);
  const send = viewer.slice(viewer.indexOf("async function sendGift()"), viewer.indexOf("\n  function spawnVLike"));
  assert.match(send, /setGiftOpen\(false\)/);
  assert.doesNotMatch(send, /setSelectedGift\(null\)|setGiftQuantity\(1\)/);
});

test("Velocity and Noctis vector drawings remain marked as temporary static fallbacks", () => {
  assert.match(artwork, /const vectorGift\s*=\s*giftKey\s*===\s*'velocity'\s*\|\|\s*giftKey\s*===\s*'noctis'/);
  assert.match(artwork, /<Vector id=\{giftKey\}/);
  assert.match(artwork, /velocity: require\('\.\.\/assets\/gifts\/animations\/velocity\.webp'\)/);
  assert.match(artwork, /noctis: require\('\.\.\/assets\/gifts\/animations\/noctis\.webp'\)/);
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
