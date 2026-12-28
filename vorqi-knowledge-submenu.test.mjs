import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
const s=fs.readFileSync(new URL('./vorqi-owner.tsx',import.meta.url),'utf8');
test('approved knowledge merged single submenu',()=>{assert.match(s,/Jóváhagyott javaslatok · tudásbázis \(\$\{approvedEntries\.length\}\)/);assert.match(s,/approvedEntries\.map\(renderApprovedEntry\)/);assert.doesNotMatch(s,/Jóváhagyott napló/);assert.doesNotMatch(s,/Jóváhagyott tudásbázis \(/);assert.doesNotMatch(s,/showKnowledge|openKnowledgeId/);assert.doesNotMatch(s,/Tudásbázis · jóváhagyott · csak OWNER/);});
test('safe area wrapper',()=>{assert.match(s,/paddingTop: topPad/);assert.match(s,/Math\.max\(insets\.bottom, 64\) \+ 120/);});
