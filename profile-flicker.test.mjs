import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const profile = readFileSync(new URL('./profile.tsx', import.meta.url), 'utf8');

test('profil placeholder/spinner csak első betöltéskor, frissítés alatt saját adat marad', () => {
  assert.match(profile, /let profileSnapshotCache: ProfileSnapshot \| null = null/);
  assert.match(profile, /const hasLoadedRef = useRef\(Boolean\(cached\)\)/);
  assert.match(profile, /useState\(!cached\)/);
  assert.match(profile, /if \(!hasLoadedRef\.current\) \{\s*setProfileLoading\(true\);\s*setPostsLoading\(true\);/);
  assert.match(profile, /profileSnapshotCache = snapshot/);
  assert.match(profile, /cached\?\.displayName/);
  assert.match(profile, /cached\?\.username/);
  assert.match(profile, /cached\?\.myPosts/);
});

test('fiókváltáskor előző felhasználó cache-e törlődik', () => {
  assert.match(profile, /profileSnapshotCache\.userId !== user\.id/);
  assert.match(profile, /profileSnapshotCache = null/);
});
