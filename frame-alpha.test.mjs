import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');

test('Lángörvény: 100 képkockás animált WebP átlátszó ANIM háttérrel, szürke/fekete négyzet nélkül', () => {
  const wheel = read('components/WheelArtwork.ts');
  const part = read('components/FrameArtworkPart.ts');
  const main = wheel.match(/export const frameArtwork=\{uri:'data:image\/webp;base64,([^']+)'\+frameArtworkPart\};/);
  const rest = part.match(/export const frameArtworkPart='([^']+)';/);
  assert.ok(main && rest, 'frameArtwork base64 részek megvannak');
  const buf = Buffer.from(main[1] + rest[1], 'base64');
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
  const anim = buf.indexOf('ANIM');
  assert.ok(anim > 0, 'ANIM chunk megvan');
  // ANIM chunk: size(4) + background BGRA(4) + loop(2); background must be fully transparent
  assert.deepEqual([...buf.subarray(anim + 8, anim + 12)], [0, 0, 0, 0]);
  let frames = 0; let at = 0;
  while ((at = buf.indexOf('ANMF', at)) !== -1) { frames++; at += 4; }
  assert.equal(frames, 100);
});
