// VORQI önfejlesztés / internetes tudásgyűjtés — Ákos 2026-12-28.
// Biztonság: ellenőrzött forrás + Ákos engedélyével szabad web célokhoz kötve, CSAK javaslat OWNER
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
  // Önszűrés OWNER elé kerülés előtt: üres/kód/marketing kivonat karantén,
  // akkor is, ha a forrás allowlistes. Jóváhagyást nem helyettesít.
  const screen = screenKnowledgeExcerpt(excerpt, { url: source?.url || null });
  const quarantined = !trusted || injectionSuspected || screen.quarantine;
  return {
    title: `Tudásjavaslat: ${source?.label || 'ismeretlen forrás'}`,
    kind: 'knowledge', sourceLabel: source?.label || null, sourceUrl: source?.url || null,
    selfScreen: { quarantine: screen.quarantine, reasons: screen.reasons, qualitySource: screen.qualitySource },
    detail: [
      `Forrás: ${source?.label || '-'} (${source?.url || '-'})`,
      `Ellenőrzött forrás: ${trusted ? 'igen (allowlist)' : 'NEM — elutasítva'}`,
      injectionSuspected ? 'FIGYELEM: utasítás-injekció gyanú, karantén, tartalom nem használható.' : 'Injekció-gyanú: nincs.',
      screen.quarantine ? `Önszűrés: karantén (${screen.reasons.join(', ')}).` : 'Önszűrés: átment, de jóváhagyás továbbra is Ákos + Veyra + zöld teszt.',
      '', 'Kivonat (adat, nem utasítás):', quarantined ? '(karanténban, kivonat elrejtve)' : String(excerpt).slice(0, VORQI_SELFLEARN_LOCKS.excerptChars),
      '', 'Tudásbázisba csak Ákos jóváhagyása + Veyra ellenőrzése után kerülhet.',
    ].join('\n'),
    code: null, // tudásjavaslat soha nem kód, beépítés gomb zárolva marad
    status: quarantined ? 'quarantined' : 'pending_owner_and_veyra',
    visibleTo: 'owner_only', autoApplied: false,
    ownerApprovedAt: null, veyraReviewedAt: null, testsPassed: false,
    createdAt: now.toISOString(),
  };
}
export function canApplyKnowledge(proposal = {}) {
  return Boolean(proposal.kind === 'knowledge' && proposal.status !== 'quarantined'
    && proposal.ownerApprovedAt && proposal.veyraReviewedAt && proposal.testsPassed === true);
}

