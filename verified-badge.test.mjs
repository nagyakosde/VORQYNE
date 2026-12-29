import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
test('ellenőrzött jelvény: eredeti szárnyas V, keret/háttér nélkül, OWNER mellett minden névmegjelenésnél', () => {
  const badge = read('components/VerifiedBadge.tsx');
  assert.match(badge, /productLogo/);
  assert.match(badge, /isVerifiedProfile/);
  assert.match(badge, /pointerEvents="none"/);
  assert.doesNotMatch(badge, /Touchable|Pressable|onPress|borderWidth|backgroundColor/);
  const helper = read('lib/profileName.ts');
  assert.match(helper, /isVerifiedProfile/);
  assert.match(helper, /verified === true/);
  assert.match(helper, /is_verified === true/);
  assert.match(helper, /role === 'owner'/);
  for (const f of ['home.tsx','profile.tsx','creator-profile.tsx','comments.tsx','explore.tsx','profile-video.tsx','videos.tsx','live.tsx','live-grid.tsx','live-viewer.tsx','live-studio.tsx','private-messages.tsx','followers.tsx','following.tsx','follow-requests.tsx','profile-menu.tsx','notifications.tsx','components/ShareSheet.tsx']) {
    assert.match(read(f), /<VerifiedBadge/, f);
    assert.match(read(f), /<OwnerBadge/, f);
  }
  const avatar = read('components/AvatarWithFrame.tsx');
  assert.doesNotMatch(avatar, /#168CEB|checkmark/);
  assert.match(avatar, /Ellenőrzött fiók/);
});
