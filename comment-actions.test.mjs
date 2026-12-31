import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Ákos kérése (2026-12-31): a komment legyen szerkeszthető, törölhető
// (megerősítéssel), kedvelhető, és lehessen rá válaszolni. Korábban a menü
// csak 3 másodperces hosszú nyomásra nyílt (delayLongPress={3000}), ezért
// a gyakorlatban elérhetetlen volt.

test('komment menü látható gombbal és normál hosszú nyomással is elérhető', () => {
  const comments = read('./comments.tsx');
  assert.doesNotMatch(comments, /delayLongPress=\{3000\}/);
  assert.match(comments, /ellipsis-horizontal/);
  assert.match(comments, /onLongPress=\{\(\)=>longPress\(item\)\}/);
  assert.match(comments, /onPress=\{\(\)=>longPress\(item\)\}/);
});

test('saját komment szerkesztése jelzett állapottal és megszakítással', () => {
  const comments = read('./comments.tsx');
  assert.match(comments, /Hozzászólás szerkesztése/);
  assert.match(comments, /update\(\{body:text\}\)\.eq\('id',editingId\)/);
  assert.match(comments, /setEditingId\(item\.id\)/);
});

test('törlés csak megerősítés után fut', () => {
  const comments = read('./comments.tsx');
  assert.match(comments, /Törlés megerősítése/);
  assert.match(comments, /function confirmDelete\(item:Comment\)/);
  assert.match(comments, /onPress:\(\)=>confirmDelete\(item\)/);
  assert.match(comments, /function doDelete\(item:Comment\)/);
  assert.match(comments, /from\('comments'\)\.delete\(\)\.eq\('id',item\.id\)\.eq\('user_id',myId\)\.select\('id'\)/);
});

test('komment kedvelés szívvel, számlálóval, comment_likes táblával', () => {
  const comments = read('./comments.tsx');
  assert.match(comments, /function toggleLike\(item:Comment\)/);
  assert.match(comments, /from\('comment_likes'\)\.select\('comment_id,user_id'\)/);
  assert.match(comments, /from\('comment_likes'\)\.insert\(\{comment_id:item\.id,user_id:myId\}\)/);
  assert.match(comments, /from\('comment_likes'\)\.delete\(\)/);
  assert.match(comments, /myLikes\.includes\(item\.id\)\?'heart':'heart-outline'/);
  assert.match(comments, /likeCounts\[item\.id\]\|\|0/);
});

test('válasz egy érintéssel, behúzott megjelenítés marad', () => {
  const comments = read('./comments.tsx');
  assert.match(comments, /function startReply\(item:Comment\)/);
  assert.match(comments, /onPress=\{\(\)=>startReply\(item\)\}/);
  assert.match(comments, /parent_id: replyTo\?\.id \|\| null/);
  assert.match(comments, /paddingLeft:item\.parent_id\?42:0/);
  // A válasz célja a sávban látszik, nem kerül bele a komment szövegébe név-előtag.
  assert.doesNotMatch(comments, /setBody\(\(item\.author_name/);
});

test('előkészített migráció: comment_likes tábla + szerkesztési jog', () => {
  const sql = read('./supabase/migrations/202612310002_comment_likes_and_edit.sql');
  assert.match(sql, /create table if not exists public\.comment_likes/);
  assert.match(sql, /primary key\(user_id, comment_id\)/);
  assert.match(sql, /create policy "Comment like as self" on public\.comment_likes/);
  assert.match(sql, /create policy "Comment unlike as self" on public\.comment_likes/);
  assert.match(sql, /create policy "Update own comment" on public\.comments/);
  assert.match(sql, /grant update\(body\) on public\.comments to authenticated/);
});
