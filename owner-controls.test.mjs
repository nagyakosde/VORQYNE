import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const migration = read('./supabase/migrations/202612260003_owner_controls.sql');
const controls = read('./components/OwnerControls.tsx');
const gifts = read('./gifts.tsx');
const normal = read('./lib/normalGifts.ts');

test('owner RPC-k szerveroldalon ellenőrzik az owner szerepkört', () => {
  for (const fn of ['owner_update_gift_price','owner_delete_gift','owner_create_gift','owner_delete_post','owner_ban_user','owner_stop_live','owner_ban_live']) {
    assert.match(migration, new RegExp(`function public\\.${fn}`));
  }
  assert.match(migration, /require_owner\(\)/);
  assert.match(migration, /role = 'owner'/);
});

test('törlés és tiltás globális, nem helyi elrejtés', () => {
  assert.match(migration, /status <> 'removed'/);
  assert.match(migration, /is_not_banned\(user_id\)/);
  assert.match(migration, /update public\.gifts set active = false/);
  assert.match(migration, /live_banned_until/);
  assert.match(normal, /nem jelenhet meg újra kliens-fallbackből/);
});

test('tiltás órában/napban vagy véglegesen, okkal és e-mail outboxszal', () => {
  assert.match(controls, /Órában/);
  assert.match(controls, /Napban/);
  assert.match(controls, /Végleges/);
  assert.match(migration, /moderation_email_outbox/);
  assert.match(migration, /queue_moderation_email/);
});

test('OWNER opciók a vonatkozó felületeken vannak', () => {
  assert.match(gifts, /OWNER · Ajándék feltöltése/);
  assert.match(gifts, /Árazás/);
  assert.match(read('./home.tsx'), /canOwnerDelete/);
  assert.match(read('./creator-profile.tsx'), /OwnerModerationButton/);
  assert.match(read('./live.tsx'), /OwnerModerationButton/);
  assert.match(read('./live-viewer.tsx'), /OWNER · LIVE leállítása \/ tiltása/);
});

test('ajándék név/ár csak kép alatt, feltöltött kép átlátszó képelem', () => {
  assert.match(gifts, /assetUrl=\{g\.asset_url\}/);
  assert.match(read('./components/GiftArtwork.tsx'), /rarity === 'basic' \|\| !!assetUrl/);
});
