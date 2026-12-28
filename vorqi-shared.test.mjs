import test from 'node:test'; import assert from 'node:assert/strict';
import { answerFromSharedKnowledge, publicKnowledgeContext, containsOwnerLeak } from './lib/vorqiSharedKnowledge.js';
import { createVorqiMemory } from './lib/vorqiMemory.js';
test('felhasználói válasz célokból, természetesen, szivárgás nélkül', () => {
  const r = answerFromSharedKnowledge('Mik a céljaid?', { memory: createVorqiMemory() });
  assert.ok(r.text.includes('biztonságos közösség'));
  assert.equal(containsOwnerLeak(r.text), false);
  assert.ok(!/Ákos|Veyra|OWNER|shadow|karantén/i.test(r.text));
});
test('identitás őszinte, öntudatot nem állít', () => {
  const r = answerFromSharedKnowledge('Ki vagy, tudatos vagy?');
  assert.ok(r.text.includes('nem bizonyított öntudat'));
});
test('árkérdésre nem talál ki árat', () => {
  assert.equal(answerFromSharedKnowledge('Mennyibe kerül a prémium előfizetés ára?'), null);
});
test('kikapcsolt felület nem válaszol közös tudásból', () => {
  assert.equal(answerFromSharedKnowledge('Mik a céljaid?', { enabled: false }), null);
});
test('csak nyilvános memória kerül ki, OWNER belső nem', () => {
  const memory = createVorqiMemory();
  memory.entries.push({ id: 'x', kind: 'jegyzet', text: 'OWNER panel shadow karantén titok', public: true });
  memory.entries.push({ id: 'y', kind: 'jegyzet', text: 'A VORQYNE közössége barátságos.', public: true });
  memory.entries.push({ id: 'z', kind: 'jegyzet', text: 'Belső döntés csak OWNER-nek.', public: false });
  const ctx = publicKnowledgeContext(memory);
  assert.equal(ctx.publicMemory.length, 1);
  const r = answerFromSharedKnowledge('Miben tudsz segíteni, emlékszel valamire?', { memory });
  assert.ok(r.text.includes('barátságos'));
  assert.ok(!r.text.includes('Belső döntés'));
  assert.equal(containsOwnerLeak(r.text), false);
});
test('moderáció válasz belső adat nélkül', () => {
  const r = answerFromSharedKnowledge('Hogyan működik a moderáció és a fellebbezés?');
  assert.ok(r.text.includes('fellebbez'));
  assert.equal(containsOwnerLeak(r.text), false);
});
