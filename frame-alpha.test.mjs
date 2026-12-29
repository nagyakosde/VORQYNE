import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');

test('Lángörvény: 100 képkockás animált WebP átlátszó ANIM háttérrel, szürke/fekete négyzet nélkül', () => {
  let b64 = '';
  for (let i = 1; i <= 8; i++) {
    const m = read(`components/frame/FramePart${i}.ts`).match(/export const framePart\d+='([^']+)';/);
    assert.ok(m, `FramePart${i} megvan`);
    b64 += m[1];
  }
  assert.match(read('components/AvatarWithFrame.tsx'), /from '\.\/FrameArtwork'/);
  assert.match(read('frames.tsx'), /from '@\/components\/FrameArtwork'/);
  const buf = Buffer.from(b64, 'base64');
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
  const anim = buf.indexOf('ANIM');
  assert.ok(anim > 0, 'ANIM chunk megvan');
  assert.deepEqual([...buf.subarray(anim + 8, anim + 12)], [0, 0, 0, 0]);
  let frames = 0; let at = 0;
  while ((at = buf.indexOf('ANMF', at)) !== -1) { frames++; at += 4; }
  assert.equal(frames, 100);
});
