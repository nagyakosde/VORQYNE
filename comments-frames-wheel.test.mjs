import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("comment edit, threading and Egyéb report are wired with error handling", () => {
  const comments = read("./comments.tsx");
  assert.match(comments, /parent_id/);
  assert.match(comments, /setReplyTo/);
  assert.match(comments, /reportOther/);
  assert.match(comments, /submitReport\(item,'Egyéb',reportText\)/);
  assert.doesNotMatch(comments, /body\.trim\(\)\|\|item\.body/);
  assert.match(comments, /update\(\{body:text\}\).*select\('id'\)/s);
  assert.match(comments, /delete\(\).*select\('id'\)/s);
});

test("complaints menu and screen are owner gated with explicit states", () => {
  assert.match(read("./settings.tsx"), /isOwner&&<Link[^>]+Panaszok/);
  const complaints = read("./complaints.tsx");
  assert.match(complaints, /role.*owner/);
  assert.match(complaints, /errorText/);
  assert.match(complaints, /VORQYNE-tag/);
  assert.doesNotMatch(complaints, /names\.get\(r\.reporter_id\)\|\|r\.reporter_id/);
});

test("frames and wheel use server RPCs, countdown and no client prize RNG", () => {
  const frames = read("./frames.tsx");
  assert.match(frames, /rpc\('buy_frame'/);
  assert.match(frames, /rpc\('select_frame'/);
  assert.match(frames, /rpc\('spin_wheel'/);
  assert.match(frames, /Következő pörgetés/);
  assert.doesNotMatch(frames, /Math\.random/);
  assert.doesNotMatch(frames, /frames-owned/);
  assert.doesNotMatch(frames, /wheel-last/);
});

test("prepared migration enforces COIN, ownership and 24 hour wheel lock", () => {
  const sql = read("./supabase/migrations/202612180001_comments_frames_wheel.sql");
  assert.match(sql, /grant update\(body\) on public\.comments/);
  assert.match(sql, /create table if not exists public\.user_frames/);
  assert.match(sql, /create or replace function public\.buy_frame/);
  assert.match(sql, /Insufficient COIN balance/);
  assert.match(sql, /create or replace function public\.spin_wheel/);
  assert.match(sql, /interval '24 hours'/);
  assert.match(sql, /frame_purchase','wheel_prize/);
  assert.match(sql, /security definer/);
});
