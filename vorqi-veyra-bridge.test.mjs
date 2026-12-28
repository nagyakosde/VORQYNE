import test from 'node:test'; import assert from 'node:assert/strict';
import { bridgeMessageRow, bridgeApprovalRow, bridgeStatusRow, syncVeyraBridge, VEYRA_BRIDGE_LIMIT } from './lib/vorqiVeyraBridge.js';
test('híd sorok OWNER-hez kötve, secret nélkül', () => {
  assert.equal(bridgeMessageRow('u1', ' Szia ').direction, 'akos_to_veyra');
  assert.equal(bridgeMessageRow('', 'x'), null);
  assert.equal(bridgeApprovalRow('u1', { title: 'T', action: 'akos_jovahagyas_fotelbol' }).decision, 'approved');
  assert.equal(bridgeStatusRow('u1', null).owner_id, 'u1');
  assert.ok(VEYRA_BRIDGE_LIMIT.includes('híd aktív'));
});
test('szinkron mock klienssel, hiba őszinte', async () => {
  const okClient = { from: () => ({ insert: async () => ({ error: null }), upsert: async () => ({ error: null }) }) };
  const r = await syncVeyraBridge(okClient, { ownerId: 'u1', messages: [{ text: 'hi' }], dutyLog: [], watch: null });
  assert.equal(r.ok, true);
  const badClient = { from: () => ({ insert: async () => ({ error: new Error('relation does not exist') }), upsert: async () => ({ error: null }) }) };
  const r2 = await syncVeyraBridge(badClient, { ownerId: 'u1', messages: [{ text: 'hi' }] });
  assert.equal(r2.ok, false); assert.ok(r2.error.includes('nincs aktiválva'));
});
import { sendBridgeMessage, fetchBridgeMessages, mergeBridgeMessages } from './lib/vorqiVeyraBridge.js';
test('kétirányú híd: küldés, válasz olvasás, összefésülés duplikáció nélkül', async () => {
  const client = { from: () => ({
    insert: () => ({ select: () => ({ single: async () => ({ data: { id: 'r1', created_at: '2026-12-28T22:30:00Z' }, error: null }) }) }),
    select: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: [
      { id: 'r1', direction: 'akos_to_veyra', body: 'Szia', status: 'answered', created_at: '2026-12-28T22:30:00Z' },
      { id: 'r2', direction: 'veyra_to_akos', body: 'Szia Ákos, látom!', status: 'pending', created_at: '2026-12-28T22:35:00Z' },
    ], error: null }) }) }) }),
  }) };
  const sent = await sendBridgeMessage(client, 'u1', 'Szia');
  assert.equal(sent.ok, true); assert.equal(sent.id, 'r1');
  const fetched = await fetchBridgeMessages(client, 'u1');
  assert.equal(fetched.ok, true); assert.equal(fetched.messages.length, 2);
  const merged = mergeBridgeMessages([{ id: 'local1', from: 'Ákos', text: 'Szia', at: '2026-12-28T22:30:00Z', status: 'küldésre vár' }], fetched.messages);
  assert.equal(merged.length, 2);
  assert.equal(merged[1].from, 'Veyra');
  assert.equal(mergeBridgeMessages(merged, fetched.messages).length, 2);
});
