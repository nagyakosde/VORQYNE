import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("new wheel: stand with Spin Now base and hub are fixed, only the disc rotates", () => {
  const frames = read("./frames.tsx");
  assert.match(frames, /wheelDiscV2Artwork/);
  assert.match(frames, /wheelStandV2Artwork/);
  assert.match(frames, /wheelPointerV2Artwork/);
  assert.doesNotMatch(frames, /source=\{wheelArtwork\}/);
  assert.doesNotMatch(frames, /source=\{wheelDiscArtwork\}/);
  // Only the disc sits inside the rotating Animated.View.
  assert.match(frames, /<Animated\.View[^>]*transform:\[\{rotate\}\][^>]*>\s*<Image source=\{wheelDiscV2Artwork\}/);
  // Stand layer (base + hub) is a plain absolute Image (zIndex 1), pointer above disc (zIndex 3).
  assert.match(frames, /<Image source=\{wheelStandV2Artwork\} style=\{\{position:'absolute'[^}]*zIndex:1\}\}\/>/);
  assert.match(frames, /<Image source=\{wheelPointerV2Artwork\}[^>]*zIndex:3/);
});

test("new wheel artwork assets are separate transparent webp layers", () => {
  for (const [file, name] of [
    ["./components/WheelDiscV2Artwork.ts", "wheelDiscV2Artwork"],
    ["./components/WheelStandV2Artwork.ts", "wheelStandV2Artwork"],
    ["./components/WheelPointerV2Artwork.ts", "wheelPointerV2Artwork"],
  ]) {
    assert.match(read(file), new RegExp(`export const ${name}=\\{uri:'data:image/webp;base64,`));
  }
});

test("new wheel lands on the segment matching the server prize", () => {
  const frames = read("./frames.tsx");
  // 16-segment new design, centres measured from Akos's final artwork:
  // 1 COIN top, then clockwise 3 COIN, 5 COIN, Modern keret, Premium keret.
  assert.match(frames, /WHEEL_SEGMENT_CENTER=\{coin1:0,coin3:23,coin5:46,modern:68\.5,premium:91\.5,coin2:160,mystery:114\.5,surprise:320\}/);
  assert.match(frames, /function wheelTargetCenter\(data:any\)/);
  assert.match(frames, /prize_type==='frame'\)return data\.frame_id==='prem1'\?WHEEL_SEGMENT_CENTER\.premium:WHEEL_SEGMENT_CENTER\.modern/);
  assert.match(frames, /prize_type==='duplicate_frame_coin'\)return WHEEL_SEGMENT_CENTER\.coin5/);
  assert.match(frames, /spinTo=spinFrom\+1800\+spinDelta/);
  assert.match(frames, /spinAngleRef\.current=spinTo%360/);
  const centers = { coin1: 0, coin3: 23, coin5: 46, modern: 68.5, premium: 91.5, coin2: 160, mystery: 114.5, surprise: 320 };
  for (const center of Object.values(centers)) {
    let from = 0;
    for (let spin = 0; spin < 3; spin++) {
      const delta = ((360 - center) - (from % 360) + 360) % 360;
      const to = from + 1800 + delta;
      assert.equal((center + to) % 360, 0, `segment ${center} must end under the pointer`);
      from = to % 360;
    }
  }
});
