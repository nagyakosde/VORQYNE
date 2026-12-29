import assert from 'node:assert';
import { proposalApprovalRow, sendBridgeApproval } from './lib/vorqiVeyraBridge.js';

const proposal = { title: 'DSA kiskorúvédelem', kind: 'knowledge', createdAt: '2026-12-29T19:54:00.000Z',
  detail: 'Forrás: https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors Kivonat: guidelines' };
const row = proposalApprovalRow('owner-1', proposal, true, new Date('2026-12-29T21:43:00.000Z'));
assert.equal(row.decision, 'approved');
assert.equal(row.proposal_title, 'DSA kiskorúvédelem');
assert.match(row.reason, /Forrás: https:\/\/digital-strategy\.ec\.europa\.eu/);
assert.match(row.reason, /Lekérdezve: 2026-12-29T19:54/);
assert.match(row.reason, /Döntés ideje: 2026-12-29T21:43/);
assert.equal(proposalApprovalRow('owner-1', proposal, false).decision, 'rejected');
assert.equal(proposalApprovalRow('', proposal, true), null);

let inserted = null;
const fakeOk = { from: (t) => ({ insert: async (r) => { inserted = { t, r }; return { error: null }; } }) };
const sent = await sendBridgeApproval(fakeOk, 'owner-1', proposal, true);
assert.equal(sent.ok, true);
assert.equal(inserted.t, 'veyra_bridge_approvals');
assert.equal(inserted.r.decision, 'approved');

const fakeErr = { from: () => ({ insert: async () => ({ error: { message: 'RLS tilt' } }) }) };
const failed = await sendBridgeApproval(fakeErr, 'owner-1', proposal, true);
assert.equal(failed.ok, false);
assert.match(failed.error, /RLS/);
console.log('vorqi-approval-sync: 3/3 zöld');
