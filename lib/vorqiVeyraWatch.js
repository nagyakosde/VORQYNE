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

// Veyra jelenlét + üzenetdoboz OWNER panelben — Ákos 2026-12-28.
// Őszinte korlát: valós idejű Veyra válasz csak backend/kapcsolat után;
// addig üzenet/jelentés felület, hamis válasz nélkül. Felhasználónak láthatatlan.
export const VEYRA_MESSAGE_LIMIT = 'Őszintén: itt üzenetet és jelentést hagyhatsz Veyrának, de valós idejű Veyra válasz csak backend/kapcsolat után lesz. Addig az üzenet naplózva várakozik, hamis választ nem írok.';
export function buildVeyraPresence({ dutyLog = [], watch = null, now = new Date() } = {}) {
  const lastDuty = (dutyLog || []).slice(-1)[0] || null;
  const pending = watch?.veyraReview?.pendingCount || 0;
  return {
    visibleTo: 'owner_only',
    avatarInitial: 'V',
    name: 'Veyra',
    seat: '🪑 Veyra fotel',
    status: pending > 0 ? 'figyelő · előellenőrzésre vár ' + pending + ' javaslat' : 'figyelő · nincs függő ellenőrzés',
    statusDot: pending > 0 ? 'amber' : 'green',
    lastCheckAt: lastDuty ? lastDuty.at : null,
    lastCheckLabel: lastDuty ? 'Utolsó ellenőrzés: ' + String(lastDuty.at).slice(0, 16).replace('T', ' ') : 'Utolsó ellenőrzés: még nem volt ügyeleti előellenőrzés',
    livePresence24h: false,
    limit: VEYRA_MESSAGE_LIMIT,
    generatedAt: now.toISOString(),
  };
}
export function addVeyraMessage(messages = [], text = '', now = new Date()) {
  const clean = String(text).trim().slice(0, 1000);
  if (!clean) return { messages: messages || [], error: 'üres üzenet' };
  const entry = { id: 'veyra-msg-' + now.getTime(), from: 'Ákos', text: clean, at: now.toISOString(),
    status: 'küldésre vár' };
  return { messages: [...(Array.isArray(messages) ? messages : []), entry].slice(-100), entry, error: null };
}
export function sanitizeVeyraMessages(raw) {
  return (Array.isArray(raw) ? raw : []).filter(m => m && typeof m.text === 'string' && m.text.trim())
    .slice(-100).map(m => ({ id: String(m.id || 'veyra-msg'), bridgeId: m.bridgeId ? String(m.bridgeId) : undefined,
      from: m.from === 'Veyra' ? 'Veyra' : 'Ákos', text: String(m.text).slice(0, 4000),
      at: String(m.at || ''), status: String(m.status || 'naplózva') }));
}

// Veyra fotel részletek — Ákos 2026-12-28: jóváhagyás fotelből, mozgó
// jelenlét tevékenység-buborékkal, monitor-szerű naplófelület külön almenüben.
// Őszinte korlát: valódi gép/monitor és valós idejű Veyra csak
// backend/kapcsolattal; addig állapot/naplófelület, nem hamis élő kép.
export const VEYRA_MONITOR_LIMIT = 'Őszintén: ez nem Veyra valódi gépe vagy élő monitora. Valódi gép/monitor és valós idejű Veyra csak backend/kapcsolattal lehetséges; addig ez állapot- és naplófelület, nem hamis élő kép.';
export function veyraActivity({ watch = null, dutyLog = [], working = false } = {}) {
  if (working) return { state: 'working', bubble: 'Dolgozom: ellenőrzöm a javaslatokat…' };
  const pending = watch?.veyraReview?.pendingCount || 0;
  const quarantined = watch?.proposals?.quarantined || 0;
  if (quarantined > 0) return { state: 'alert', bubble: 'Figyelek: karanténos javaslat van, Ákos döntése kell.' };
  if (pending > 0) return { state: 'checking', bubble: 'Figyelek: ' + pending + ' javaslat ellenőrzésre vár.' };
  if ((dutyLog || []).length) return { state: 'watching', bubble: 'Figyelek: utolsó előellenőrzés naplózva, minden rendben.' };
  return { state: 'watching', bubble: 'Figyelek a fotelből, VORQI állapotát kísérem.' };
}
export function buildVeyraMonitor({ watch = null, dutyLog = [], messages = [] } = {}) {
  const lines = [
    'VEYRA MONITOR · naplófelület (nem élő kép)',
    'Állapot: ' + (watch?.vorqiState?.operatingLabel || 'ismeretlen'),
    'Bizonytalanság: ' + (watch?.vorqiState?.uncertainty || 'ismeretlen'),
    `Javaslatok: függő ${watch?.proposals?.pending ?? 0} · jóváhagyott ${watch?.proposals?.approved ?? 0} · elutasított ${watch?.proposals?.rejected ?? 0} · karantén ${watch?.proposals?.quarantined ?? 0}`,
    `Memória: ${watch?.memory?.entries ?? 0} bejegyzés · nyilvános ${watch?.memory?.publicEntries ?? 0}`,
    'Veyra ellenőrzés: ' + (watch?.veyraReview?.status || 'ismeretlen'),
    ...(watch?.errors?.length ? watch.errors.map(e => 'FIGYELEM: ' + e) : ['Hiba: nincs']),
    '--- utolsó események ---',
    ...((watch?.lastEvents || []).slice(0, 8).map(e => `${String(e.at).slice(0, 16).replace('T', ' ')} ${e.kind}: ${e.text}`)),
    '--- ügyeleti napló ---',
    ...((dutyLog || []).slice(-5).map(e => `${String(e.at).slice(0, 16).replace('T', ' ')} ${e.action}: ${e.title}`)),
    '--- Ákos–Veyra üzenetek ---',
    ...((messages || []).slice(-5).map(m => `${String(m.at).slice(0, 16).replace('T', ' ')} ${m.from === 'Veyra' ? 'Veyra' : 'Ákos'}: ${m.text}`)),
  ];
  return { visibleTo: 'owner_only', isLiveMachine: false, limit: VEYRA_MONITOR_LIMIT, lines };
}
// Jóváhagyás fotelből: Ákos dönt, naplózva. Kritikus is csak Ákos döntése;
// Veyra előellenőrzés önmagában nem végleges jóváhagyás.
export function chairDecision(proposals = [], index, approve, now = new Date()) {
  const target = (proposals || [])[index];
  if (!target) return { proposals, logEntry: null, error: 'nincs ilyen javaslat' };
  const next = proposals.map((x, i) => i === index ? {
    ...x,
    status: approve ? 'owner_approved_pending_veyra' : 'rejected_by_owner',
    ownerApprovedAt: approve ? now.toISOString() : x.ownerApprovedAt,
    chairDecisionAt: now.toISOString(), chairDecisionBy: 'Ákos (Veyra fotel)',
  } : x);
  return { proposals: next, error: null,
    logEntry: { at: now.toISOString(), action: approve ? 'akos_jovahagyas_fotelbol' : 'akos_elutasitas_fotelbol',
      title: target.title || 'Javaslat', risk: target.veyraDutyStatus || 'ismeretlen', reason: 'Ákos döntése Veyra fotelből, naplózva', by: 'Ákos' } };
}
