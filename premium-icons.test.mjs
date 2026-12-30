import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
function walk(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?(e.name==='node_modules'?[]:walk(path.join(d,e.name))):[path.join(d,e.name)]);}
test('Gemini körvonal ikonok a fő képernyőkön, rétegelt ikonmodulok megmaradnak',()=>{
  const allowed=new Set(['components/PrimaryNav.tsx','components/VideoActionRail.tsx','create.tsx','profile-menu.tsx','vorqi.tsx']);
  const bad=walk('.').filter(f=>f.endsWith('.tsx')).filter(f=>fs.readFileSync(f,'utf8').includes('@expo/vector-icons')).filter(f=>!allowed.has(f));
  assert.deepEqual(bad,[]);
  // rétegelt szerkezet: az egyedi ikonok külön modulokban élnek
  const modules=walk('components/icons').filter(f=>f.endsWith('Icon.tsx'));
  assert.ok(modules.length>=50,'külön ikonmodulok: '+modules.length);
  const all=modules.map(f=>fs.readFileSync(f,'utf8')).join('\n');
  for(const marker of ['M19 45V31','rotate(-24 24 24)','M20 16.5 33 24','M15 29.5 24 38','M38 4l1.4 4.2']) assert.ok(all.includes(marker),marker);
  const registry=fs.readFileSync('components/icons/registry.ts','utf8');
  assert.match(registry,/iconRegistry/);
});
