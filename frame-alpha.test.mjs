import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
function premB64(name){
  let b64='';
  for(let i=1;i<=8;i++){
    const m=read(`components/frame8/${name}Part${i}.ts`).match(/='([^']+)';/);
    assert.ok(m,`${name}Part${i} megvan`); b64+=m[1];
  }
  return Buffer.from(b64,'base64');
}
test('Lángörvény + Jégkristály: animált WebP átlátszó háttérrel, külön artwork',()=>{
  const lang=premB64('Prem1'), ice=premB64('Prem2');
  for(const buf of [lang,ice]){
    assert.equal(buf.toString('ascii',0,4),'RIFF');
    const anim=buf.indexOf('ANIM'); assert.ok(anim>0);
    assert.deepEqual([...buf.subarray(anim+8,anim+12)],[0,0,0,0]);
    let frames=0,at=0; while((at=buf.indexOf('ANMF',at))!==-1){frames++;at+=4;}
    assert.equal(frames,100);
  }
  assert.notEqual(lang.toString('base64').slice(0,2000),ice.toString('base64').slice(0,2000));
});
test('Mind 8 keret külön, lista olvasható témában',()=>{
  const idx=read('components/frame8/index.ts');
  for(const id of ['basic1','basic2','mid1','mid2','adv1','adv2','prem1','prem2'])
    assert.match(idx,new RegExp(id+':'));
  const frames=read('frames.tsx');
  assert.match(frames,/frameArtworkFor\(f\.id\)/);
  assert.match(frames,/backgroundColor:C\.panel/);
  assert.doesNotMatch(frames,/backgroundColor:'#120E24'/);
  assert.match(read('components/AvatarWithFrame.tsx'),/frameArtworkFor\(frameId\)/);
});