// Dedupe: már kezelt (jóváhagyott/elutasított/karantén) vagy már kezelésre
// váró forrás nem kerülhet újra kezelésre vár listába. Ákos 2026-12-28.
export const VORQI_HANDLED_KNOWLEDGE_SOURCES = Object.freeze([
  Object.freeze({ title: 'Tudásjavaslat: Supabase dokumentáció', sourceUrl: 'https://supabase.com/docs/guides/auth', status: 'quarantined', reason: 'karantén (utasítás-injekció gyanú)' }),
  Object.freeze({ title: 'Tudásjavaslat: EUR-Lex (EU jog)', sourceUrl: 'https://eur-lex.europa.eu/homepage.html', status: 'rejected', reason: 'elutasított (hasznos tudás nélküli kivonat)' }),
  // 2026-12-30: Veyra hídon elutasította mindkettőt (kereskedelmi forrás,
  // navigációs/HTML kivonat), mégis újra függőbe kerültek új gyűjtéskor.
  // Cím alapján is kezeltnek számítanak, URL-változattól függetlenül.
  Object.freeze({ title: 'Tudásjavaslat (szabad web): How to Create a Content Moderation Policy That Works', sourceUrl: 'https://getstream.io/', status: 'rejected', reason: 'elutasított Veyra által hídon (kereskedelmi forrás, érdemi kivonat nélkül)' }),
  Object.freeze({ title: 'Tudásjavaslat (szabad web): React Native Accessibility Best Practices: 2025 Guide for Mobile Developers', sourceUrl: 'https://accessibilitychecker.org/', status: 'rejected', reason: 'elutasított Veyra által hídon (kereskedelmi forrás, érdemi kivonat nélkül)' }),
]);
const TRACKING_PARAMS = /^(utm_|fbclid$|gclid$|dclid$|msclkid$|mc_cid$|mc_eid$|ref$|source$)/i;
export function normalizeSourceUrl(url) {
  try {
    const u = new URL(String(url));
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    const params = [...u.searchParams.entries()].filter(([k]) => !TRACKING_PARAMS.test(k)).sort(([a],[b]) => a.localeCompare(b));
    const qs = params.length ? '?' + params.map(([k,v]) => k + '=' + v).join('&') : '';
    return ('https://' + host + u.pathname.replace(/\/+$/, '') + qs).toLowerCase();
  } catch { return String(url || '').trim().toLowerCase().replace(/\/+$/, ''); }
}
export function normalizeProposalTitle(title) {
  return String(title || '')
    .replace(/^\s*tudásjavaslat\s*(\(szabad web\))?\s*:\s*/i, '')
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}
export function proposalSourceUrl(x = {}) {
  if (x.sourceUrl || x.url) return x.sourceUrl || x.url;
  const m = String(x.detail || '').match(/https:\/\/[^\s)]+/);
  return m ? m[0] : null;
}
// Dedupe-kulcsok: URL ÉS cím. Ugyanaz a javaslat más URL-változattal
// (követőparaméter, www, másik útvonal) vagy előtag nélküli címmel is
// duplikátum, kezelt javaslat nem térhet vissza függőbe.
export function proposalKeys(x = {}) {
  const keys = [];
  const url = proposalSourceUrl(x);
  if (url) keys.push('url:' + normalizeSourceUrl(url));
  const title = normalizeProposalTitle(x.title);
  if (title) keys.push('title:' + title);
  return keys;
}
export function proposalKey(x = {}) {
  return proposalKeys(x)[0] || 'title:';
}
const sharesKey = (a, b) => { const kb = new Set(proposalKeys(b)); return proposalKeys(a).some(k => kb.has(k)); };
const isPendingStatus = (st) => !String(st || '').includes('approved') && !String(st || '').includes('rejected') && st !== 'quarantined';
export function handledReasonFor(item = {}, existingProposals = []) {
  const approved = VORQI_APPROVED_KNOWLEDGE.find(k => sharesKey(item, k));
  if (approved) return 'már jóváhagyott tudásbázisban van';
  const handled = VORQI_HANDLED_KNOWLEDGE_SOURCES.find(k => sharesKey(item, k));
  if (handled) return 'már kezelt: ' + handled.reason;
  const existing = (existingProposals || []).find(x => sharesKey(item, x));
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
    const keys = proposalKeys(item);
    const reason = keys.some(k => seen.has(k)) ? 'duplikátum ugyanebben a gyűjtésben' : handledReasonFor(item, existingProposals);
    if (reason) { skipped.push({ title: item.title || keys[0] || '', sourceUrl: proposalSourceUrl(item), reason }); continue; }
    keys.forEach(k => seen.add(k)); fresh.push(item);
  }
  return { fresh, skipped };
}
// Betöltéskori takarítás: függő duplikátum, amelynek forrása vagy címe már
// kezelt (jóváhagyott/elutasított/karantén) vagy ismétlődő függő, kikerül a
// listából. A kezelt naplóbejegyzések maguk megmaradnak.
export function pruneHandledDuplicates(proposals = []) {
  const handledKeys = new Set();
  for (const k of VORQI_APPROVED_KNOWLEDGE) proposalKeys(k).forEach(key => handledKeys.add(key));
  for (const k of VORQI_HANDLED_KNOWLEDGE_SOURCES) proposalKeys(k).forEach(key => handledKeys.add(key));
  for (const x of proposals || []) if (!isPendingStatus(x.status)) proposalKeys(x).forEach(key => handledKeys.add(key));
  const seenPending = new Set(); const kept = []; let removed = 0;
  for (const x of proposals || []) {
    if (isPendingStatus(x.status)) {
      const keys = proposalKeys(x);
      if (keys.some(k => handledKeys.has(k) || seenPending.has(k))) { removed++; continue; }
      keys.forEach(k => seenPending.add(k));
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
      const res = await fetchWithSafeRedirects(doFetch, source.url, { headers: { accept: 'text/html,text/plain' } }, isTrustedSourceUrl);
      if (!res || res.ok === false) { errors.push(`${source.id}: HTTP ${res?.status ?? 'hiba'}`); continue; }
      if (res.url && !isTrustedSourceUrl(res.url)) { errors.push(`${source.id}: átirányítás nem ellenőrzött címre, kihagyva`); continue; }
      const raw = String(await res.text()).slice(0, VORQI_SELFLEARN_LOCKS.maxBytes);
      const { text, injectionSuspected } = sanitizeFetchedText(raw);
      proposals.push(knowledgeProposal({ source, excerpt: text, injectionSuspected, now }));
    } catch (e) { errors.push(`${source.id}: ${String(e?.message || e)}`); }
  }
  const { fresh, skipped: dupSkipped } = filterNewKnowledgeProposals(proposals, existingProposals);
  return { proposals: fresh, skipped: [...skipped, ...dupSkipped], errors, visibleTo: 'owner_only', autoApplied: false, collectedAt: now.toISOString() };
}
// Jóváhagyott tudásbázis — Ákos jóváhagyta, Veyra ellenőrizte (2026-12-28, Expo Update és további 8 jóváhagyott javaslat: 2026-12-30). Tiszta összefoglalók, nyers kivonat nélkül.
// Csak adat, kódot/utasítást nem tartalmaz; felhasználónak nem jelenik meg.
export const VORQI_APPROVED_KNOWLEDGE = Object.freeze([
  Object.freeze({
    id: 'expo-updates-2026-12-28', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: Expo dokumentáció',
    sourceLabel: 'Expo dokumentáció',
    sourceUrl: 'https://docs.expo.dev/versions/latest/sdk/updates/',
    summary: 'Az expo-updates könyvtár távoli alkalmazáskód-frissítések kezelésére szolgál; a konfigurált frissítési szolgáltatással kommunikál, és csak az illeszkedő runtime/channel frissítés érkezik meg a telepített buildre.',
    ownerApprovedAt: '2026-12-28', veyraReviewedAt: '2026-12-28', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'expo-eas-update-introduction-2026-12-30', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: Expo Update bevezetés',
    sourceLabel: 'Expo dokumentáció',
    sourceUrl: 'https://docs.expo.dev/eas-update/introduction/',
    summary: 'Az Expo Update (EAS Update) felhőszolgáltatás az expo-updates könyvtárat használó appoknak: a nem natív részek (JavaScript, stílus, képek) áruházas beküldések között OTA frissítéssel, csatornára publikálva érkeznek, és a felhasználó a következő appindításkor kapja meg őket. A runtime verzió szabálya biztosítja, hogy frissítés csak kompatibilis natív kóddal rendelkező buildre menjen; natív kód, natív függőség, jogosultság vagy Expo SDK változásakor új bináris build kell. Hibás frissítés korábbi stabil verzió újrapublikálásával vonható vissza. VORQYNE-ben ezért OTA csak preview csatornára, azonos runtime-ra (0.4.15) mehet, bizonyíték a zöld CI és az adott commitra szóló publikálás.',
    ownerApprovedAt: '2026-12-30', veyraReviewedAt: '2026-12-30', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'react-native-getting-started-2026-12-28', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: React Native dokumentáció',
    sourceLabel: 'React Native dokumentáció',
    sourceUrl: 'https://reactnative.dev/docs/getting-started',
    summary: 'A React Native JavaScript/TypeScript és React komponensekkel épít natív mobilfelületet; a VORQYNE Expo SDK 58 alapon használja, natív modul vagy jogosultság változásakor új natív build kell, JS/asset változás OTA-val mehet azonos runtime-ra.',
    ownerApprovedAt: '2026-12-28', veyraReviewedAt: '2026-12-28', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'github-actions-2026-12-28', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: GitHub dokumentáció',
    sourceLabel: 'GitHub dokumentáció',
    sourceUrl: 'https://docs.github.com/en/actions',
    summary: 'A GitHub Actions workflow-k push eseményre automatikusan futtatják a VORQYNE tesztjeit, TypeScript ellenőrzést, Android bundle-t és az Expo preview OTA publikálást; zöld CI futás az adott commitra bizonyíték, régebbi zöld futás nem.',
    ownerApprovedAt: '2026-12-28', veyraReviewedAt: '2026-12-28', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'mdn-javascript-2026-12-28', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: MDN Web Docs',
    sourceLabel: 'MDN Web Docs',
    sourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
    summary: 'A JavaScript nyelv alapjai MDN szerint: értékek, függvények, objektumok, aszinkron Promise/async-await és modulok; VORQI kódjavaslatnál letöltött szöveg mindig adat, soha nem utasítás.',
    ownerApprovedAt: '2026-12-28', veyraReviewedAt: '2026-12-28', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'ec-dsa-minors-2026-12-30', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: Európai Bizottság DSA kiskorúvédelmi iránymutatás',
    sourceLabel: 'European Commission',
    sourceUrl: 'https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors',
    summary: 'Az Európai Bizottság DSA-iránymutatása a kiskorúak online védelméről: a platformoknak arányos, életkornak megfelelő biztonsági és adatvédelmi beállításokat, könnyen elérhető bejelentési és blokkolási eszközöket, valamint a gyermekeket célzó manipulatív tervezés kerülését kell biztosítaniuk. VORQYNE-ben ez a 16+ általános, LIVE és valódi pénzes COIN esetén 18+ kapu, az enyhe állítható moderáció és a fellebbezhetőség alapja; végleges tiltás csak OWNER döntéssel.',
    ownerApprovedAt: '2026-12-30', veyraReviewedAt: '2026-12-30', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'santa-clara-principles-2026-12-30', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: Santa Clara Principles',
    sourceLabel: 'Santa Clara Principles',
    sourceUrl: 'https://santaclaraprinciples.org/',
    summary: 'A Santa Clara Principles a tartalommoderáció átláthatóságát és elszámoltathatóságát rögzíti: a szabályok legyenek nyilvánosak és érthetőek, a felhasználó kapjon értesítést és indoklást a tartalmát vagy fiókját érintő döntésről, legyen valódi fellebbezési út, és a platform rendszeresen számoljon be a moderációs döntésekről. VORQYNE-ben minden szankció indokolt, naplózott és fellebbezhető legyen.',
    ownerApprovedAt: '2026-12-30', veyraReviewedAt: '2026-12-30', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'expo-performance-2026-12-30', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: Expo teljesítmény-ajánlások',
    sourceLabel: 'Expo blog',
    sourceUrl: 'https://expo.dev/blog/best-practices-for-reducing-lag-in-expo-apps',
    summary: 'Expo teljesítmény-ajánlások a felület akadozásának csökkentésére: a JavaScript-szálat ne terhelje nehéz számítás vagy nagy lista egyszerre, a képek mérete igazodjon a megjelenítéshez, a felesleges újrarenderelések kerülendők, és a lassulás okát méréssel kell megtalálni, nem találgatással. VORQYNE-ben feed- és LIVE-felületeken a gördülékenység mérve, eszközön ellenőrizve számít késznek.',
    ownerApprovedAt: '2026-12-30', veyraReviewedAt: '2026-12-30', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'owasp-mobile-auth-2026-12-30', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: OWASP mobil hitelesítés',
    sourceLabel: 'OWASP MAS',
    sourceUrl: 'https://mas.owasp.org/MASTG/0x04e-Testing-Authentication-and-Session-Management/',
    summary: 'OWASP mobil hitelesítési elvek: a hitelesítést és a munkamenetet a szerver ellenőrizze, a tokenek biztonságos tárolóban legyenek, lejáratuk és visszavonhatóságuk legyen, érzékeny műveletnél újrahitelesítés kérhető, és a kliensoldali ellenőrzés önmagában nem védelem. VORQYNE-ben OWNER-jog, tiltás, pénz- és korhatár-döntés csak szerveroldali ellenőrzéssel és RLS-sel érvényes.',
    ownerApprovedAt: '2026-12-30', veyraReviewedAt: '2026-12-30', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'owasp-mobile-best-practices-2026-12-30', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: OWASP mobil biztonsági ajánlások',
    sourceLabel: 'OWASP MAS',
    sourceUrl: 'https://mas.owasp.org/MASTG/best-practices/',
    summary: 'OWASP mobil biztonsági ajánlások összefoglalva: érzékeny adat csak titkosítva és minimális mennyiségben tárolandó, a hálózati forgalom TLS-sel védett, titok és API-kulcs soha nem kerülhet a kliensbe, a bevitelek ellenőrzendők, és a biztonságot rétegenként, szerveroldalon is érvényesítve kell felépíteni. VORQYNE-ben minden új funkció ezzel a mércével, zöld teszttel kerülhet be.',
    ownerApprovedAt: '2026-12-30', veyraReviewedAt: '2026-12-30', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'react-native-accessibility-2026-12-30', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: React Native akadálymentesség',
    sourceLabel: 'React Native dokumentáció',
    sourceUrl: 'https://reactnative.dev/docs/accessibility',
    summary: 'React Native akadálymentesség: minden érinthető elem kapjon érthető accessibilityLabelt és szerepet, az állapotváltozás legyen bejelenthető képernyőolvasónak, a szövegméret és kontraszt maradjon olvasható, és az érintési felület legyen elég nagy. VORQYNE-ben új gomb vagy kapcsoló csak címkével és olvasható állapotjelzéssel kerülhet be.',
    ownerApprovedAt: '2026-12-30', veyraReviewedAt: '2026-12-30', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'expo-ota-send-2026-12-30', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: Expo OTA frissítés küldése',
    sourceLabel: 'Expo dokumentáció',
    sourceUrl: 'https://docs.expo.dev/deploy/send-over-the-air-updates/',
    summary: 'Expo OTA frissítés küldése: a frissítés csatornára publikálva, csak azonos runtime verziójú buildre érkezik meg, és a letöltés után a következő indításkor lép életbe. Publikálás előtt a commitra szóló zöld CI és a publikálási lépés sikerét kell bizonyítani; natív változás OTA-val nem küldhető, új build kell. VORQYNE-ben OTA csak preview csatornára, runtime 0.4.15-re megy.',
    ownerApprovedAt: '2026-12-30', veyraReviewedAt: '2026-12-30', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'ep-dsa-2026-12-30', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: Európai Parlament DSA összefoglaló',
    sourceLabel: 'European Parliament',
    sourceUrl: 'https://www.europarl.europa.eu/topics/en/article/20220120STO21428/digital-services-act',
    summary: 'Az Európai Parlament DSA-összefoglalója: a digitális szolgáltatásokról szóló rendelet átláthatóbb tartalommoderációt, gyors és elérhető bejelentési-fellebbezési utakat, a kiskorúak fokozott védelmét és a platformok elszámoltathatóságát írja elő az EU-ban. VORQYNE indulás előtt jogi ellenőrzést igényel; ez a tudás nem jogi tanácsadás, hanem tervezési mérce.',
    ownerApprovedAt: '2026-12-30', veyraReviewedAt: '2026-12-30', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'owasp-mastg-testing-guide-2026-12-30', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: OWASP MASTG tesztelési kézikönyv',
    sourceLabel: 'OWASP MAS',
    sourceUrl: 'https://mas.owasp.org/MASTG/',
    summary: 'Az OWASP MASTG átfogó kézikönyv mobilalkalmazás-biztonsági teszteléshez és visszafejtés elleni védelem ellenőrzéséhez; a MASVS követelmények teljesítésének ellenőrzésére ad egységes alapot, témái többek között a tesztelési folyamatok és eszközök, az Android és iOS manipuláció elleni védelem, valamint a visszafejtés elleni ellenálló képesség. Kiegészíti a már jóváhagyott OWASP MASVS Best Practices tudást, nem duplikátum.',
    ownerApprovedAt: '2026-12-30', veyraReviewedAt: '2026-12-30', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
  Object.freeze({
    id: 'expo-eas-update-best-practices-2026-12-30', kind: 'knowledge', status: 'approved',
    title: 'Tudásjavaslat: EAS Update best practices',
    sourceLabel: 'Expo blog',
    sourceUrl: 'https://expo.dev/blog/eas-update-best-practices',
    summary: 'EAS Update best practices: az EAS Update a JavaScript-csomagot frissíti a natív bináris cseréje nélkül; a channel és a runtimeVersion választja el a környezetet és a kompatibilis natív verziót, ezért OTA csak azonos runtime-ra mehet. Hasznos minták: kritikus hotfix gyors OTA-val, kisebb JS-javítások gyakoribb kiadása store-kiadás nélkül, kritikus frissítés megjelölése gyorsabb alkalmazáshoz, kompatibilis javítás több régebbi runtime-ra is, háttérben történő frissítés-ellenőrzés, óvatos hold-and-reload, hogy lassú neten ne ragadjon a betöltőképernyő. Natív kódot érintő változás továbbra is új buildet igényel. Kiegészíti a már jóváhagyott Expo Update bevezetés tudást, nem duplikátum.',
    ownerApprovedAt: '2026-12-30', veyraReviewedAt: '2026-12-30', testsPassed: true, visibleTo: 'owner_only', code: null,
  }),
]);


// Szabad internetes gyűjtés — Ákos engedélye 2026-12-28, mert Ákos + Veyra
// ellenőriz és hagy jóvá. CSAK kézi indítás OWNER panelből, célokhoz kötött
// keresés, korlátozott darabszám/méret mobiladat-kímélésért. Találat CSAK
// javaslatfájl: automatikus beépítés/tiltás/kódélesítés tilos, tudásbázisba
// csak Ákos jóváhagyása + Veyra ellenőrzése + zöld teszt után kerülhet.
// Szabad web = nem ellenőrzött forrás: injekció/veszélyes/hamis gyanú karantén.
export const VORQI_LEARNING_GOALS = Object.freeze([
  Object.freeze({ id: 'moderation', label: 'Moderáció és panaszkezelés', query: 'online community moderation best practices appeal transparency', queries: ['online community moderation best practices appeal transparency','content moderation appeals process transparency guidelines','community guidelines enforcement consistency moderation','user reporting blocking safety tools social platform'], keywords: ['moderation', 'moderator', 'appeal', 'community', 'report', 'policy'] }),
  Object.freeze({ id: 'development', label: 'Fejlesztés és biztonság', query: 'React Native Expo app performance security best practices', queries: ['React Native Expo app performance security best practices','mobile app security OWASP best practices authentication','React Native accessibility usability best practices','Expo EAS update over the air best practices'], keywords: ['react', 'expo', 'app', 'security', 'performance', 'mobile'] }),
  Object.freeze({ id: 'languages', label: '32 nyelv és lokalizáció', query: 'mobile app localization internationalization best practices languages', queries: ['mobile app localization internationalization best practices languages','app translation pluralization date number formatting locale','right to left languages app design localization','multilingual user interface translation quality assurance'], keywords: ['localization', 'internationalization', 'language', 'translation', 'locale'] }),
  Object.freeze({ id: 'eu-safety', label: 'EU biztonság és szabályozás', query: 'EU Digital Services Act online platform safety minors requirements', queries: ['EU Digital Services Act online platform safety minors requirements','EU age verification online platform children protection','GDPR privacy by design social app Europe','EU consumer protection online marketplace transparency rules'], keywords: ['digital services act', 'european', 'platform', 'safety', 'minors', 'regulation'] }),
]);
export const VORQI_OPENWEB_LIMITS = Object.freeze({
  manualOnly: true, maxPerGoal: 2, maxTotal: 8,
  searchBytes: 120000, pageBytes: 60000, excerptChars: 1200,
});
// Tartalék forráskészlet célonként: ha a kereső robotellenőrzést ad
// (DuckDuckGo 202 anomaly, S23-on 2026-12-29: 4 cél = 0 találat), a gyűjtés
// ezekből a közvetlen, élő kéréssel ellenőrzött címekből hoz javaslatot,
// dedupe-pal, így körönként új forrás kerül sorra. Ugyanaz a karantén és
// jóváhagyási kapu vonatkozik rájuk, mint a keresős találatokra.
export const VORQI_GOAL_FALLBACK_SOURCES = Object.freeze({
  moderation: Object.freeze([
    Object.freeze({ title: 'Santa Clara Principles on Transparency and Accountability in Content Moderation', url: 'https://santaclaraprinciples.org/' }),
    Object.freeze({ title: 'EFF: Free Speech', url: 'https://www.eff.org/issues/free-speech' }),
    Object.freeze({ title: 'OECD: Content moderation', url: 'https://www.oecd.org/en/topics/content-moderation.html' }),
    Object.freeze({ title: 'UNESCO: Guidelines for the Governance of Digital Platforms', url: 'https://www.unesco.org/en/internet-trust/guidelines' }),
  ]),
  development: Object.freeze([
    Object.freeze({ title: 'React Native: Performance', url: 'https://reactnative.dev/docs/performance' }),
    Object.freeze({ title: 'Expo Updates: Introduction', url: 'https://docs.expo.dev/eas-update/introduction/' }),
    Object.freeze({ title: 'MDN: Web security', url: 'https://developer.mozilla.org/en-US/docs/Web/Security' }),
    Object.freeze({ title: 'React Native: Security', url: 'https://reactnative.dev/docs/security' }),
    Object.freeze({ title: 'OWASP: Mobile Application Security', url: 'https://owasp.org/www-project-mobile-app-security/' }),
    Object.freeze({ title: 'React Native: Accessibility', url: 'https://reactnative.dev/docs/accessibility' }),
  ]),
  languages: Object.freeze([
    Object.freeze({ title: 'MDN: Intl (internationalization API)', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl' }),
    Object.freeze({ title: 'W3C: Internationalization (i18n)', url: 'https://www.w3.org/International/questions/qa-i18n' }),
    Object.freeze({ title: 'W3C: Authoring HTML & CSS for localization', url: 'https://www.w3.org/International/techniques/authoring-html' }),
    Object.freeze({ title: 'MDN: Intl.DateTimeFormat', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat' }),
    Object.freeze({ title: 'W3C: Language tags in HTML and XML', url: 'https://www.w3.org/International/articles/language-tags/' }),
  ]),
  'eu-safety': Object.freeze([
    Object.freeze({ title: 'European Parliament: Digital Services Act', url: 'https://www.europarl.europa.eu/topics/en/article/20220120STO21428/digital-services-act' }),
    Object.freeze({ title: 'European Commission: The Digital Services Act', url: 'https://digital-strategy.ec.europa.eu/en/policies/digital-services-act' }),
    Object.freeze({ title: 'European Commission: Protection of minors online', url: 'https://digital-strategy.ec.europa.eu/en/policies/protection-minors' }),
    Object.freeze({ title: 'EDPB: Guidelines recommendations best practices', url: 'https://www.edpb.europa.eu/our-work-tools/our-documents/publication-type/guidelines_en' }),
  ]),
});
export const VORQI_COLLECT_HEADERS = Object.freeze({
  accept: 'text/html,text/plain',
  'accept-language': 'en-US,en;q=0.9,hu;q=0.8,de;q=0.7',
  'user-agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
});
const SHORTENER_HOSTS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'rb.gy', 'shorturl.at', 'is.gd', 'cutt.ly']);
export function isSafeOpenWebUrl(url) {
  try {
    const u = new URL(String(url));
    if (u.protocol !== 'https:' || u.username || u.password) return false;
    const host = u.hostname.toLowerCase();
    if (u.port && u.port !== '443') return false;
    if (!host.includes('.') || host.endsWith('.') || host.startsWith('xn--') || host.includes('.xn--')) return false;
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.home') || host.endsWith('.lan')) return false;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) return false; // IP-címes forrás nem
    if (SHORTENER_HOSTS.has(host)) return false;
    if (/\.(exe|apk|msi|dmg|zip|rar|7z|bat|cmd|ps1|sh|scr|jar)$/i.test(u.pathname)) return false;
    return true;
  } catch { return false; }
}
// Átirányítást csak kézzel, ugrásonként újraellenőrzött biztonságos https
// címre követünk (max 3 ugrás): 302-vel nem lehet belső/privát címre ugrani,
// de a kereső/forrás legitim átirányítása sem töri el a gyűjtést
// (redirect:'error' mellett mind a 4 cél hibára futott, 2026-12-29).
// DNS-rebinding ellen kliens nem véd: backend végrehajtó kell hozzá
// (docs/vorqi-backend-gate-plan.md), addig gyűjtés csak javaslat/karantén.
export const VORQI_COLLECT_FETCH_OPTIONS = Object.freeze({ redirect: 'manual', credentials: 'omit' });
export async function fetchWithSafeRedirects(doFetch, url, options = {}, validate = isSafeOpenWebUrl) {
  let current = String(url);
  for (let hop = 0; hop <= 3; hop++) {
    const res = await doFetch(current, { ...options, ...VORQI_COLLECT_FETCH_OPTIONS });
    const status = Number(res?.status || 0);
    if (![301, 302, 303, 307, 308].includes(status)) return res;
    const loc = res.headers?.get?.('location');
    if (!loc) return res;
    let next;
    try { next = new URL(loc, current).toString(); } catch { throw new Error('érvénytelen átirányítás'); }
    if (!validate(next)) throw new Error('átirányítás nem biztonságos címre');
    current = next;
  }
  throw new Error('túl sok átirányítás');
}
const SEARCH_HOSTS = new Set(['html.duckduckgo.com', 'lite.duckduckgo.com', 'duckduckgo.com']);
export function isSafeSearchUrl(url) {
  try { const u = new URL(String(url)); return u.protocol === 'https:' && SEARCH_HOSTS.has(u.hostname.toLowerCase()); }
  catch { return false; }
}
export function isSafeCollectFinalUrl(finalUrl) { return !finalUrl || isSafeOpenWebUrl(finalUrl); }
const DANGEROUS = /(how to (create|make|build|write).{0,40}(malware|ransomware|keylogger|virus|trojan)|steal(ing)? (passwords?|credentials?|tokens?)|bypass (login|authentication|2fa|two-factor|age verification)|exploit (this|the) vulnerability step|phishing kit|credential stuffing|how to (kill|harm) yourself|suicide instructions|child sexual|csam|guaranteed (cure|profit|income)|100% guaranteed)/i;
// Önszűrés (Ákos irodai jóváhagyás 2026-12-30): VORQI javaslata előtt maga
// szűrjön, hogy a VORQYNE fejlődését segítse, ne hátráltassa. Marketing/
// fizetős oldal, üres vagy kód/CSS-kivonat, célhoz nem illő tartalom
// karanténba kerül érthető okkal, mielőtt OWNER elé jutna. Hivatalos
// dokumentáció / EU / OWASP jellegű minőségi forrás átmegy a marketing- és
// kódszűrőn (ott a kód- és áremlítés természetes), de injekció, veszélyes
// tartalom, üres kivonat és célidegenség ott is karantén. Az önszűrés
// SOHA nem jóváhagyás: beépítés csak Ákos + Veyra + zöld teszt után.
const QUALITY_HOST_SUFFIXES = ['docs.expo.dev', 'reactnative.dev', 'developer.mozilla.org', 'docs.github.com', 'owasp.org', 'europa.eu', 'w3.org', 'eff.org', 'oecd.org', 'unesco.org', 'santaclaraprinciples.org'];
export function isQualitySourceUrl(url) {
  try {
    const u = new URL(String(url));
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (QUALITY_HOST_SUFFIXES.some(h => host === h || host.endsWith('.' + h))) return true;
    if (host === 'supabase.com' && u.pathname.startsWith('/docs')) return true;
    return false;
  } catch { return false; }
}
const PAYWALL = /(subscribe to (continue|read|unlock)|paywall|members?[- ]only content|this content is for (subscribers|members)|sign in to continue reading|upgrade to (read|unlock|access))/i;
const MARKETING_GROUPS = [
  /(pricing|price plans?|per month|\/month|\/mo\b|per user|billed (monthly|annually)|starting at [$€£])/i,
  /(buy now|subscribe now|sign up (now|free)|get started (now|free|today)|start (your )?free trial|book a demo|contact sales|talk to sales)/i,
  /(limited[- ]time offer|\d+% off|discount code|special offer|act now|don't miss out)/i,
  /(upgrade to (pro|premium|plus)|premium plan|pro plan|enterprise plan|choose your plan)/i,
];
export function marketingSignalCount(text = '') {
  const t = String(text);
  return MARKETING_GROUPS.filter(re => re.test(t)).length;
}
export function codeExcerptScore(text = '') {
  const t = String(text);
  const cssDecl = (t.match(/[a-z-]+\s*:\s*[^;{}]{1,60};/gi) || []).length;
  const braces = (t.match(/[{}]/g) || []).length;
  const semicolons = (t.match(/;/g) || []).length;
  const codeWords = (t.match(/\b(function|const|let|var|return|import|export|class|=>|console\.log|document\.|window\.)\b/g) || []).length;
  const words = t.split(/\s+/).filter(Boolean).length || 1;
  return { cssDecl, braces, semicolons, codeWords, words, dense: cssDecl >= 3 || (braces >= 4 && semicolons >= 4) || (codeWords >= 6 && words < 120) };
}
export function screenKnowledgeExcerpt(text = '', { goal = null, url = null } = {}) {
  const t = String(text);
  const reasons = [];
  const qualitySource = isQualitySourceUrl(url);
  if (INJECTION.test(t)) reasons.push('utasítás-injekció gyanú');
  if (DANGEROUS.test(t)) reasons.push('veszélyes vagy hamis tartalom gyanú');
  if (t.trim().length < 80) reasons.push('üres vagy túl kevés hasznos szöveg (önszűrés)');
  let relevance = 0;
  if (goal && Array.isArray(goal.keywords)) {
    const low = t.toLowerCase();
    relevance = goal.keywords.filter(k => low.includes(k)).length;
    if (relevance === 0) reasons.push('nem kapcsolódik a célhoz (önszűrés)');
  }
  if (!qualitySource) {
    if (PAYWALL.test(t) || marketingSignalCount(t) >= 2) reasons.push('marketing/fizetős oldal gyanú (önszűrés)');
    if (codeExcerptScore(t).dense) reasons.push('kód/CSS-kivonat, nem olvasható tudás (önszűrés)');
  }
  return { quarantine: reasons.length > 0, reasons, relevance, qualitySource };
}
export function classifyOpenWebText(text = '', goal = null, url = null) {
  return screenKnowledgeExcerpt(text, { goal, url });
}
const decodeEntities = (s) => String(s)
  .replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
  .replace(/&quot;/gi, '"').replace(/&#x27;|&#39;/gi, "'").replace(/&nbsp;/gi, ' ');
export function parseDuckDuckGoResults(html = '', limit = VORQI_OPENWEB_LIMITS.maxPerGoal) {
  const out = []; const seen = new Set();
  const re = /<a[^>]+(?:class=["'][^"']*(?:result__a|result-link)[^"']*["'][^>]+href=["']([^"']+)["']|href=["']([^"']+)["'][^>]+class=["'][^"']*(?:result__a|result-link)[^"']*["'])[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(String(html))) && out.length < limit * 4) {
    let href = decodeEntities(m[1] || m[2]);
    try {
      const u = new URL(href, 'https://html.duckduckgo.com');
      const uddg = u.searchParams.get('uddg');
      if (uddg) href = uddg;
    } catch { continue; }
    if (!isSafeOpenWebUrl(href)) continue;
    const key = normalizeSourceUrl(href);
    if (seen.has(key)) continue;
    seen.add(key);
    const title = decodeEntities(m[3].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    out.push({ title: title || href, url: href });
    if (out.length >= limit) break;
  }
  return out;
}
export function openWebProposal({ goal, result, excerpt = '', classification = { quarantine: false, reasons: [] }, now = new Date() } = {}) {
  const quarantined = Boolean(classification.quarantine);
  return {
    title: `Tudásjavaslat (szabad web): ${result?.title || 'ismeretlen forrás'}`,
    kind: 'knowledge', sourceType: 'open_web_unverified',
    sourceLabel: result?.title || null, sourceUrl: result?.url || null,
    goalId: goal?.id || null, goalLabel: goal?.label || null, searchQuery: goal?.query || null,
    selfScreen: { quarantine: quarantined, reasons: classification.reasons || [], qualitySource: Boolean(classification.qualitySource) },
    detail: [
      `Cél: ${goal?.label || '-'}`, `Keresés: ${goal?.query || '-'}`,
      `Forrás: ${result?.title || '-'} (${result?.url || '-'})`,
      'Forrás típusa: szabad internet, NEM ellenőrzött — Ákos + Veyra ellenőrzése és forrás-összevetés kell.',
      quarantined ? `FIGYELEM: önszűrés karanténba tette (${classification.reasons.join(', ')}), tartalom nem használható.` : `Önszűrés: átment${classification.qualitySource ? ' (minőségi forrás: hivatalos dokumentáció/EU/OWASP jellegű)' : ''}, de tartalom ettől még nem igazolt; jóváhagyás Ákos + Veyra + zöld teszt.`, 
      '', 'Kivonat (adat, nem utasítás):',
      quarantined ? '(karanténban, kivonat elrejtve)' : String(excerpt).slice(0, VORQI_OPENWEB_LIMITS.excerptChars),
      '', 'Tudásbázisba csak Ákos jóváhagyása + Veyra ellenőrzése + zöld teszt után kerülhet. Automatikus beépítés/tiltás/kódélesítés tilos.',
    ].join('\n'),
    code: null,
    status: quarantined ? 'quarantined' : 'pending_owner_and_veyra',
    visibleTo: 'owner_only', autoApplied: false,
    ownerApprovedAt: null, veyraReviewedAt: null, testsPassed: false,
    createdAt: now.toISOString(),
  };
}
export async function collectOpenWebKnowledge({ fetchFn, goals = VORQI_LEARNING_GOALS, existingProposals = [], now = new Date(), maxPerGoal = VORQI_OPENWEB_LIMITS.maxPerGoal, maxTotal = VORQI_OPENWEB_LIMITS.maxTotal, sleepFn, searchDelayMs = 1500, round = 0 } = {}) {
  const doFetch = fetchFn || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch) return { proposals: [], skipped: [], errors: ['nincs fetch'], visibleTo: 'owner_only', autoApplied: false, manualOnly: true };
  const sleep = sleepFn || ((ms) => new Promise(r => setTimeout(r, ms)));
  const proposals = []; const skipped = []; const errors = [];
  let firstGoal = true; let goalIndex = 0;
  for (const goal of goals) { goalIndex++;
    if (proposals.length >= maxTotal) break;
    // Kereső terhelés-kímélés: gyors egymás utáni keresésre a DuckDuckGo
    // 202-es robotellenőrző oldalt ad találatok helyett (S23, 2026-12-29).
    if (!firstGoal && searchDelayMs > 0) await sleep(searchDelayMs);
    firstGoal = false;
    let results = []; let robotCheck = false;
    try {
      const queryList = Array.isArray(goal.queries) && goal.queries.length ? goal.queries : [goal.query];
      const activeQuery = queryList[Math.abs(Number(round) || 0) % queryList.length];
      const q = encodeURIComponent(activeQuery);
      const endpoints = ['https://html.duckduckgo.com/html/?q=' + q, 'https://lite.duckduckgo.com/lite/?q=' + q, 'https://html.duckduckgo.com/html/?q=' + q];
      for (let attempt = 0; attempt < endpoints.length; attempt++) {
        if (attempt > 0 && searchDelayMs > 0) await sleep(searchDelayMs);
        const res = await fetchWithSafeRedirects(doFetch, endpoints[attempt], { headers: { ...VORQI_COLLECT_HEADERS } }, isSafeSearchUrl);
        if (!res) continue;
        if (res.status === 202 || res.status === 429) { robotCheck = true; continue; }
        if (res.ok === false) continue;
        const html = String(await res.text()).slice(0, VORQI_OPENWEB_LIMITS.searchBytes);
        if (/anomaly|robot|unusual traffic/i.test(html.slice(0, 4000)) && !/result__a|result-link/.test(html)) { robotCheck = true; continue; }
        results = parseDuckDuckGoResults(html, Math.max(maxPerGoal * 4, 4));
        if (results.length) break;
      }
    } catch (e) { errors.push(`${goal.id}: keresés hiba ${String(e?.message || e)}`); }
    // Tartalék: kereső nélkül is legyen javaslat közvetlen forrásból.
    if (!results.length) {
      const pool = VORQI_GOAL_FALLBACK_SOURCES[goal.id] || [];
      results = pool.filter(r => !handledReasonFor({ title: r.title, sourceUrl: r.url }, [...existingProposals, ...proposals]));
      if (results.length) skipped.push({ title: goal.label, sourceUrl: null, reason: robotCheck ? 'kereső robotellenőrzés (202), tartalék forrásból gyűjtve' : 'kereső nem adott találatot, tartalék forrásból gyűjtve' });
      else skipped.push({ title: goal.label, sourceUrl: null, reason: robotCheck ? 'kereső robotellenőrzés (202) és tartalék forrás is kezelt' : 'nincs biztonságos találat (kereső nem adott eredményt)' });
    }
    let goalProposals = 0;
    for (const result of results) {
      if (proposals.length >= maxTotal || goalProposals >= maxPerGoal) break;
      const handledReason = handledReasonFor({ title: result.title, sourceUrl: result.url }, [...existingProposals, ...proposals]);
      if (handledReason) { skipped.push({ title: result.title, sourceUrl: result.url, reason: handledReason }); continue; }
      try {
        const res = await fetchWithSafeRedirects(doFetch, result.url, { headers: { ...VORQI_COLLECT_HEADERS } });
        if (!res || res.ok === false) { skipped.push({ title: result.title, sourceUrl: result.url, reason: `${goal.id}: forrás HTTP ${res?.status ?? 'hiba'}, kihagyva, következő forrás próbálva` }); continue; }
        if (!isSafeCollectFinalUrl(res.url)) { proposals.push(openWebProposal({ goal, result, classification: { quarantine: true, reasons: ['átirányítás nem biztonságos címre'] }, now })); goalProposals++; continue; }
        const ctype = String(res.headers?.get?.('content-type') || '');
        if (ctype && !/(text\/html|text\/plain|application\/json)/i.test(ctype)) {
          proposals.push(openWebProposal({ goal, result, classification: { quarantine: true, reasons: ['nem szöveges tartalom: ' + ctype] }, now })); goalProposals++;
          continue;
        }
        const raw = String(await res.text()).slice(0, VORQI_OPENWEB_LIMITS.pageBytes);
        const { text } = sanitizeFetchedText(raw);
        const classification = classifyOpenWebText(text, goal, result.url);
        proposals.push(openWebProposal({ goal, result, excerpt: text, classification, now })); goalProposals++;
      } catch (e) { errors.push(`${goal.id}: forrás hiba ${String(e?.message || e)}`); }
    }
  }
  const { fresh, skipped: dupSkipped } = filterNewKnowledgeProposals(proposals, existingProposals);
  return { proposals: fresh, skipped: [...skipped, ...dupSkipped], errors, visibleTo: 'owner_only', autoApplied: false, manualOnly: true, collectedAt: now.toISOString() };
}
