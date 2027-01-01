import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('./' + path, import.meta.url), 'utf8');
const catalog = read('lib/ownerVideos.ts');
const posters = read('components/VorqynePosters.ts');

test('négy beépített Movie owner feltöltése, szerző profilból', () => {
  assert.match(catalog, /author: formatProfileHandle\(owner\)/);
  assert.doesNotMatch(catalog, /nagyakos/);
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
  // 2027-01-01 villogás-javítás: a feed az owner profiljából veszi az avatart,
  // de a közös displayAvatarUri szabállyal (owner esetén sosem a régi fotó).
  assert.match(home, /displayAvatarUri\(ownerProfile\)/);
  assert.match(home, /ownerProfile\?\.id/);
  assert.doesNotMatch(home, /ownAvatar/);

  assert.match(videos, /ownerState\.videos\.filter/);
  assert.match(videos, /userId: owner\?\.id/);
  assert.match(videos, /avatar: owner\?\.avatar_url/);
  assert.match(videos, /vorqynePosters\[video\.index\]/);

  assert.match(explore, /searchEffectiveOwnerVideos\(term, ownerState\.videos\)/);
  assert.match(explore, /video\.author/);

  assert.match(profile, /visibleOwnerVideos\.map/);
  assert.match(profile, /movieIndex:String\(video\.index\)/);
  assert.doesNotMatch(profile, /posterTitles/);

  assert.match(creator, /visibleOwnerVideos\.length/);
  assert.match(creator, /formatProfileHandle\(profile\)/);

  assert.match(comments, /ownerVideoById\(postId\)/);
  assert.match(comments, /name: formatProfileHandle\(state\.owner\)/);
  assert.match(stats, /ownerVideoCount/);
});

test('valódi post szerzője nem íródik át ownerre', () => {
  const videos = read('videos.tsx');
  const comments = read('comments.tsx');
  assert.match(videos, /author: formatProfileHandle\(profile\)/);
  assert.match(videos, /userId: row\.user_id/);
  assert.match(comments, /name: formatProfileHandle\(profile\)/);
});

test('owner valódi módosítási joga backend posts soron, más videója védett', () => {
  const migration = read('supabase/migrations/202612260001_owner_video_edits.sql');
  const edit = read('video-edit.tsx');
  const lib = read('lib/ownerVideos.ts');
  assert.match(migration, /add column if not exists external_key/);
  assert.match(migration, /add column if not exists thumbnail_url/);
  assert.match(migration, /where role = 'owner'/);
  assert.match(migration, /'movie-3'/);
  assert.match(migration, /visibility = 'followers'/);
  assert.match(migration, /Own posts update[\s\S]*auth\.uid\(\) = user_id/);
  assert.match(migration, /Own posts delete[\s\S]*auth\.uid\(\) = user_id/);
  assert.match(lib, /canEdit: isOwnerViewer/);
  assert.match(edit, /caption: caption\.trim\(\), visibility, thumbnail_url/);
  assert.match(edit, /\.eq\('user_id', userId\)/);
  assert.match(edit, /Borítókép cseréje/);
  assert.match(edit, /Videó törlése/);
  assert.match(edit, /status: 'removed'/);
  assert.match(edit, /Ehhez a videóhoz nincs módosítási jogod/);
  assert.match(edit, /202612260001_owner_video_edits\.sql/);
});
