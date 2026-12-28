// Veyra figyelő felület ("fotel") OWNER panelben — Ákos 2026-12-28.
// Őszinte korlát: ez NEM szó szerint 24 órás élő jelenlét az appban.
// Naplózott figyelés + ellenőrzési pontok: Veyra innen látja VORQI állapotát,
// memóriáját/céljait, javaslatait, karantént, hibákat és utolsó eseményeket,
// és Ákosnak információt ad. Csak OWNER látja.
export const VEYRA_WATCH_LIMIT = 'Őszintén: ez nem szó szerint 24 órás élő jelenlét az appban, hanem naplózott figyelés és ellenőrzési pontok. Veyra akkor ellenőriz, amikor Ákos továbbítja a javaslatot vagy ellenőrzést kér.';
export function buildVeyraWatch({ selfModel = null, memory = null, proposals = [], continuity = null, chat = [], learnMsg = '', sharedEnabled = true, now = new Date() } = {}) {
  const list = Array.isArray(proposals) ? proposals : [];
  const pending = list.filter(x => !String(x.status || '').includes('approved') && !String(x.status || '').includes('rejected') && x.status !== 'quarantined');
  const quarantined = list.filter(x => x.status === 'quarantined');
  const approved = list.filter(x => String(x.status || '').includes('approved'));
  const rejected = list.filter(x => String(x.status || '').includes('rejected'));
  const pendingVeyra = list.filter(x => x.status === 'owner_approved_pending_veyra' || (x.status === 'pending_owner_and_veyra' && !x.veyraReviewedAt));
  const errors = [];
  if (learnMsg && /hiba/i.test(learnMsg)) errors.push(learnMsg);
  for (const q of quarantined) errors.push('Karantén: ' + (q.title || 'javaslat'));
  const events = [];
  for (const x of list) if (x.createdAt) events.push({ at: x.createdAt, kind: 'javaslat', text: (x.title || 'Javaslat') + ' · ' + (x.status || '') });
  for (const e of continuity?.reflectionJournal || []) events.push({ at: e.at, kind: 'önreflexió', text: String(e.text || '').slice(0, 160) });
  for (const c of chat || []) if (c.at) events.push({ at: c.at, kind: 'OWNER chat', text: c.from + ': ' + String(c.text || '').slice(0, 160) });
  for (const e of memory?.entries || []) if (e.createdAt) events.push({ at: e.createdAt, kind: 'memória', text: String(e.text || '').slice(0, 160) });
  events.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return {
    limit: VEYRA_WATCH_LIMIT,
    visibleTo: 'owner_only',
    livePresence24h: false,
    vorqiState: selfModel ? selfModel.internalState : null,
    identity: selfModel ? selfModel.identity : null,
    memory: { entries: (memory?.entries || []).length, publicEntries: (memory?.entries || []).filter(e => e.public === true).length,
      goals: (memory?.goals || []).map(g => ({ id: g.id, enabled: g.enabled !== false, note: g.note || '' })) },
    proposals: { pending: pending.length, approved: approved.length, rejected: rejected.length, quarantined: quarantined.length,
      quarantineTitles: quarantined.map(x => x.title || 'Javaslat') },
    errors,
    lastEvents: events.slice(0, 10),
    veyraReview: {
      pendingCount: pendingVeyra.length,
      status: pendingVeyra.length ? pendingVeyra.length + ' javaslat vár Veyra ellenőrzésre (Ákos továbbítja)' : 'nincs Veyra ellenőrzésre váró javaslat',
      sharedKnowledgeEnabled: sharedEnabled,
    },
    generatedAt: now.toISOString(),
  };
}
export function veyraWatchSummary(watch) {
  if (!watch) return 'Veyra figyelő: nincs adat.';
  const p = watch.proposals;
  return [
    'Veyra figyelő jelentés Ákosnak:',
    `Javaslatok: ${p.pending} kezelésre vár, ${p.approved} jóváhagyott, ${p.rejected} elutasított, ${p.quarantined} karantén.`,
    `Memória: ${watch.memory.entries} bejegyzés (${watch.memory.publicEntries} nyilvános).`,
    `Veyra ellenőrzés: ${watch.veyraReview.status}.`,
    watch.errors.length ? 'Hibák/figyelmeztetések: ' + watch.errors.join('; ') : 'Hiba nem látszik.',
    watch.limit,
  ].join('\n');
}
