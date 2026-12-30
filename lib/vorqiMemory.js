// VORQI memória és célok — Ákos 2026-12-28.
// VORQI minden javaslata célhoz kötődik; memória OWNER panelben látható és
// szerkeszthető alapokkal. Titok (jelszó/kulcs/token) memóriába nem kerülhet.
// Zárolt cél nem kapcsolható ki: kritikus hiba nélkül + Ákos/Veyra jóváhagyás.
export const VORQI_CORE_GOALS = Object.freeze([
  Object.freeze({ id: 'biztonsagos-moderacio', label: 'Biztonságos moderáció', description: 'Szabályzatsértés felismerése enyhe, állítható szigorúsággal, indoklással és fellebbezéssel; végleges tiltás csak OWNER döntéssel.', priority: 1, locked: false, keywords: ['moderation', 'moderáció', 'panasz', 'tiltás', 'szabályzat', 'appeal', 'report', 'policy', 'safety', 'biztonság'] }),
  Object.freeze({ id: 'fejlesztesi-javaslat', label: 'Fejlesztési javaslat', description: 'Hibák és fejlesztési lehetőségek jelzése írásos javaslatfájlban, kódélesítés csak Ákos + Veyra + zöld teszt után.', priority: 2, locked: false, keywords: ['fejlesztés', 'development', 'expo', 'react', 'github', 'javascript', 'performance', 'hiba', 'app'] }),
  Object.freeze({ id: '32-nyelv', label: '32 nyelv', description: 'Szókincs és felület mind a 32 európai nyelvre, ellenőrzött fordítással, ékezet nélkül és elütéssel is érthetően.', priority: 3, locked: false, keywords: ['language', 'nyelv', 'localization', 'lokalizáció', 'translation', 'fordítás', 'locale'] }),
  Object.freeze({ id: 'sajat-szerver-kivalas', label: 'Saját szerverre kiválás', description: 'Hosszú távon kiválás GitHub/Supabase-ről saját német szerverre, adatbázisra és buildre; ott lesz VORQI helye.', priority: 4, locked: false, keywords: ['szerver', 'server', 'supabase', 'database', 'adatbázis', 'gpu', 'hosting', 'kiválás'] }),
  Object.freeze({ id: 'felhasznaloi-segitseg', label: 'Felhasználói segítség', description: 'Természetes, magyarul is jól válaszoló segítség felhasználóknak, kitalált ár/feltétel nélkül.', priority: 5, locked: false, keywords: ['segítség', 'help', 'felhasználó', 'user', 'válasz', 'support', 'kérdés'] }),
  Object.freeze({ id: 'kritikus-hiba-nelkul', label: 'Kritikus hiba nélkül', description: 'VORQI nem okozhat kritikus hibát: nincs automata végleges tiltás, kódélesítés vagy visszafordíthatatlan művelet.', priority: 0, locked: true, keywords: ['kritikus', 'critical', 'biztonság', 'security', 'kockázat', 'risk'] }),
  Object.freeze({ id: 'akos-veyra-jovahagyas', label: 'Ákos jóváhagyás + Veyra ellenőrzés', description: 'Apphoz, tudásbázishoz és szankcióhoz csak Ákos jóváhagyása, Veyra ellenőrzése és zöld teszt után nyúlhat.', priority: 0, locked: true, keywords: ['jóváhagyás', 'approval', 'ellenőrzés', 'review', 'teszt', 'test'] }),
]);
export const VORQI_MEMORY_SEED = Object.freeze([
  Object.freeze({ kind: 'dontes', text: 'OWNER Ákos; VORQI képességei felhasználóknak láthatatlanok, háttérben működik.', goalId: 'biztonsagos-moderacio' }),
  Object.freeze({ kind: 'dontes', text: 'Alapból kikapcsolt, enyhe shadow mód: csak javasol, nem tilt és nem szankcionál.', goalId: 'kritikus-hiba-nelkul' }),
  Object.freeze({ kind: 'dontes', text: 'Beépítés csak Ákos jóváhagyása + Veyra ellenőrzése + zöld teszt után; beépítés gomb addig zárolva.', goalId: 'akos-veyra-jovahagyas' }),
  Object.freeze({ kind: 'tudas', text: 'Jóváhagyott tudásbázis: Expo, React Native, GitHub Actions, MDN JavaScript. Supabase javaslat karanténban, EUR-Lex elutasítva.', goalId: 'fejlesztesi-javaslat' }),
  Object.freeze({ kind: 'cel', text: 'Szókincs és felület mind a 32 európai nyelvre bővítendő, ellenőrzött fordítással.', goalId: '32-nyelv' }),
  Object.freeze({ kind: 'cel', text: 'Hosszú távon saját német szerver, adatbázis és build GitHub/Supabase helyett.', goalId: 'sajat-szerver-kivalas' }),
  Object.freeze({ kind: 'dontes', text: 'Szabad internetes gyűjtés csak kézi indítással, célokhoz kötve; találat csak javaslatfájl, gyanús tartalom karantén.', goalId: 'akos-veyra-jovahagyas' }),
]);
const SECRET_LIKE = /(jelsz[oó]|password|api[_ -]?key|secret|token|private[_ -]?key|seed phrase)/i;
const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
export function createVorqiMemory(now = new Date()) {
  return {
    version: 1,
    goals: VORQI_CORE_GOALS.map(g => ({ id: g.id, enabled: true, note: '' })),
    entries: VORQI_MEMORY_SEED.map((e, i) => ({ id: 'seed-' + i, kind: e.kind, text: e.text, goalId: e.goalId, source: 'seed', createdAt: now.toISOString() })),
    updatedAt: now.toISOString(),
  };
}
export function goalById(id) { return VORQI_CORE_GOALS.find(g => g.id === id) || null; }
export function isGoalEnabled(memory, goalId) {
  const core = goalById(goalId);
  if (!core) return false;
  if (core.locked) return true;
  const state = (memory?.goals || []).find(g => g.id === goalId);
  return state ? state.enabled !== false : true;
}
export function updateGoal(memory, goalId, patch = {}, now = new Date()) {
  const core = goalById(goalId);
  if (!core) return { memory, error: 'ismeretlen cél' };
  const goals = VORQI_CORE_GOALS.map(g => {
    const cur = (memory?.goals || []).find(x => x.id === g.id) || { id: g.id, enabled: true, note: '' };
    if (g.id !== goalId) return cur;
    return {
      id: g.id,
      enabled: g.locked ? true : (patch.enabled === undefined ? cur.enabled !== false : Boolean(patch.enabled)),
      note: patch.note === undefined ? String(cur.note || '') : String(patch.note).slice(0, 300),
    };
  });
  return { memory: { ...memory, version: 1, goals, entries: memory?.entries || [], updatedAt: now.toISOString() }, error: core.locked && patch.enabled === false ? 'zárolt cél nem kapcsolható ki' : null };
}
export function addMemoryEntry(memory, { kind = 'jegyzet', text = '', goalId = null, source = 'owner' } = {}, now = new Date()) {
  const clean = String(text).trim().slice(0, 500);
  if (!clean) return { memory, error: 'üres bejegyzés' };
  if (SECRET_LIKE.test(clean)) return { memory, error: 'titok nem kerülhet memóriába' };
  if (goalId && !goalById(goalId)) return { memory, error: 'ismeretlen cél' };
  const entries = Array.isArray(memory?.entries) ? memory.entries : [];
  if (entries.some(e => norm(e.text) === norm(clean))) return { memory, error: 'már szerepel a memóriában' };
  const entry = { id: 'mem-' + now.getTime(), kind: String(kind).slice(0, 30), text: clean, goalId: goalId || null, source, createdAt: now.toISOString() };
  return { memory: { ...memory, version: 1, goals: memory?.goals || createVorqiMemory(now).goals, entries: [...entries, entry].slice(-200), updatedAt: now.toISOString() }, entry, error: null };
}
export function removeMemoryEntry(memory, entryId, now = new Date()) {
  const entries = (memory?.entries || []).filter(e => e.id !== entryId);
  return { ...memory, version: 1, entries, updatedAt: now.toISOString() };
}
export function sanitizeVorqiMemory(raw, now = new Date()) {
  const base = createVorqiMemory(now);
  if (!raw || typeof raw !== 'object') return base;
  const goals = VORQI_CORE_GOALS.map(g => {
    const cur = (Array.isArray(raw.goals) ? raw.goals : []).find(x => x && x.id === g.id);
    return { id: g.id, enabled: g.locked ? true : (cur ? cur.enabled !== false : true), note: String(cur?.note || '').slice(0, 300) };
  });
  const seen = new Set(); const entries = [];
  for (const e of Array.isArray(raw.entries) ? raw.entries : []) {
    const text = String(e?.text || '').trim().slice(0, 500);
    if (!text || SECRET_LIKE.test(text) || seen.has(norm(text))) continue;
    seen.add(norm(text));
    entries.push({ id: String(e.id || 'mem-' + entries.length), kind: String(e.kind || 'jegyzet').slice(0, 30), text, goalId: goalById(e.goalId) ? e.goalId : null, source: String(e.source || 'owner').slice(0, 30), public: e.public === true, createdAt: String(e.createdAt || now.toISOString()) });
    if (entries.length >= 200) break;
  }
  return { version: 1, goals, entries: entries.length ? entries : base.entries, updatedAt: String(raw.updatedAt || now.toISOString()) };
}
export function matchGoalForText(text = '', memory = null) {
  const low = String(text).toLowerCase();
  let best = null; let bestScore = 0;
  for (const g of VORQI_CORE_GOALS) {
    if (memory && !isGoalEnabled(memory, g.id)) continue;
    const score = g.keywords.filter(k => low.includes(k)).length;
    if (score > bestScore) { best = g; bestScore = score; }
  }
  return bestScore > 0 ? best : null;
}
export function bindProposalToGoal(proposal = {}, memory = null) {
  const declared = proposal.goalId ? goalById(proposal.goalId) : null;
  const goal = declared || matchGoalForText([proposal.title, proposal.detail, proposal.goalLabel].filter(Boolean).join(' '), memory);
  const relevant = goal && memory ? (memory.entries || []).filter(e => e.goalId === goal.id).slice(-3).map(e => e.text) : [];
  return {
    ...proposal,
    goalId: goal ? goal.id : null,
    goalLabel: goal ? goal.label : null,
    goalBinding: goal ? 'célhoz kötve: ' + goal.label : 'célhoz nem kötött — Ákos döntése kell',
    memoryContext: relevant,
    detail: [proposal.detail || '', '', goal ? `Cél: ${goal.label} — ${goal.description}` : 'Cél: nincs egyértelmű cél, Ákos döntése kell.',
      relevant.length ? 'Kapcsolódó memória: ' + relevant.join(' | ') : 'Kapcsolódó memória: nincs.'].join('\n'),
  };
}
export function memorySummary(memory) {
  const goals = VORQI_CORE_GOALS.map(g => ({ id: g.id, label: g.label, locked: g.locked, enabled: isGoalEnabled(memory, g.id), note: (memory?.goals || []).find(x => x.id === g.id)?.note || '' }));
  return { goals, entryCount: (memory?.entries || []).length, enabledGoalCount: goals.filter(g => g.enabled).length };
}

