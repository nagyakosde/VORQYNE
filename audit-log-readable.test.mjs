import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const screen=read('./moderation-log.tsx');
const lib=read('./lib/auditLog.ts');
test('napló fejléc státuszsor alatt biztonságos margóval',()=>{
  assert.match(screen,/useSafeAreaInsets/);
  assert.match(screen,/paddingTop:insets\.top\+12/);
});
test('előző új érték olvasható magyarul nyers JSON nélkül',()=>{
  assert.match(lib,/formatAuditValueChange/);
  assert.match(lib,/coin_cost:'Ár'/);
  assert.match(lib,/COIN/);
  assert.match(lib,/Előző \$\{label/);
  assert.doesNotMatch(screen,/JSON\.stringify\(e\.old_value\)/);
  assert.doesNotMatch(lib,/JSON\.stringify\(v\)/);
});
test('másodpercre pontos ki jogosultság kivel miért eredmény azonosító marad',()=>{
  for(const text of ['formatAuditTime(e.created_at)','Ki:','Jogosultság:','Kivel/mivel:','Miért:','Eredmény:','Naplóazonosító:']) assert.ok(screen.includes(text),text);
});
