import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
const s = fs.readFileSync(new URL('./vorqi-owner.tsx', import.meta.url), 'utf8');

test('csak egy jóváhagyott almenü van, duplikált lista nincs', () => {
  assert.equal((s.match(/Jóváhagyott javaslatok · tudásbázis/g) || []).length, 1);
  assert.doesNotMatch(s, /Jóváhagyott napló/);
  assert.doesNotMatch(s, /Jóváhagyott tudásbázis \(/);
  assert.doesNotMatch(s, /Naplózott javaslatok · tudásbázis/);
  assert.doesNotMatch(s, /showKnowledge|openKnowledgeId/);
  assert.equal((s.match(/approvedEntries\.map\(renderApprovedEntry\)/g) || []).length, 1);
  assert.doesNotMatch(s, /approvedLog\.map\(renderFile\)/);
});

test('tudásbázis és javaslatfájl egy kártyán egyesül, párosítás duplikáció nélkül', () => {
  assert.match(s, /const usedApproved = new Set<number>\(\)/);
  assert.match(s, /normTitle\(x\.title\) === normTitle\(k\.title\)/);
  assert.match(s, /String\(x\.detail \|\| ''\)\.includes\(k\.sourceUrl\)/);
  assert.match(s, /approvedLog\.filter\(\(\{ i \}: any\) => !usedApproved\.has\(i\)\)/);
  assert.match(s, /knowledge\.summary/);
  assert.match(s, /proposalFile\(x\)/);
});

test('elutasított napló külön piros X-szel megmarad', () => {
  assert.match(s, /✕ Elutasított napló \(\$\{rejectedLog\.length\}\)/);
  assert.match(s, /rejectedLog\.map\(renderFile\)/);
  assert.match(s, /color: '#FF3B5C', fontSize: 30/);
});

test('safe area wrapper megmarad', () => {
  assert.match(s, /paddingTop: topPad/);
  assert.match(s, /Math\.max\(insets\.bottom, 64\) \+ 120/);
});
