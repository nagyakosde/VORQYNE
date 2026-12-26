import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shouldCaptureVideoSwipe, videoSwipeDirection } from './lib/videoSwipe.js';

const read = (name) => readFileSync(new URL('./' + name, import.meta.url), 'utf8');
const home = read('home.tsx');
const profileVideo = read('profile-video.tsx');

test('lapozás érzékeny: rövid gyors húzás lapoz fel és le', () => {
  assert.equal(videoSwipeDirection(-12, -0.5), 1);
  assert.equal(videoSwipeDirection(12, 0.5), -1);
  assert.equal(videoSwipeDirection(-10, -0.3), 1);
});

test('lapozás: 18px lassú húzás is lapoz', () => {
  assert.equal(videoSwipeDirection(-18, -0.02), 1);
  assert.equal(videoSwipeDirection(24, 0.02), -1);
});

test('lapozás: koppintás és lassú rövid húzás nem lapoz', () => {
  assert.equal(videoSwipeDirection(-3, -0.05), 0);
  assert.equal(videoSwipeDirection(0, 0), 0);
  assert.equal(videoSwipeDirection(-12, -0.05), 0);
  assert.equal(videoSwipeDirection(14, 0.1), 0);
  // Ellentétes irányú sebesség nem számít gyors húzásnak.
  assert.equal(videoSwipeDirection(-12, 0.6), 0);
});

test('capture: 6px felett függőlegesen domináns húzást fog el', () => {
  assert.equal(shouldCaptureVideoSwipe(2, -8), true);
  assert.equal(shouldCaptureVideoSwipe(-3, 10), true);
  assert.equal(shouldCaptureVideoSwipe(0, -6), false);
  assert.equal(shouldCaptureVideoSwipe(12, -8), false);
  assert.equal(shouldCaptureVideoSwipe(0, 0), false);
});

test('mindkét felület a közös érzékeny küszöböt használja', () => {
  for (const source of [home, profileVideo]) {
    assert.match(source, /from '\.\/lib\/videoSwipe'/);
    assert.match(source, /shouldCaptureVideoSwipe\(/);
    assert.match(source, /videoSwipeDirection\(/);
    assert.doesNotMatch(source, /Math\.abs\([a-z]+\.dy\) < 30/);
    assert.doesNotMatch(source, /Math\.abs\([a-z]+\.dy\) > 12/);
  }
});
