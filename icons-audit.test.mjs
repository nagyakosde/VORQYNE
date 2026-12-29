import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
function walk(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?(e.name==='node_modules'?[]:walk(path.join(d,e.name))):[path.join(d,e.name)]);}
const icons=fs.readFileSync('components/PremiumIcons.tsx','utf8');
const cases=new Set([...icons.matchAll(/case '([a-z0-9-]+)':/g)].map(m=>m[1]));
const mapBlock=icons.match(/const map: Record<string, string> = \{([\s\S]*?)\};/)[1];
const map={};
for(const m of mapBlock.matchAll(/'?([a-z0-9-]+)'?:\s*'([a-z0-9-]+)'/g)) map[m[1]]=m[2];
function normalize(name){
  const n=name.replace(/-outline$/,'').replace(/-circle$/,'');
  return map[n]||n;
}
test('minden használt ikon saját geometriát kap, nincs placeholder fallback',()=>{
  const used=new Set();
  for(const f of walk('.').filter(f=>f.endsWith('.tsx'))){
    const src=fs.readFileSync(f,'utf8');
    assert.ok(!src.includes('@expo/vector-icons'),f);
    for(const m of src.matchAll(/(?:name=|icon:\s*|icon=)["']([a-z][a-z0-9-]+)["']/g)) used.add(m[1]);
    for(const m of src.matchAll(/'([a-z][a-z0-9-]+-(?:outline|circle))'/g)) used.add(m[1]);
  }
  const missing=[...used].filter(n=>!cases.has(normalize(n)));
  assert.deepEqual(missing,[],'fallback ikonok: '+missing.join(', '));
});
test('közösségi logók gyári színekkel és formával',()=>{
  for(const c of ['#4285F4','#EA4335','#FBBC05','#34A853']) assert.ok(icons.includes(c),c);
  assert.ok(icons.includes('#0866FF'),'Facebook Blue kör');
  assert.match(icons,/logo-facebook[\s\S]*?fill="#FFFFFF"/);
  assert.match(icons,/logo-apple/);
  const index=fs.readFileSync('index.tsx','utf8');
  for(const c of ['#4285F4','#EA4335','#FBBC05','#34A853']) assert.ok(index.includes(c),c);
});
test('alsó navigáció egyedi ikonjai és OWNER jelvény',()=>{
  const nav=fs.readFileSync('components/PrimaryNav.tsx','utf8');
  for(const i of ['home','compass','plus','play','profile']) assert.ok(nav.includes(`icon: '${i}'`),i);
  const badge=fs.readFileSync('components/OwnerBadge.tsx','utf8');
  assert.match(badge,/role !== 'owner'/);
  assert.match(badge,/pointerEvents="none"/);
});
test('nincs emoji ikon a booster- és VORQI-menüben',()=>{
  assert.doesNotMatch(fs.readFileSync('games.tsx','utf8'),/icon: '[^\x00-\x7F]/);
  assert.doesNotMatch(fs.readFileSync('vorqi.tsx','utf8'),/fontSize: 19 \}\}>[^\x00-\x7F]/);
});
