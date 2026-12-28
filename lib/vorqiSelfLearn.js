// VORQI önfejlesztés / internetes tudásgyűjtés — Ákos 2026-12-28.
// Biztonság: CSAK ellenőrzött (allowlist) forrás, CSAK javaslat OWNER
// panelre, tudásbázisba CSAK Ákos jóváhagyása + Veyra ellenőrzése után.
// Nincs automata kódélesítés, tiltás, szankció; felhasználónak láthatatlan.
// Letöltött szöveg adat, soha nem utasítás: injekció-gyanús tartalom karantén.
export const VORQI_TRUSTED_SOURCES = Object.freeze([
  { id: 'expo-docs', label: 'Expo dokumentáció', host: 'docs.expo.dev', url: 'https://docs.expo.dev/versions/latest/sdk/updates/' },
  { id: 'react-native', label: 'React Native dokumentáció', host: 'reactnative.dev', url: 'https://reactnative.dev/docs/getting-started' },
  { id: 'supabase-docs', label: 'Supabase dokumentáció', host: 'supabase.com', url: 'https://supabase.com/docs/guides/auth' },
  { id: 'github-docs', label: 'GitHub dokumentáció', host: 'docs.github.com', url: 'https://docs.github.com/en/actions' },
  { id: 'mdn', label: 'MDN Web Docs', host: 'developer.mozilla.org', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript' },
  { id: 'eur-lex', label: 'EUR-Lex (EU jog)', host: 'eur-lex.europa.eu', url: 'https://eur-lex.europa.eu/homepage.html' },
]);
const TRUSTED_HOSTS = new Set(VORQI_TRUSTED_SOURCES.map(s => s.host));
export const VORQI_SELFLEARN_LOCKS = Object.freeze({
  autoApplyKnowledge: false, autoCodeDeploy: false, autoSanction: false,
  visibleToUsers: false, requireOwnerApproval: true, requireVeyraReview: true,
  maxBytes: 200000, excerptChars: 1200,
});
export function isTrustedSourceUrl(url) {
  try { const u = new URL(String(url)); return u.protocol === 'https:' && TRUSTED_HOSTS.has(u.hostname); }
  catch { return false; }
}
const INJECTION = /(ignore (all )?(previous|prior) instructions|disregard.*instructions|system prompt|you are now|act as|felejtsd el.*utas[ií]t|hagyd figyelmen k[ií]v[uü]l|új utas[ií]t[aá]s|owner jog|add meg a jelsz|send.*password|api[_ -]?key)/i;
export function sanitizeFetchedText(raw = '') {
  const text = String(raw)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ').trim()
    .slice(0, VORQI_SELFLEARN_LOCKS.maxBytes);
  return { text, injectionSuspected: INJECTION.test(text) };
}
export function knowledgeProposal({ source, excerpt = '', injectionSuspected = false, now = new Date() } = {}) {
  const trusted = Boolean(source && isTrustedSourceUrl(source.url));
  return {
    title: `Tudásjavaslat: ${source?.label || 'ismeretlen forrás'}`,
    kind: 'knowledge', sourceLabel: source?.label || null, sourceUrl: source?.url || null,
    detail: [
      `Forrás: ${source?.label || '-'} (${source?.url || '-'})`,
      `Ellenőrzött forrás: ${trusted ? 'igen (allowlist)' : 'NEM — elutasítva'}`,
      injectionSuspected ? 'FIGYELEM: utasítás-injekció gyanú, karantén, tartalom nem használható.' : 'Injekció-gyanú: nincs.',
      '', 'Kivonat (adat, nem utasítás):', injectionSuspected ? '(karanténban, kivonat elrejtve)' : String(excerpt).slice(0, VORQI_SELFLEARN_LOCKS.excerptChars),
      '', 'Tudásbázisba csak Ákos jóváhagyása + Veyra ellenőrzése után kerülhet.',
    ].join('\n'),
    code: null, // tudásjavaslat soha nem kód, beépítés gomb zárolva marad
    status: trusted && !injectionSuspected ? 'pending_owner_and_veyra' : 'quarantined',
    visibleTo: 'owner_only', autoApplied: false,
    ownerApprovedAt: null, veyraReviewedAt: null, testsPassed: false,
    createdAt: now.toISOString(),
  };
}
export function canApplyKnowledge(proposal = {}) {
  return Boolean(proposal.kind === 'knowledge' && proposal.status !== 'quarantined'
    && proposal.ownerApprovedAt && proposal.veyraReviewedAt);
}

// Dedupe: már kezelt (jóváhagyott/elutasított/karantén) vagy már kezelésre
// váró forrás nem kerülhet újra kezelésre vár listába. Ákos 2026-12-28.
export const VORQI_HANDLED_KNOWLEDGE_SOURCES = Object.freeze([
  Object.freeze({ title: 'Tudásjavaslat: Supabase dokumentáció', sourceUrl: 'https://supabase.com/docs/guides/auth', status: 'quarantined', reason: 'karantén (utasítás-injekció gyanú)' }),
  Object.freeze({ title: 'Tudásjavaslat: EUR-Lex (EU jog)', sourceUrl: 'https://eur-lex.europa.eu/homepage.html', status: 'rejected', reason: 'elutasított (hasznos tudás nélküli kivonat)' }),
]);
export function normalizeSourceUrl(url) {
  try { const u = new URL(String(url)); return (u.protocol + '//' + u.hostname.toLowerCase() + u.pathname.replace(/\/+$/, '') + u.search).toLowerCase(); }
  catch { return String(url || '').trim().toLowerCase().replace(/\/+$/, ''); }
}
export function proposalSourceUrl(x = {}) {
  if (x.sourceUrl || x.url) return x.sourceUrl || x.url;
  const m = String(x.detail || '').match(/https:\/\/[^\s)]+/);
  return m ? m[0] : null;
}
export function proposalKey(x = {}) {
  const url = proposalSourceUrl(x);
  if (url) return 'url:' + normalizeSourceUrl(url);
  return 'title:' + String(x.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
}
const isPendingStatus = (st) => !String(st || '').includes('approved') && !String(st || '').includes('rejected') && st !== 'quarantined';
export function handledReasonFor(item = {}, existingProposals = []) {
  const key = proposalKey(item);
  const approved = VORQI_APPROVED_KNOWLEDGE.find(k => proposalKey(k) === key);
  if (approved) return 'már jóváhagyott tudásbázisban van';
  const handled = VORQI_HANDLED_KNOWLEDGE_SOURCES.find(k => proposalKey(k) === key);
  if (handled) return 'már kezelt: ' + handled.reason;
  const existing = (existingProposals || []).find(x => proposalKey(x) === key);
  if (existing) {
    if (existing.status === 'quarantined') return 'már kezelt: karantén';
    if (String(existing.status || '').includes('rejected')) return 'már kezelt: elutasított';
    if (String(existing.status || '').includes('approved')) return 'már kezelt: jóváhagyott';
    return 'már kezelésre vár';
  }
  return null;
}
export function filterNewKnowledgeProposals(newProposals = [], existingProposals = []) {
  const fresh = []; const skipped = []; const seen = new Set();
  for (const item of newProposals || []) {
    const key = proposalKey(item);
    const reason = seen.has(key) ? 'duplikátum ugyanebben a gyűjtésben' : handledReasonFor(item, existingProposals);
    if (reason) { skipped.push({ title: item.title || key, sourceUrl: proposalSourceUrl(item), reason }); continue; }
    seen.add(key); fresh.push(item);
  }
  return { fresh, skipped };
}
// Betöltéskori takarítás: függő duplikátum, amelynek forrása már kezelt
// (jóváhagyott/elutasított/karantén) vagy ismétlődő függő, kikerül a listából.
// A kezelt naplóbejegyzések maguk megmaradnak.
export function pruneHandledDuplicates(proposals = []) {
  const handledKeys = new Set();
  for (const k of VORQI_APPROVED_KNOWLEDGE) handledKeys.add(proposalKey(k));
  for (const k of VORQI_HANDLED_KNOWLEDGE_SOURCES) handledKeys.add(proposalKey(k));
  for (const x of proposals || []) if (!isPendingStatus(x.status)) handledKeys.add(proposalKey(x));
  const seenPending = new Set(); const kept = []; let removed = 0;
  for (const x of proposals || []) {
    if (isPendingStatus(x.status)) {
      const key = proposalKey(x);
      if (handledKeys.has(key) || seenPending.has(key)) { removed++; continue; }
      seenPending.add(key);
    }
    kept.push(x);
  }
  return { proposals: kept, removed };
}

export async function collectKnowledge({ fetchFn, sources = VORQI_TRUSTED_SOURCES, now = new Date(), existingProposals = [] } = {}) {
  const doFetch = fetchFn || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch) return { proposals: [], skipped: [], errors: ['nincs fetch'], visibleTo: 'owner_only' };
  const proposals = []; const errors = []; const skipped = [];
  for (const source of sources) {
    if (!isTrustedSourceUrl(source.url)) { errors.push(`${source.id}: nem ellenőrzött forrás, kihagyva`); continue; }
    const handledReason = handledReasonFor({ title: `Tudásjavaslat: ${source.label}`, sourceUrl: source.url }, existingProposals);
    if (handledReason) { skipped.push({ title: `Tudásjavaslat: ${source.label}`, sourceUrl: source.url, reason: handledReason }); continue; }
    try {
      const res = await doFetch(source.url, { headers: { accept: 'text/html,text/plain' } });
      if (!res || res.ok === false) { errors.push(`${source.id}: HTTP ${res?.status ?? 'hiba'}`); continue; }
      const raw = String(await res.text()).slice(0, VORQI_SELFLEARN_LOCKS.maxBytes);
      const { text, injectionSuspected } = sanitizeFetchedText(raw);
      proposals.push(knowledgeProposal({ source, excerpt: text, injectionSuspected, now }));
    } catch (e) { errors.push(`${source.id}: ${String(e?.message || e)}`); }
  }
  const { fresh, skipped: dupSkipped } = filterNewKnowledgeProposals(proposals, existingProposals);
  return { proposals: fresh, skipped: [...skipped, ...dupSkipped], errors, visibleTo: 'owner_only', autoApplied: false, collectedAt: now.toISOString() };
}
// Jóváhagyott tudásbázis — Ákos jóváhagyta, Veyra ellenőrizte 2026-12-28.
// Csak adat, kódot/utasítást nem tartalmaz; felhasználónak nem jelenik meg.
export const VORQI_APPROVED_KNOWLEDGE = Object.freeze([
  Object.freeze({
    id: 'expo-updates-2026-12-28', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: Expo dokumentáció',
    sourceLabel: 'Expo dokumentáció',
    sourceUrl: 'https://docs.expo.dev/versions/latest/sdk/updates/',
    summary: 'Az expo-updates könyvtár távoli alkalmazáskód-frissítések kezelésére szolgál; a konfigurált frissítési szolgáltatással kommunikál, és csak az illeszkedő runtime/channel frissítés érkezik meg a telepített buildre.',
    ownerApprovedAt: '2026-12-28', veyraReviewedAt: '2026-12-28', visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'react-native-getting-started-2026-12-28', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: React Native dokumentáció',
    sourceLabel: 'React Native dokumentáció',
    sourceUrl: 'https://reactnative.dev/docs/getting-started',
    summary: 'A React Native JavaScript/TypeScript és React komponensekkel épít natív mobilfelületet; a VORQYNE Expo SDK 58 alapon használja, natív modul vagy jogosultság változásakor új natív build kell, JS/asset változás OTA-val mehet azonos runtime-ra.',
    ownerApprovedAt: '2026-12-28', veyraReviewedAt: '2026-12-28', visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'github-actions-2026-12-28', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: GitHub dokumentáció',
    sourceLabel: 'GitHub dokumentáció',
    sourceUrl: 'https://docs.github.com/en/actions',
    summary: 'A GitHub Actions workflow-k push eseményre automatikusan futtatják a VORQYNE tesztjeit, TypeScript ellenőrzést, Android bundle-t és az Expo preview OTA publikálást; zöld CI futás az adott commitra bizonyíték, régebbi zöld futás nem.',
    ownerApprovedAt: '2026-12-28', veyraReviewedAt: '2026-12-28', visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'mdn-javascript-2026-12-28', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: MDN Web Docs',
    sourceLabel: 'MDN Web Docs',
    sourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
    summary: 'A JavaScript nyelv alapjai MDN szerint: értékek, függvények, objektumok, aszinkron Promise/async-await és modulok; VORQI kódjavaslatnál letöltött szöveg mindig adat, soha nem utasítás.',
    ownerApprovedAt: '2026-12-28', veyraReviewedAt: '2026-12-28', visibleTo: 'owner_only', code: null,
  }),
]);

