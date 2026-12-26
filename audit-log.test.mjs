import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const migration=read('./supabase/migrations/202612260004_privileged_audit_log.sql');
const screen=read('./moderation-log.tsx');
const gifts=read('./gifts.tsx');
const lib=read('./lib/auditLog.ts');
test('meglévő moderation_actions biztonságosan kiegészül actor_id-val',()=>{
  assert.match(migration,/add column if not exists actor_id/);
  assert.match(migration,/add column if not exists actor_role/);
  assert.match(migration,/clock_timestamp\(\)/);
  assert.doesNotMatch(migration,/drop table/i);
});
test('minden jogosult művelet naplóz ki szerep kivel miért régi új értékkel',()=>{
  for(const fn of ['owner_update_gift_price','owner_rename_gift','owner_delete_gift','owner_create_gift','owner_delete_post','owner_ban_user','owner_unban_user','owner_stop_live','owner_ban_live','owner_unban_live']) assert.match(migration,new RegExp(`function public\\.${fn}`));
  assert.match(migration,/log_privileged_action/);
  assert.match(migration,/actor_username/);
  assert.match(migration,/target_username/);
  assert.match(migration,/old_value/);
  assert.match(migration,/new_value/);
});
test('korábbi migráció naplója módosíthatatlan, olvasás owner-only migrációban szűkül',()=>{
  assert.match(migration,/v_role='moderator' and a\.actor_id=auth\.uid\(\)/);
  assert.match(migration,/v_role='owner'/);
  assert.match(migration,/moderation_actions_immutable/);
  assert.match(migration,/revoke insert, update, delete/);
});
test('személyre szóló dokumentum kereséssel dátummal exporttal',()=>{
  assert.match(screen,/Naplózások/);
  assert.match(screen,/Dátumtól/);
  assert.match(screen,/auditDocumentText/);
  assert.match(lib,/formatAuditTime/);
  assert.match(lib,/Jogosultság:/);
});
test('OWNER ajándéknév átírás okkal globálisan',()=>{
  assert.match(gifts,/owner_rename_gift/);
  assert.match(gifts,/Új név mentése mindenkinél/);
  assert.match(migration,/rename_gift/);
});
