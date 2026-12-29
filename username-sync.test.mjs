import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
test('névszinkron: profiles.username egyetlen forrás, nincs hardkód @nagyakos', () => {
  const helper = read('lib/profileName.ts');
  assert.match(helper, /profile\?\.username/);
  assert.match(helper, /display_name/);
  for (const f of ['home.tsx','profile.tsx','creator-profile.tsx','comments.tsx','explore.tsx','profile-video.tsx','videos.tsx','live.tsx','live-viewer.tsx','private-messages.tsx','lib/ownerVideos.ts']) {
    const s = read(f);
    assert.doesNotMatch(s, /OWNER_VIDEO_AUTHOR|'nagyakos'|"nagyakos"|@nagyakos/, f);
    assert.match(s, /formatProfileHandle|video\.author|v\.author/, f);
  }
  assert.match(read('profile.tsx'), /showPosters = role === 'owner'/);
  assert.match(read('lib/avatarIdentity.ts'), /return role === 'owner'/);
});
