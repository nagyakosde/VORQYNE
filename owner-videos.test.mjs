import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('./' + path, import.meta.url), 'utf8');
const catalog = read('lib/ownerVideos.ts');
const posters = read('components/VorqynePosters.ts');

test('négy beépített Movie egységesen @nagyakos feltöltése', () => {
  assert.match(catalog, /OWNER_VIDEO_AUTHOR = '@nagyakos'/);
  for (const title of [
    'CREATE · CONNECT · INSPIRE',
    'VORQYNE · Éjszakai város',
    'VORQYNE · LIVE ének',
    'Nem számít, honnan jössz',
  ]) assert.ok(catalog.includes(title), title);
  assert.equal((catalog.match(/id: 'movie-/g) ?? []).length, 4);
  assert.equal((posters.match(/data:image\/jpeg;base64,/g) ?? []).length, 4);
  assert.match(catalog, /loadOwnerProfile/);
  assert.match(catalog, /\.eq\('role', 'owner'\)/);
});

test('feed, videók, felfedezés, profilok és komment ugyanazt a szerzőt használják', () => {
  const home = read('home.tsx');
  const videos = read('videos.tsx');
  const explore = read('explore.tsx');
  const profile = read('profile.tsx');
  const creator = read('creator-profile.tsx');
  const comments = read('comments.tsx');
  const stats = read('stats.tsx');

  assert.match(home, /ownerVideoByIndex\(movieIndex\)\.title/);
  assert.match(home, /ownerProfile\?\.avatar_url/);
  assert.match(home, /ownerProfile\?\.id/);
  assert.doesNotMatch(home, /ownAvatar/);

  assert.match(videos, /ownerVideos\.map/);
  assert.match(videos, /userId: owner\?\.id/);
  assert.match(videos, /avatar: owner\?\.avatar_url/);
  assert.match(videos, /vorqynePosters\[video\.index\]/);

  assert.match(explore, /searchOwnerVideos\(term\)/);
  assert.match(explore, /video\.author/);

  assert.match(profile, /ownerVideos\.map/);
  assert.match(profile, /movieIndex:String\(video\.index\)/);
  assert.doesNotMatch(profile, /posterTitles/);

  assert.match(creator, /isOwnerProfile \? ownerVideos\.length/);
  assert.match(creator, /OWNER_VIDEO_AUTHOR/);

  assert.match(comments, /ownerVideoById\(postId\)/);
  assert.match(comments, /name: OWNER_VIDEO_AUTHOR/);
  assert.match(stats, /ownerVideos\.length/);
});

test('valódi post szerzője nem íródik át ownerre', () => {
  const videos = read('videos.tsx');
  const comments = read('comments.tsx');
  assert.match(videos, /author: profile\?\.username \? '@' \+ profile\.username/);
  assert.match(videos, /userId: row\.user_id/);
  assert.match(comments, /profile\.role === 'owner' \? OWNER_VIDEO_AUTHOR/);
});
