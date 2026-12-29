import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
function walk(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?(e.name==='node_modules'?[]:walk(path.join(d,e.name))):[path.join(d,e.name)]);}
test('minden ikon egyedi prémium, nincs generikus Ionicons',()=>{
  const bad=walk('.').filter(f=>f.endsWith('.tsx')).filter(f=>fs.readFileSync(f,'utf8').includes('@expo/vector-icons'));
  assert.deepEqual(bad,[]);
  const icons=fs.readFileSync('components/PremiumIcons.tsx','utf8');
  for(const marker of ['kristálytetős ház','pályagyűrűvel','filmkocka','galléros','csillagfény']) assert.ok(icons.includes(marker),marker);
});
