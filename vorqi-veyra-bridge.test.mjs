import test from 'node:test'; import assert from 'node:assert/strict';
import { bridgeMessageRow, bridgeApprovalRow, bridgeStatusRow, syncVeyraBridge, VEYRA_BRIDGE_LIMIT } from './lib/vorqiVeyraBridge.js';
test('híd sorok OWNER-hez kötve, secret nélkül', () => {
  assert.equal(bridgeMessageRow('u1', ' Szia ').direction, 'akos_to_veyra');
  assert.equal(bridgeMessageRow('', 'x'), null);
  assert.equal(bridgeApprovalRow('u1', { title: 'T', action: 'akos_jovahagyas_fotelbol' }).decision, 'approved');
  assert.equal(bridgeStatusRow('u1', null).owner_id, 'u1');
  assert.ok(VEYRA_BRIDGE_LIMIT.includes('csak Ákos külön engedélyével'));
});
test('szinkron mock klienssel, hiba őszinte', async () => {
  const okClient = { from: () => ({ insert: async () => ({ error: null }), upsert: async () => ({ error: null }) }) };
  const r = await syncVeyraBridge(okClient, { ownerId: 'u1', messages: [{ text: 'hi' }], dutyLog: [], watch: null });
  assert.equal(r.ok, true);
  const badClient = { from: () => ({ insert: async () => ({ error: new Error('relation does not exist') }), upsert: async () => ({ error: null }) }) };
  const r2 = await syncVeyraBridge(badClient, { ownerId: 'u1', messages: [{ text: 'hi' }] });
  assert.equal(r2.ok, false); assert.ok(r2.error.includes('nincs aktiválva'));
});
