import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("wheel stand and pointer are fixed layers, only the disc rotates", () => {
  const frames = read("./frames.tsx");
  assert.match(frames, /wheelDiscArtwork/);
  assert.match(frames, /wheelStandArtwork/);
  assert.match(frames, /wheelPointerArtwork/);
  assert.doesNotMatch(frames, /source=\{wheelArtwork\}/);
  // Only the disc sits inside the rotating Animated.View.
  assert.match(frames, /<Animated\.View[^>]*transform:\[\{rotate\}\][^>]*>\s*<Image source=\{wheelDiscArtwork\}/);
  // Stand is a plain absolute Image layer (zIndex 1), pointer above the disc (zIndex 3).
  assert.match(frames, /<Image source=\{wheelStandArtwork\} style=\{\{position:'absolute'[^}]*zIndex:1\}\}\/>/);
  assert.match(frames, /<Image source=\{wheelPointerArtwork\}[^>]*zIndex:3/);
  const standIdx = frames.indexOf("wheelStandArtwork} style");
  const animIdx = frames.indexOf("<Animated.View");
  assert.ok(standIdx > -1 && animIdx > -1 && standIdx < animIdx, "stand layer renders before the rotating disc");
});

test("wheel artwork assets are separate transparent webp layers", () => {
  for (const [file, name] of [
    ["./components/WheelDiscArtwork.ts", "wheelDiscArtwork"],
    ["./components/WheelStandArtwork.ts", "wheelStandArtwork"],
    ["./components/WheelPointerArtwork.ts", "wheelPointerArtwork"],
  ]) {
    const src = read(file);
    assert.match(src, new RegExp(`export const ${name}=\\{uri:'data:image/webp;base64,`));
  }
});

test("wheel lands on the segment matching the server prize", () => {
  const frames = read("./frames.tsx");
  assert.match(frames, /WHEEL_SEGMENT_CENTER=\{coin1:3,coin3:75,modern:147,coin5:215,premium:292\}/);
  assert.match(frames, /function wheelTargetCenter\(data:any\)/);
  assert.match(frames, /prize_type==='frame'\)return data\.frame_id==='prem1'\?WHEEL_SEGMENT_CENTER\.premium:WHEEL_SEGMENT_CENTER\.modern/);
  assert.match(frames, /prize_type==='duplicate_frame_coin'\)return WHEEL_SEGMENT_CENTER\.coin5/);
  assert.match(frames, /spinTo=spinFrom\+1800\+spinDelta/);
  assert.match(frames, /spinAngleRef\.current=spinTo%360/);
  assert.doesNotMatch(frames, /outputRange:\['0deg','1440deg'\]/);
  // Landing math: final angle puts the winning segment centre under the top pointer.
  const centers = { coin1: 3, coin3: 75, modern: 147, coin5: 215, premium: 292 };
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
