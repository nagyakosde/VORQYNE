import test from 'node:test'; import assert from 'node:assert/strict';
import { classifyProposalRisk, veyraDutyPreReview, appendDutyLog, VEYRA_DUTY_LIMIT } from './lib/vorqiVeyraDuty.js';
test('alacsony kockázatú tudás előellenőrizhető, naplózva', () => {
  const r = veyraDutyPreReview([{ title: 'Tudásjavaslat: Expo', kind: 'knowledge', status: 'pending_owner_and_veyra', sourceUrl: 'https://docs.expo.dev/', detail: 'Frissítési tudás' }]);
  assert.equal(r.preChecked, 1); assert.equal(r.escalated, 0);
  assert.equal(r.proposals[0].veyraDutyStatus, 'veyra_eloeellenorizve_alacsony_kockazat');
  assert.equal(r.log.length, 1); assert.ok(r.note.includes('nem végleges jóváhagyás'));
});
test('kritikus kód/tiltás/pénz/jogi/karantén Ákosé marad', () => {
  const cases = [
    { title: 'Kód', kind: 'knowledge', status: 'pending_owner_and_veyra', sourceUrl: 'https://example.org', code: 'x=1' },
    { title: 'Tiltás javaslat', kind: 'moderation', status: 'pending_owner_and_veyra', sourceUrl: 'https://example.org' },
    { title: 'Árváltozás pénz', kind: 'knowledge', status: 'pending_owner_and_veyra', sourceUrl: 'https://example.org', detail: 'coin ár változás' },
    { title: 'Gyanús', kind: 'knowledge', status: 'quarantined', sourceUrl: 'https://example.org' },
  ];
  for (const c of cases) assert.equal(classifyProposalRisk(c).risk, 'critical', c.title);
  const r = veyraDutyPreReview(cases);
  assert.equal(r.preChecked, 0); assert.equal(r.escalated, 4);
  assert.ok(r.proposals.every(x => x.veyraDutyStatus === 'akos_jovahagyas_kell_kritikus'));
});
test('őszinte korlát és napló korlát', () => {
  assert.ok(VEYRA_DUTY_LIMIT.includes('nem valódi 24 órás'));
  assert.equal(appendDutyLog(Array(90).fill({}), Array(20).fill({})).length, 100);
  const again = veyraDutyPreReview([{ title: 'x', kind: 'knowledge', status: 'pending_owner_and_veyra', sourceUrl: 'https://example.org', veyraDutyStatus: 'veyra_eloeellenorizve_alacsony_kockazat' }]);
  assert.equal(again.log.length, 0, 'már előellenőrzött nem naplózódik újra');
});
