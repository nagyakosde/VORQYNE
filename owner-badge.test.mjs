import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
test('OWNER jelvény grafikus ikon, csak role owner, minden névmegjelenésnél', () => {
  assert.ok(existsSync(new URL('./components/ownerBadgeImage.ts', import.meta.url)));
  const badge = read('components/OwnerBadge.tsx');
  assert.match(badge, /role !== 'owner'/);
  assert.match(badge, /ownerBadgeImage/); assert.match(read('components/ownerBadgeImage.ts'), /data:image\/png;base64,/);
  assert.match(badge, /pointerEvents="none"/);
  assert.doesNotMatch(badge, /Touchable|Pressable|onPress/);
  for (const f of ['home.tsx','profile.tsx','creator-profile.tsx','comments.tsx','explore.tsx','profile-video.tsx','videos.tsx','live.tsx','live-grid.tsx','live-viewer.tsx','live-studio.tsx','private-messages.tsx','followers.tsx','following.tsx','follow-requests.tsx','profile-menu.tsx','notifications.tsx']) {
    assert.match(read(f), /<OwnerBadge/, f);
  }
  assert.doesNotMatch(read('profile.tsx'), /♛ OWNER/);
  assert.doesNotMatch(read('profile-menu.tsx'), /♛ OWNER/);
});
test('védett név: OWNER/korona/VORQYNE utánzás nem-ownernek tiltott', () => {
  const helper = read('lib/profileName.ts');
  assert.match(helper, /reservedProfileNameError/);
  assert.match(helper, /role === 'owner'\) return null/);
  assert.match(helper, /includes\('owner'\)/);
  assert.match(helper, /includes\('vorqyne'\)/);
  assert.match(helper, /♛♔👑/);
  assert.match(read('profile-edit.tsx'), /reservedProfileNameError\(cleanUser,cleanName,role\)/);
  assert.match(read('register.tsx'), /reservedProfileNameError\(cleanUsername,cleanNickname,null\)/);
});
