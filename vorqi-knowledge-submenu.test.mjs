import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
const s=fs.readFileSync(new URL('./vorqi-owner.tsx',import.meta.url),'utf8');
test('approved knowledge collapsed submenu',()=>{assert.match(s,/Jóváhagyott tudásbázis \(\$\{VORQI_APPROVED_KNOWLEDGE\.length\}\)/);assert.match(s,/showKnowledge \? VORQI_APPROVED_KNOWLEDGE\.map/);assert.match(s,/openKnowledgeId/);assert.doesNotMatch(s,/Tudásbázis · jóváhagyott · csak OWNER/);});
test('safe area wrapper',()=>{assert.match(s,/paddingTop: topPad/);assert.match(s,/Math\.max\(insets\.bottom, 64\) \+ 120/);});
