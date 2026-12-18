import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const helper = read('lib/avatarIdentity.ts');
const edit = read('profile-edit.tsx');
const profile = read('profile.tsx');
const menu = read('profile-menu.tsx');
const creator = read('creator-profile.tsx');
const avatar = read('components/AvatarWithFrame.tsx');

// Ákos kérése: csak az owner (@nagyakos) fiók avatarja a szárnyas V logó
// az adatlapon és a szerkesztésben is; másoknál a saját profilkép látszik.
test('owner felismerés: role vagy @nagyakos felhasználónév', () => {
  assert.match(helper, /role === 'owner'/);
  assert.match(helper, /=== 'nagyakos'/);
  assert.match(helper, /if \(!profile \|\| isOwnerAccount\(profile\.role, profile\.username\)\) return null;/);
  assert.match(helper, /return profile\.avatar_url \|\| null;/);
});

test('adatlap és szerkesztés ugyanazt a displayAvatarUri logikát használja', () => {
  assert.match(profile, /uri=\{displayAvatarUri\(\{ role, username, avatar_url: avatarUrl \}\)\}/);
  assert.match(edit, /uri=\{displayAvatarUri\(\{role,username,avatar_url:avatarUrl\}\)\}/);
  assert.match(menu, /displayAvatarUri\(\{ role, username, avatar_url: avatarUrl \}\)/);
  assert.match(creator, /uri=\{displayAvatarUri\(profile\)\}/);
});

test('közös avatar komponens owner esetén logót mutat, másnál képet', () => {
  assert.match(avatar, /isOwnerAccount\(\(data as any\)\?\.role,\(data as any\)\?\.username\)/);
  assert.match(avatar, /const effectiveUri=owner\?null:uri;/);
});

test('a feltöltött fotó mentéskor megmarad, nem írjuk felül', () => {
  assert.match(edit, /let finalAvatar=avatarUrl;/);
  assert.match(edit, /avatar_url:finalAvatar/);
});

test('újonnan kiválasztott kép előnézete látszik mentés előtt', () => {
  assert.match(edit, /avatarUri\?<LinearGradient/);
  assert.match(edit, /<Image source=\{\{uri:avatarUri\}\}/);
});
