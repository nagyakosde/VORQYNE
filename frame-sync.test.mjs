import test from 'node:test'; import assert from 'node:assert/strict';
import { FRAME_SELECTED_KEY, getCachedFrame, setFrameForUser, subscribeFrameChanges, resolveFrameId } from './lib/frameSync.js';

test('keretváltás minden feliratkozott felületet frissít (feed + profil)', () => {
  const seen = [];
  const off = subscribeFrameChanges((userId, frameId) => seen.push([userId, frameId]));
  setFrameForUser('user-feed-profil', 'prem2');
  setFrameForUser('user-feed-profil', 'basic2');
  off();
  setFrameForUser('user-feed-profil', 'mid1');
  assert.deepEqual(seen, [['user-feed-profil', 'prem2'], ['user-feed-profil', 'basic2']]);
  assert.equal(getCachedFrame('user-feed-profil'), 'mid1');
});

test('azonos keret újrabeküldése nem okoz felesleges frissítést', () => {
  setFrameForUser('user-azonos', 'adv1');
  let calls = 0;
  const off = subscribeFrameChanges(() => { calls += 1; });
  setFrameForUser('user-azonos', 'adv1');
  off();
  assert.equal(calls, 0);
});

test('adatbázis-keret az elsődleges, helyi csak tartalék', () => {
  assert.equal(resolveFrameId('basic2', 'prem2'), 'basic2');
  assert.equal(resolveFrameId('', 'prem2'), 'prem2');
  assert.equal(resolveFrameId(null, null), '');
  assert.equal(FRAME_SELECTED_KEY, '@vorqyne/frame-selected');
});
