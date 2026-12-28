import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const menu=read('./profile-menu.tsx');
const profile=read('./profile.tsx');
const screen=read('./moderation-log.tsx');
const lib=read('./lib/auditLog.ts');
const migration=read('./supabase/migrations/202612260005_owner_only_audit_log.sql');
test('Profil menüben Naplózások csak OWNER fióknál',()=>{
  assert.match(menu,/role === 'owner' \? \[.*label: 'Naplózások'/s);
  assert.match(menu,/route: '\/moderation-log'/);
  assert.match(profile,/role === 'owner' && <View accessibilityLabel="OWNER rang">/);
  assert.match(profile,/♛ OWNER<\/Text>/);
  assert.doesNotMatch(profile,/OWNER · NAPLÓZÁSOK/);
  assert.doesNotMatch(profile,/router\.push\('\/moderation-log'\)/);
  assert.doesNotMatch(profile,/MODERATOR.*NAPLÓ/);
});
test('névre szóló külön naplók külön megnyithatók és exportálhatók',()=>{
  assert.match(lib,/groupAuditByPerson/);
  assert.match(screen,/groupAuditByPerson\(entries\)/);
  assert.match(screen,/naplójának megnyitása/);
  assert.match(screen,/Névre szóló napló exportálása/);
  assert.match(screen,/auditDocumentText\(visibleEntries/);
  assert.match(lib,/névre szóló napló/);
});
test('napló csak OWNER backendben is, Moderator nem olvashatja',()=>{
  assert.match(screen,/currentRole!=='owner'/);
  assert.match(screen,/csak OWNER fiókból tekinthetők meg/);
  assert.match(migration,/require_privileged\(array\['owner'\]\)/);
  assert.doesNotMatch(migration,/moderator/);
  assert.match(migration,/p\.role='owner'/);
});
test('másodpercre pontos ki jogosultság kivel miért régi új eredmény',()=>{
  assert.match(screen,/formatAuditTime\(e\.created_at\)/);
  assert.match(screen,/Ki:/);
  assert.match(screen,/Jogosultság:/);
  assert.match(screen,/Kivel\/mivel:/);
  assert.match(screen,/Miért:/);
  assert.match(screen,/formatAuditValueChange/);
  assert.match(screen,/Eredmény:/);
  assert.match(screen,/Dátumtól/);
});
