import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { proposalReviewId, proposalReviewMessageRow, sendProposalForReview, applyVeyraDecisions } from './lib/vorqiVeyraBridge.js';
import { collectOpenWebKnowledge, VORQI_LEARNING_GOALS } from './lib/vorqiSelfLearn.js';

const pending = { title: 'Tudásjavaslat (szabad web): Expo Update - Expo documentation', kind: 'knowledge', status: 'pending_owner_and_veyra', goalLabel: 'Fejlesztési javaslat', sourceUrl: 'https://docs.expo.dev/eas-update/introduction/', createdAt: '2026-12-30T04:58:00.000Z', detail: 'Forrás: Expo (https://docs.expo.dev/eas-update/introduction/) Kivonat: OTA frissítés' };
const row = proposalReviewMessageRow('owner-1', pending);
assert.equal(row.direction, 'akos_to_veyra');
assert.equal(row.status, 'pending');
assert.match(row.body, /^\[VORQI-JAVASLAT-ELLENORZES\]/);
assert.match(row.body, new RegExp(proposalReviewId(pending)));
assert.match(row.body, /Expo Update/);
assert.equal(proposalReviewMessageRow('owner-1', { ...pending, status: 'approved_by_veyra' }), null);
assert.equal(proposalReviewId(pending), proposalReviewId({ ...pending }));

let inserted = null;
const fakeOk = { from: (t) => ({ insert: (r) => { inserted = { t, r }; return { select: () => ({ single: async () => ({ data: { id: 'm1' }, error: null }) }) }; } }) };
const sent = await sendProposalForReview(fakeOk, 'owner-1', pending);
assert.equal(sent.ok, true);
assert.equal(inserted.t, 'veyra_bridge_messages');

const rejected = { ...pending, title: 'Marketing oldal', sourceUrl: 'https://example.com/pricing', createdAt: '2026-12-30T05:00:00.000Z' };
const decisions = [
  { proposal_title: pending.title, decision: 'approved', decided_by: 'veyra', reason: 'Javaslat-azonosító: ' + proposalReviewId(pending) + ' | Indok: hiteles Expo forrás', created_at: '2026-12-30T05:10:00.000Z' },
  { proposal_title: rejected.title, decision: 'rejected', decided_by: 'veyra', reason: 'Javaslat-azonosító: ' + proposalReviewId(rejected) + ' | Indok: marketing', created_at: '2026-12-30T05:11:00.000Z' },
  { proposal_title: 'Más', decision: 'approved', decided_by: 'akos', reason: '', created_at: '2026-12-30T05:12:00.000Z' },
];
const applied = applyVeyraDecisions([pending, rejected], decisions);
assert.equal(applied.applied, 2);
assert.equal(applied.proposals[0].status, 'approved_by_veyra');
assert.equal(applied.proposals[1].status, 'rejected_by_veyra');
assert.equal(applyVeyraDecisions(applied.proposals, decisions).applied, 0);

// HTTP 400 forrás: kihagyott, nem hiba, következő forrásból javaslat születik.
const moderation = VORQI_LEARNING_GOALS.find(g => g.id === 'moderation');
const fetchFn = async (url) => {
  const u = String(url);
  if (u.includes('duckduckgo')) return { ok: true, status: 200, url: u, headers: { get: () => 'text/html' }, text: async () => '<a class="result__a" href="https://example.com/rossz">Rossz forrás</a><a class="result__a" href="https://www.eff.org/issues/free-speech">EFF Free Speech</a>' };
  if (u.includes('example.com')) return { ok: false, status: 400, url: u, headers: { get: () => 'text/html' }, text: async () => 'Bad Request' };
  return { ok: true, status: 200, url: u, headers: { get: () => 'text/html' }, text: async () => '<html><body>Content moderation transparency appeal community policy report moderator guidelines for platforms with notice and appeal process.</body></html>' };
};
const r = await collectOpenWebKnowledge({ fetchFn, goals: [moderation], existingProposals: [], maxPerGoal: 2, maxTotal: 2, searchDelayMs: 0 });
assert.equal(r.errors.length, 0);
assert.ok(r.skipped.some(x => /HTTP 400/.test(x.reason)));
assert.ok(r.proposals.length >= 1);
// Nyitott panelben is frissüljön a döntés: 15 mp polling autoReviewSync-re.
const ownerSrc = readFileSync(new URL('./vorqi-owner.tsx', import.meta.url), 'utf8');
assert.match(ownerSrc, /setInterval\(poll, 15000\)/);
assert.match(ownerSrc, /autoReviewSync\(proposalsRef\.current, ownerId\)/);
console.log('vorqi-auto-review: zöld');

// Dedupe v8: újragyűjtött javaslat (más createdAt, előtag nélküli híd-cím)
// is megkapja a korábbi Veyra-döntést, nem marad függőben.
const recollected = { title: 'Tudásjavaslat (szabad web): How to Create a Content Moderation Policy That Works', kind: 'knowledge', status: 'pending_owner_and_veyra', sourceUrl: 'https://getstream.io/blog/content-moderation-policy/', createdAt: '2026-12-30T09:15:00.000Z', detail: 'Forrás: Stream (https://getstream.io/blog/content-moderation-policy/)' };
assert.equal(proposalReviewId(recollected), proposalReviewId({ ...recollected, createdAt: '2026-12-30T05:00:00.000Z' }), 'stabil azonosító időpont nélkül');
const oldDecision = [{ proposal_title: 'How to Create a Content Moderation Policy That Works', decision: 'rejected', decided_by: 'veyra', reason: 'Javaslat-azonosító: vorqi-regi | Forrás: https://getstream.io/ | Indok: kereskedelmi forrás', created_at: '2026-12-30T06:07:00.000Z' }];
const reapplied = applyVeyraDecisions([recollected], oldDecision);
assert.equal(reapplied.applied, 1);
assert.equal(reapplied.proposals[0].status, 'rejected_by_veyra');
console.log('vorqi-dedupe-v8: zöld');