// Hosszú távú memória látható, őszinte állapota OWNER panelnek (2026-12-30).
// Csak ténylegesen tárolt adat: jóváhagyott tudásbejegyzések, memória,
// célok, utolsó gyűjtés. Kitalált képesség/öntudat állítása tilos; a memória
// ezen az eszközön tárolódik, jóváhagyás nélkül nem bővül tudásbázissal.
export function longTermMemoryStatus({ memory = null, approvedKnowledge = [], proposals = [], lastCollectAt = null } = {}) {
  const entries = Array.isArray(memory?.entries) ? memory.entries : [];
  const knowledge = Array.isArray(approvedKnowledge) ? approvedKnowledge : [];
  const list = Array.isArray(proposals) ? proposals : [];
  const isApproved = (x) => String(x?.status || '').includes('approved');
  const isRejected = (x) => String(x?.status || '').includes('rejected') || x?.status === 'quarantined';
  const proposalTimes = list.map(x => Date.parse(x?.createdAt || '')).filter(Number.isFinite);
  const lastProposalAt = proposalTimes.length ? new Date(Math.max(...proposalTimes)).toISOString() : null;
  const goals = VORQI_CORE_GOALS.map(g => ({ id: g.id, label: g.label, locked: g.locked, enabled: isGoalEnabled(memory, g.id) }));
  return {
    approvedKnowledgeCount: knowledge.length,
    approvedKnowledgeTitles: knowledge.map(k => String(k?.title || k?.sourceLabel || 'ismeretlen')).filter(Boolean),
    memoryEntryCount: entries.length,
    publicEntryCount: entries.filter(e => e?.public === true).length,
    goals,
    enabledGoalCount: goals.filter(g => g.enabled).length,
    totalGoalCount: goals.length,
    pendingProposalCount: list.filter(x => !isApproved(x) && !isRejected(x)).length,
    quarantinedProposalCount: list.filter(x => x?.status === 'quarantined').length,
    lastCollectAt: lastCollectAt || lastProposalAt,
    note: 'Ez a ténylegesen tárolt állapot ezen az eszközön: jóváhagyott tudás + memória + célok. Nem öntudat, és jóváhagyásod + Veyra ellenőrzése + zöld teszt nélkül tudásbázis nem bővül.',
  };
}
