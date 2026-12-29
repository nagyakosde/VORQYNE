import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Ákos 2026-12-29: gomb/menü/ikon minden módban grafit-gyöngy-arany-jégkék,
// rózsaszín/lila dominancia nélkül. Artwork/logó/keret-adat érintetlen.
const skip = f => /Artwork|Part/.test(f) || ['Brand.tsx','StartupScreen.tsx','components/VorqiAvatar.tsx'].includes(f);
function walk(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?(e.name==='node_modules'?[]:walk(path.join(d,e.name))):[path.join(d,e.name)]);}
function hueSat(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;if(mx===mn)return[0,0];const d=mx-mn,s=l>0.5?d/(2-mx-mn):d/(mx+mn);let h=mx===r?((g-b)/d+(g<b?6:0)):mx===g?(b-r)/d+2:(r-g)/d+4;return[h*60,s];}
test('no hard-coded pink/purple UI colours outside artwork',()=>{
  const bad=[];
  for(const f of walk('.').filter(f=>/\.(tsx|ts)$/.test(f)&&!skip(f)&&!/\.test\./.test(f))){
    fs.readFileSync(f,'utf8').split('\n').forEach((line,i)=>{
      if(f==='frames.tsx'&&i<30)return; // keret artwork-adat
      for(const m of line.matchAll(/#([0-9a-fA-F]{6})\b/g)){
        const [h,s]=hueSat(parseInt(m[1].slice(0,2),16),parseInt(m[1].slice(2,4),16),parseInt(m[1].slice(4,6),16));
        if(h>=248&&h<=345&&s>0.28&&m[1].toUpperCase()!=='030008')bad.push(`${f}:${i+1} #${m[1]}`);
      }
      for(const m of line.matchAll(/rgba\((\d+),\s*(\d+),\s*(\d+),/g)){
        const [h,s]=hueSat(+m[1],+m[2],+m[3]);
        if(h>=248&&h<=345&&s>0.28)bad.push(`${f}:${i+1} rgba(${m[1]},${m[2]},${m[3]})`);
      }
    });
  }
  assert.deepEqual(bad,[]);
});
