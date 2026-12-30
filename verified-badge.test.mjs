import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
test('ellenőrzött jelvény: Gemini kék hullámos pecsét külön ikonmodulból, OWNER mellett minden névmegjelenésnél', () => {
  const badge = read('components/VerifiedBadge.tsx');
  assert.match(badge, /name="verified-check"/);
  assert.doesNotMatch(badge, /productLogo/);
  const icon = read('components/icons/VerifiedCheckIcon.tsx');
  assert.match(icon, /#0798E8/);
  assert.match(icon, /GEMINI_SEAL_PATH/);
  assert.doesNotMatch(icon, /#E3B95C/);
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

test('avatar keret nem vágódik, háttere átlátszó minden témában', () => {
  const avatar = read('components/AvatarWithFrame.tsx');
  assert.doesNotMatch(avatar, /#120E24/);
  assert.match(avatar, /backgroundColor:'transparent'/);
  assert.match(avatar, /left:\(size-frameSize\)\/2,top:\(size-frameSize\)\/2/);
  assert.match(avatar, /overflow:'visible'/);
  assert.match(read('profile.tsx'), /width: 148, height: 148/);
  assert.match(read('profile-edit.tsx'), /width:208,height:208/);
  assert.doesNotMatch(read('profile.tsx'), /#168CEB/);
  assert.match(read('profile.tsx'), /verified=\{role==='owner'\} verifiedBadgeSize=\{38\} verifiedBadgeOffset=\{30\}/);
  assert.match(avatar, /right:-\(verifiedBadgeOffset\?\?2\),bottom:-\(verifiedBadgeOffset\?\?2\)/);
  assert.match(read('creator-profile.tsx'), /minHeight:150/);
});
