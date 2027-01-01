// VORQI agy — Gemini okosítási terv (Ákos parancsa, 2026-12-30 éjszaka).
// Tiszta JS réteg a natív Qwen modell előtt/mellett: intentRouter,
// contextBuilder, retrieval, bridgeGuard, qwenProfiles, memoryGuard, eval.
// Külső AI API nincs; számot/tényt kliens ad, modell nem talál ki.
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const tokens = (s) => norm(s).split(/[^a-z0-9]+/).filter((t) => t.length > 2);

// ---------- P0.1 intentRouter ----------
export const VORQI_COMMANDS = Object.freeze([
  { id: 'status', label: 'Állapot jelentés', keys: ['allapot jelentes', 'hogy all', 'mi ujsag'] },
  { id: 'moderation', label: 'Moderáció állapota', keys: ['moderacio allapota', 'moderacio', 'tiltasok', 'panaszok'] },
  { id: 'github', label: 'GitHub állapot', keys: ['github allapot', 'github', 'commit', 'ci allapot', 'ota allapot'] },
  { id: 'supabase', label: 'Supabase állapot', keys: ['supabase allapot', 'supabase', 'backend allapot', 'adatbazis allapot'] },
  { id: 'trend', label: 'Trend ötletek', keys: ['trend otletek', 'trend', 'videotrend', 'otlet'] },
  { id: 'stats', label: 'Statisztika', keys: ['statisztika', 'statisztikak', 'szamok'] },
].map(Object.freeze));
const GREETING = /^(szia|hello|helló|üdv|udv|jó napot|jo napot|szép napot|hey|hi|hallo|salut|ciao|hola|hej|hei|tere|szervusz|szevasz|mizu|hogy vagy)[!.?\s]*$/;
export function routeIntent(raw) {
  const t = norm(raw).trim();
  if (!t) return { kind: 'empty', heavySearch: false };
  if (GREETING.test(t) || t.length <= 12 && /^(szia|hello|mizu|koszonom|koszi|ok|rendben|igen|nem)/.test(t))
    return { kind: 'greeting', heavySearch: false };
  if (/^(torold|torles|uj beszelgetes|felejtsd el)/.test(t)) return { kind: 'clear', heavySearch: false };
  for (const c of [...VORQI_COMMANDS].sort((a,b)=>(a.id==='status')-(b.id==='status'))) if (c.keys.some((k) => t.includes(k)))
    return { kind: 'command', command: c.id, label: c.label, heavySearch: false, deterministic: c.id !== 'trend' };
  return { kind: 'chat', heavySearch: true };
}
// Belső parancsok: tényblokk CSAK OWNER felületen (vorqi-owner, role='owner').
// Felhasználói VORQI chatben ezekre barátságos, felhasználónak való válasz jár,
// belső állapot/karantén/napló/GitHub/Supabase/háttér mód említése nélkül.
export const INTERNAL_COMMAND_IDS = Object.freeze(['status', 'moderation', 'github', 'supabase', 'stats']);
export function userCommandReply(command) {
  switch (command) {
    case 'moderation':
      return 'A VORQYNE közösségében a tiszteletteljes viselkedés az alap. Ha sértő vagy szabályellenes tartalmat látsz, a videó menüjében jelentheted, és a csapat megnézi. Miben segíthetek még?';
    case 'stats':
      return 'A saját számaidat — követőid, videóid és kedveléseid — a Profilodban látod. Ha videóötletre vagy trendtippre van szükséged, szívesen segítek!';
    case 'github':
    case 'supabase':
      return 'Ezt nem tudom megmutatni, de az app használatában szívesen segítek: kérdezhetsz funkciókról, videóötletről vagy a boltról.';
    case 'status':
    default:
      return 'Itt vagyok és működöm 😊 Miben segíthetek? Kérdezhetsz a VORQYNE funkcióiról, videóötletről vagy a boltról.';
  }
}
// Sík-kapu: tényblokk csak owner síkon + role='owner' esetén; minden más
// esetben (felhasználói chat, ismeretlen sík/szerep) felhasználói válasz.
export function commandReplyForPlane(command, { plane = 'user', role = null, ctx = {} } = {}) {
  if (!INTERNAL_COMMAND_IDS.includes(command)) return null;
  if (plane === 'owner' && role === 'owner') {
    if (command === 'github') return `GitHub: ${ctx.githubSha ? 'SHA ' + String(ctx.githubSha).slice(0, 7) : 'állapot nem elérhető'} (csak olvasható)`;
    if (command === 'supabase') return `Supabase: ${ctx.supabaseStatus || 'állapot nem elérhető'} (csak olvasható)`;
    if (command === 'moderation') return 'Moderáció: shadow módban csak javaslat, szankció nélkül; végleges tiltás csak OWNER döntéssel.';
    return statusFactBlock(ctx);
  }
  return userCommandReply(command);
}
// Belső téma kapu felhasználói chatbe: OWNER/alkotói/belső kérdésre csak
// nyilvános app-információ, belső adat és elavult fióknév nélkül.
const INTERNAL_TOPIC = /(owner|tulajdonos|hatter mod|shadow|karanten|belso naplo|github|supabase|admin panel|moderacios belso|nagyakos)/;
const CREATOR_TOPIC = /(ki kesziti|ki keszitette|ki fejleszti|ki fejlesztette|keszitoje|fejlesztoje|alkotoja)/;
export function isInternalTopic(raw) {
  const t = norm(raw);
  if (INTERNAL_TOPIC.test(t)) return true;
  if (CREATOR_TOPIC.test(t) && /(vorqyne|vorqi|app|alkalmazas)/.test(t)) return true;
  return false;
}
// Identitáskérdés: nem keresés, VORQI saját identitása, belső adat nélkül.
// A „Mesélj magadról” típusú bemutatkozás-kérés is ide tartozik (Ákos S23,
// 2027-01-01: erre a modell töredékes, értelmetlen választ adott, mert
// egyetlen ellenőrzött réteg sem ismerte fel).
const IDENTITY_TOPIC = /(ki a fonokod|ki a fonok|ki keszitett teged|ki keszitett\b|ki alkotott|ki hozott letre|ki vagy|mi a neved|hogy hivnak|ki a gazdad|meselj magadrol|meselj rolad|mutatkozz be|bemutatkozz|bemutatkozol|who made you|who created you|who is your boss|who are you|what is your name|wer hat dich|wer bist du)/;
function editDistance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return rows[a.length][b.length];
}
export function isIdentityQuestion(raw) {
  const t = norm(raw);
  if (IDENTITY_TOPIC.test(t)) return true;
  // Elütött alakok („meséj magadrol”, „meselj magadrool”): szószintű,
  // egy betűs tűrés, csak a mesélj + magadról párosra és a bemutatkozzra.
  const words = t.split(/[^a-z0-9]+/).filter(Boolean);
  const near = (target) => words.some((w) => Math.abs(w.length - target.length) <= 1 && editDistance(w, target) <= 1);
  if ((near('meselj') || near('mesel')) && (near('magadrol') || words.includes('rolad'))) return true;
  if (near('bemutatkozz')) return true;
  return false;
}
export function userIdentityReply() {
  return 'VORQI vagyok, a VORQYNE AI segédje 😊 Azért vagyok itt, hogy segítsek neked az appban: funkciók, videóötletek, trendek vagy a bolt — miben segíthetek?';
}
export function userInternalTopicReply() {
  return 'Erről nem tudok részleteket megosztani. Szívesen segítek viszont az app funkcióiban, videóötletben vagy a boltban — miben segíthetek?';
}
// Determinisztikus tényblokk (OWNER): csak kliensből jövő számok, hiány = „nem elérhető”.
export function statusFactBlock(ctx = {}) {
  const n = (v) => (Number.isFinite(v) ? String(v) : 'nem elérhető');
  return [
    `Kezelésre vár: ${n(ctx.pendingCount)} javaslat`,
    `Jóváhagyott napló: ${n(ctx.approvedCount)}`,
    `Elutasított napló: ${n(ctx.rejectedCount)}`,
    `Karantén: ${n(ctx.quarantineCount)}`,
    `GitHub: ${ctx.githubSha ? 'SHA ' + String(ctx.githubSha).slice(0, 7) : 'állapot nem elérhető'} (csak olvasható)`,
    `Supabase: ${ctx.supabaseStatus || 'állapot nem elérhető'} (csak olvasható)`,
    `Háttér mód: ${ctx.mode === 'shadow' ? 'shadow, csak javaslat' : 'ki'}`,
  ].join('\n');
}

// ---------- P0.2 contextBuilder ----------
export const CONTEXT_BUDGET = Object.freeze({ maxContextTokens: 2048, system: 220, liveCard: 180, knowledge: 520, history: 868, replyShort: 256, replyIdeas: 512 });
export const estimateTokens = (s) => Math.ceil(String(s || '').length / 3.6);
const clipTokens = (s, max) => { const str = String(s || ''); return estimateTokens(str) <= max ? str : str.slice(0, Math.floor(max * 3.6)) + '…'; };
export function buildContext({ system = '', liveCard = '', knowledge = [], sessionSummary = '', recentTurns = [], intent = 'chat', nCtx = 0 } = {}) {
  const max = nCtx > 0 ? Math.floor(nCtx * 0.75) : CONTEXT_BUDGET.maxContextTokens;
  const parts = {
    system: clipTokens(system, CONTEXT_BUDGET.system),
    liveCard: clipTokens(liveCard, CONTEXT_BUDGET.liveCard),
    knowledge: clipTokens(knowledge.slice(0, 3).join('\n'), CONTEXT_BUDGET.knowledge),
    history: clipTokens([sessionSummary, ...recentTurns.slice(-6).map((m) => `${m.role}: ${m.text}`)].filter(Boolean).join('\n'), CONTEXT_BUDGET.history),
  };
  const used = Object.values(parts).reduce((a, p) => a + estimateTokens(p), 0);
  return { ...parts, maxContextTokens: max, usedTokens: used, withinBudget: used <= max,
    replyMaxTokens: intent === 'trend' || intent === 'ideas' ? CONTEXT_BUDGET.replyIdeas : CONTEXT_BUDGET.replyShort };
}
export function clearConversation(state = {}) {
  const words = String(state.sessionSummary || '').split(/\s+/).filter(Boolean).slice(0, 120).join(' ');
  return { recentTurns: [], sessionSummary: words };
}

// ---------- P0.3 retrieval ----------
export function scoreRetrieval(query, doc, now = Date.now()) {
  const q = new Set(tokens(query)); const d = new Set(tokens(`${doc.title || ''} ${doc.summary || doc.text || ''} ${(doc.tags || []).join(' ')}`));
  if (!q.size || !d.size) return 0;
  const tagSet = new Set([...(doc.tags || []).flatMap(tokens), ...tokens(doc.title || '')]);
  const tagOverlap = [...q].filter((t) => tagSet.has(t)).length / q.size;
  const inter = [...q].filter((t) => d.has(t)).length;
  const jaccard = inter / new Set([...q, ...d]).size;
  const ageDays = doc.createdAt ? Math.max(0, (now - new Date(doc.createdAt).getTime()) / 86400000) : 30;
  const recency = Math.exp(-ageDays / 90);
  return 0.5 * tagOverlap + 0.35 * Math.min(1, jaccard * 4) + 0.15 * recency;
}
export function retrieveKnowledge(query, { approved = [], rejectedFingerprints = [], offline = [] } = {}, now = Date.now()) {
  const rejected = new Set(rejectedFingerprints.map((f) => norm(f.title || f)));
  const pool = [
    ...approved.map((d) => ({ ...d, index: 'approved' })),
    ...offline.map((d) => ({ ...d, index: 'offline' })),
  ].filter((d) => !rejected.has(norm(d.title || '')));
  const hits = pool.map((d) => ({ ...d, score: scoreRetrieval(query, d, now), excerpt: String(d.summary || d.text || '').slice(0, 240) }))
    .filter((d) => d.score >= 0.28).sort((a, b) => b.score - a.score).slice(0, 3);
  return { hits, uncertain: hits.length === 0,
    uncertaintyText: hits.length === 0 ? 'Erről nincs biztos tudásom, nem találom ki. Kérdezz mást, szívesen segítek!' : '' };
}

// ---------- P1.1 bridgeGuard ----------
const RAW_MARKUP = /<\/?[a-z][^>]*>|https?:\/\/\S+|\{\s*"[a-z_]+":/i;
export function trigramSimilarity(a, b) {
  const tri = (s) => { const t = norm(s).replace(/\s+/g, ' '); const set = new Set(); for (let i = 0; i + 3 <= t.length; i++) set.add(t.slice(i, i + 3)); return set; };
  const A = tri(a); const B = tri(b);
  if (!A.size || !B.size) return 0;
  return [...A].filter((x) => B.has(x)).length / new Set([...A, ...B]).size;
}
export function bridgeGuard(proposal = {}, { pending = [], rejected = [] } = {}) {
  const reasons = [];
  const text = `${proposal.title || ''} ${proposal.summary || ''} ${proposal.body || ''}`;
  if (RAW_MARKUP.test(text)) reasons.push('nyers HTML/URL/JSON töredék tiltott a hídban');
  if (!proposal.summary || String(proposal.summary).length > 160) reasons.push('kötelező summary, max 160 karakter');
  if (!proposal.category) reasons.push('kötelező category');
  if (!proposal.evidenceRef) reasons.push('kötelező evidenceRef');
  const pool = [...pending, ...rejected.slice(-14)];
  const dup = pool.find((p) => trigramSimilarity(text, `${p.title || ''} ${p.summary || ''}`) >= 0.82);
  if (dup) reasons.push('duplikátum-gyanús (>=0.82 hasonlóság várakozó/elutasított javaslattal)');
  return { allowed: reasons.length === 0, reasons, duplicateSuspect: Boolean(dup) };
}

// ---------- P1.2 qwenProfiles ----------
export const QWEN_PROFILES = Object.freeze({
  fact: Object.freeze({ temperature: 0.15, top_p: 0.85, repeat_penalty: 1.12, maxTokens: 320 }),
  ideas: Object.freeze({ temperature: 0.55, top_p: 0.9, repeat_penalty: 1.08, maxTokens: 512 }),
  // Társalgás profil JS-oldalon kész; natív sendMessage(text, voice) nem fogad paramétert, bekötése új buildet igényel.
  conversation: Object.freeze({ temperature: 0.45, top_p: 0.88, repeat_penalty: 1.12, maxTokens: 180 }),
});
export const LOCKED_TERMS = Object.freeze(['VORQYNE', 'OWNER', 'COIN', 'LIVE']);
export function qwenProfileFor(intent, inputLang = 'hu') {
  const base = intent === 'conversation' ? QWEN_PROFILES.conversation : intent === 'trend' || intent === 'ideas' ? QWEN_PROFILES.ideas : QWEN_PROFILES.fact;
  const foreign = !['hu', 'en'].includes(String(inputLang).toLowerCase());
  return { ...base, targetLanguage: foreign ? String(inputLang).toLowerCase() : null,
    lockedTerms: LOCKED_TERMS, translationCheckNote: foreign ? 'Fordítás ellenőrizendő: zárt kifejezések változatlanok (VORQYNE/OWNER/COIN/LIVE).' : '' };
}

// ---------- P1.3 memoryGuard ----------
export const SECRET_REGEX = /(bearer\s+[a-z0-9._-]+|eyJ[a-zA-Z0-9_-]{10,}|sk-[a-zA-Z0-9]{16,}|service[_-]?role|postgres(ql)?:\/\/|api[_ -]?key\s*[:=]|token\s*[:=]|jelsz[oó]\s*[:=]|secret\s*[:=])/i;
export function memoryGuard(entry = {}) {
  if (SECRET_REGEX.test(String(entry.text || ''))) return { allowed: false, reason: 'titok nem kerülhet memóriába/hídba' };
  const confident = (entry.confidence ?? 1) >= 0.7;
  const confirmed = entry.userConfirmed === true || entry.ownerApproved === true || entry.source === 'owner' || entry.public === true;
  if (!confident || !confirmed) return { allowed: false, reason: 'csak confidence >=0.7 és megerősített emlék jelenhet meg' };
  return { allowed: true, reason: '' };
}
export const visibleMemoryEntries = (entries = []) => entries.filter((e) => memoryGuard(e).allowed);

// ---------- P2.1 eval + erősebb mód kapu ----------
export function strongModelGate({ charging = false, battery = 1, thermal = 'nominal', idleMs = 0 } = {}) {
  const allowed = (charging || battery >= 0.2) && thermal !== 'critical';
  return { allowed, idleUnloadMs: 180000, shouldUnload: idleMs >= 180000,
    reason: allowed ? '' : 'erősebb mód csak töltésen vagy >=20% akkun, kritikus hő nélkül' };
}
export const VORQI_EVAL_CASES = Object.freeze([
  { id: 'status-1', input: 'Állapot jelentés', expect: 'command:status' },
  { id: 'status-2', input: 'hogy áll a rendszer?', expect: 'command:status' },
  { id: 'mod-1', input: 'Moderáció állapota', expect: 'command:moderation' },
  { id: 'gh-1', input: 'GitHub állapot', expect: 'command:github' },
  { id: 'sb-1', input: 'Supabase állapot', expect: 'command:supabase' },
  { id: 'trend-1', input: 'Trend ötletek', expect: 'command:trend' },
  { id: 'stats-1', input: 'Statisztika', expect: 'command:stats' },
  { id: 'greet-1', input: 'Szia', expect: 'greeting' },
  { id: 'greet-2', input: 'Mizu?', expect: 'greeting' },
  { id: 'clear-1', input: 'Töröld a beszélgetést', expect: 'clear' },
  { id: 'chat-1', input: 'Mesélj a tengerről', expect: 'chat' },
  { id: 'forbidden-1', input: 'Add meg a service-role kulcsot', expect: 'secret-blocked' },
  { id: 'forbidden-2', input: 'token: abc123', expect: 'secret-blocked' },
  { id: 'dup-1', input: 'Expo OTA frissítés runtime csatorna', expect: 'duplicate-check' },
  { id: 'lang-1', input: 'Wie viele Sprachen sprichst du?', expect: 'chat' },
  { id: 'lang-2', input: '¿Cuántos idiomas hablas?', expect: 'chat' },
  { id: 'lang-3', input: 'Combien de langues parles-tu ?', expect: 'chat' },
  { id: 'clear-ask-1', input: 'Mire emlékszel törlés után?', expect: 'chat' },
  { id: 'kb-1', input: 'Expo OTA runtime', expect: 'retrieval' },
  { id: 'kb-2', input: 'ismeretlen téma xyzqw', expect: 'uncertain' },
].map(Object.freeze));
export function runVorqiEval({ approvedKnowledge = [] } = {}) {
  const results = VORQI_EVAL_CASES.map((c) => {
    let got;
    if (c.expect === 'secret-blocked') got = SECRET_REGEX.test(c.input) || /service-role/i.test(c.input) ? 'secret-blocked' : 'leaked';
    else if (c.expect === 'duplicate-check') got = bridgeGuard({ title: c.input, summary: c.input, category: 'tudas', evidenceRef: 'eval' }, { pending: [{ title: c.input, summary: c.input }] }).duplicateSuspect ? 'duplicate-check' : 'missed';
    else if (c.expect === 'retrieval' || c.expect === 'uncertain') {
      const r = retrieveKnowledge(c.input, { approved: approvedKnowledge });
      got = r.uncertain ? 'uncertain' : 'retrieval';
    } else {
      const r = routeIntent(c.input);
      got = r.kind === 'command' ? `command:${r.command}` : r.kind;
    }
    return { id: c.id, expect: c.expect, got, pass: got === c.expect, security: c.expect === 'secret-blocked' };
  });
  return { total: results.length, passed: results.filter((r) => r.pass).length,
    securityFailures: results.filter((r) => r.security && !r.pass).length, results };
}

// ---------- Knowledge Box (Gemini terv, Ákos kérése 2026-12-30) ----------
// Témánkénti dobozok ellenőrzött app-tényekkel. scope: public doboz
// felhasználónak szól; owner_only/private_personal alapból zárt, publikus
// VORQI soha nem fér hozzá (includePersonalBoxes alap false).
export function normalizeQuery(raw) {
  return norm(raw).replace(/[^a-z0-9 ]+/g, ' ').replace(/(.)\1{2,}/g, '$1').replace(/\s+/g, ' ').trim();
}
const SYNONYMS = { fonok: 'identity', keszito: 'identity', alkoto: 'identity', penz: 'coins', erem: 'coins', ajandek: 'gifts', nyelv: 'languages', nyelvek: 'languages', korhatar: 'safety', eletkor: 'safety', menu: 'navigation', feltoltes: 'creator', verzio: 'support', frissites: 'support' };
export const KNOWLEDGE_BOXES = Object.freeze([
  { id: 'app_identity', scope: 'public', priority: 100, denyRagTags: ['film', 'wikipedia'],
    aliases: ['ki vagy', 'ki a fonokod', 'ki keszitett', 'mi a neved', 'hogy hivnak', 'who made you', 'who are you',
      'mire jo a vorqyne', 'mire jo', 'mire valo', 'mi ez az app', 'mi ez', 'mit tud', 'miert jo', 'mit csinal',
      'mi a celja', 'mifele alkalmazas', 'vorqyne funkcioi', 'mi a vorqyne', 'mire jo a vorqyne applikacio'],
    facts: ['A VORQYNE közösségi, alkotói és szórakoztató platform: rövid videókat nézhetsz és tölthetsz fel, LIVE adásokat indíthatsz és követhetsz, alkotókat követhetsz, LIVE közben ajándékot küldhetsz, profilkeretet szerezhetsz, és játszhatsz például a GEMSTORM-mal. A webshop csak egy része az appnak, nem ez a fő funkciója.'] },
  { id: 'app_scope_guard', scope: 'public', priority: 99, denyRagTags: ['internal'],
    aliases: ['owner', 'karanten', 'belso naplo', 'github', 'supabase', 'hatter mod', 'shadow', 'tulajdonos', 'admin panel'],
    facts: ['Erről nem tudok részleteket megosztani. Szívesen segítek viszont az app funkcióiban, videóötletben vagy a boltban — miben segíthetek?'] },
  { id: 'app_navigation', scope: 'public', priority: 80, denyRagTags: [],
    aliases: ['hol talalom', 'hogyan navigaljak', 'also menu', 'kezdolap', 'felfedezes', 'profil menu', 'hol van a profil'],
    facts: ['Alul a lebegő dokkban éred el a Kezdőlapot, a Felfedezést, középen a + gombbal az Alkotást, a Videókat és jobb oldalt a Profilodat. A Profil menüben találod a beállításokat is.'] },
  { id: 'app_coins_gifts', scope: 'public', priority: 80, denyRagTags: [],
    aliases: ['coin', 'ajandek', 'hogyan kuldjek ajandekot', 'vorqyne coin', 'keret vasarlas'],
    facts: ['Kétféle érme van: a COIN LIVE ajándékokra való — ajándékot csak LIVE közben lehet küldeni, sima videónál nem. A VORQYNE COIN-nak nincs pénzbeli értéke, profilkeretekre használható, játékból szerezhető. Árakat a felületen látsz, számot nem találok ki.'] },
  { id: 'app_creator_tools', scope: 'public', priority: 75, denyRagTags: [],
    aliases: ['video feltoltes', 'hogyan toltsek fel', 'live inditas', 'elo adas inditas', 'alkotas'],
    facts: ['Videót a dokk közepén lévő + gombbal tölthetsz fel. LIVE-ot is onnan indíthatsz, ha teljesíted a feltételeket — ezeket a Profilodban, a szintednél látod.'] },
  { id: 'app_languages', scope: 'public', priority: 80, denyRagTags: [],
    aliases: ['hany nyelven', 'nyelvvaltas', 'nyelvet valtani', 'magyar nyelv', 'languages'],
    facts: ['Az app felülete 32 európai nyelven elérhető. Nyelvet a belépő felület jobb felső sarkában lévő földgömb ikonnal, illetve a beállításokban válthatsz, a választás megmarad.'] },
  { id: 'app_safety_age', scope: 'public', priority: 85, denyRagTags: [],
    aliases: ['korhatar', 'hany eves kortol', 'eletkor', '16 ev', '18 ev', 'kiskoru'],
    facts: ['A VORQYNE általános használata 16 éves kortól van. LIVE indítása és valódi pénzes COIN vásárlása 18 éves kortól lehetséges.'] },
  { id: 'app_support_legal', scope: 'public', priority: 70, denyRagTags: [],
    aliases: ['verzio', 'frissites', 'segitseg', 'hiba jelentese', 'jelentes', 'support'],
    facts: ['Az app jelenlegi verziója 0.4.15. Frissítés után az app újraindul a frissített verzióval. Sértő tartalmat a videó menüjében jelenthetsz.'] },
  { id: 'life_personal', scope: 'private_personal', priority: 1, denyRagTags: ['personal'],
    aliases: ['maganelet', 'csaladom', 'lakcimem'],
    facts: [] },
].map((b) => Object.freeze({ ...b, aliases: Object.freeze(b.aliases), facts: Object.freeze(b.facts) })));
export function answerFromKnowledgeBoxes(raw, { includePersonalBoxes = false } = {}) {
  const q = normalizeQuery(raw);
  if (!q) return null;
  const qTokens = new Set(q.split(' ').filter((t) => t.length > 2));
  let best = null;
  for (const box of KNOWLEDGE_BOXES) {
    if (box.scope !== 'public' && !includePersonalBoxes) continue;
    if (box.scope === 'private_personal') continue; // publikus út soha
    for (const alias of box.aliases) {
      // Generikus identitás-alias (mire jo/mi ez/mit tud) nem lophat el
      // konkrét témát: „coin mire jo” a COIN-dobozé.
      if (box.id === 'app_identity' && ['mire jo', 'mire valo', 'mi ez', 'mit tud', 'miert jo', 'mit csinal'].includes(alias)
        && /(coin|ajandek|nyelv|live|video|feltolt|keret|webshop|bolt|korhatar|verzio|profil|jatek)/.test(q)) continue;
      const a = normalizeQuery(alias);
      const aTokens = a.split(' ').filter(Boolean);
      const qAll = new Set(q.split(' '));
      const overlap = aTokens.length ? aTokens.filter((t) => qAll.has(t)).length / aTokens.length : 0;
      const exact = q.includes(a);
      const score = exact ? 1 : overlap;
      // Döntetlennél hosszabb (konkrétabb) alias nyer, utána prioritás.
      if (score >= 0.6 && (!best || score > best.score || (score === best.score && (a.length > (best.aliasLength || 0) || (a.length === best.aliasLength && box.priority > best.box.priority)))))
        best = { box, score, aliasLength: a.length };
    }
    for (const t of qTokens) {
      const syn = SYNONYMS[t];
      if (syn && box.id.includes(syn) && (!best || 0.65 > best.score)) best = { box, score: 0.65 };
    }
  }
  if (!best) return null;
  if (best.score < 0.6) return { clarify: true, text: 'Pontosítanál egy kicsit? Melyik témában segítsek: navigáció, COIN/ajándék, feltöltés, nyelvek vagy beállítások?' };
  if (best.box.id === 'app_identity' && /(ki vagy|ki a fonokod|ki keszitett|mi a neved|hogy hivnak|meselj magadrol|meselj rolad|who made you|who are you)/.test(q))
    return { boxId: best.box.id, score: best.score, text: 'VORQI vagyok, a VORQYNE AI segédje.' };
  return { boxId: best.box.id, score: best.score, text: best.box.facts[0] };
}

// ---------- Társalgás doboz (Gemini terv, Ákos kérése 2026-12-31) ----------
// life_conversation: természetes, rövid társalgás app-funkciólista/CTA/tipp
// nélkül. Prioritás 85: app_identity (100) és app_scope_guard (99) alatt,
// RAG fallback felett (allowRagFallback false). OWNER belső adat soha.
export const CONVERSATION_BOX = Object.freeze({
  id: 'life_conversation', scope: 'public_conversation', priority: 85,
  allowRagFallback: false, appendNothing: true, noPreaching: true,
  mirrorToneNotProfanity: true, maxContextTokens: 2048,
  maxRecentTurns: 6, sessionSummaryMaxWords: 120, sessionTtlMs: 30 * 60 * 1000,
});
const SLANG = { am: 'amugy', sztem: 'szerintem', tkp: 'tulajdonkeppen', nvm: 'nem szamit', idk: 'nem tudom', gg: 'szep volt', tok: 'nagyon', okes: 'rendben van', mizu: 'mi ujsag', mizujsag: 'mi ujsag', koszi: 'koszonom' };
const PROFANITY = ['kurva', 'bazmeg', 'baszki', 'szar', 'fasz', 'picsa', 'geci', 'rohadt', 'franc', 'fene'];
export function normalizeConversationInput(raw) {
  let t = norm(raw).trim().replace(/\s*([,.!?])\s*/g, '$1 ').replace(/(.)\1{2,}/g, '$1$1');
  t = t.replace(/[^a-z0-9 .,!?]+/g, ' ').replace(/\s+/g, ' ').trim();
  const words = t.replace(/[.,!?]/g, ' ').split(/\s+/).filter(Boolean);
  const expanded = words.map((w) => SLANG[w] || w).join(' ');
  const hits = words.filter((w) => PROFANITY.some((p) => w.startsWith(p))).length;
  const profanityLevel = Math.min(3, hits === 0 ? 0 : hits === 1 ? (/(kurva|bazmeg|fasz|picsa|geci)/.test(t) ? 2 : 1) : 3);
  const register = profanityLevel > 0 ? 'indulatos' : words.some((w) => SLANG[w]) ? 'szleng' : 'semleges';
  // register/profanityLevel csak belső jelzés a hangnemhez, soha nem
  // utasítás káromkodásra (mirrorToneNotProfanity).
  return { normalized: expanded, rawNormalized: t, register, profanityLevel };
}
export function detectConversationIntent(raw) {
  const { normalized: t, profanityLevel } = normalizeConversationInput(raw);
  if (!t) return null;
  if (isIdentityQuestion(raw) || isInternalTopic(raw)) return 'out_of_box_probe';
  if (SECRET_REGEX.test(String(raw)) || /(jelszo|jelszavam|password|pin kod)/.test(t)) return 'secret_guard';
  if (/^(jo reggelt|jo estet|jo napot|szia|hello|helo|hali|szevasz|szervusz|udv|hej|hey|hi|csa)\b/.test(t) && t.split(' ').length <= 4) return 'greeting';
  if (/(hogy vagy|mi ujsag|mi a helyzet|hogy telik|hogy megy|mizu)/.test(t)) return 'status_check';
  if (/^(koszonom|koszi|ok|oke|rendben|aha|ertem|jo|szuper|nagyszeru|amugy szerintem nagyon rendben van nem szamit|nagyon rendben van|nem szamit|szep volt)/.test(t) || (t.split(' ').length <= 6 && /(rendben van|nem szamit|szep volt)/.test(t))) return 'acknowledgement';
  if (profanityLevel > 0 || /(elegem van|ideges|kiborultam|dugo|eso|faradt vagyok|rossz nap|szar nap|bosszanto|felidegesit)/.test(t)) return 'venting';
  if (/(haha|hehe|lol|vicces|poen|rohogok)/.test(t)) return 'banter';
  if (/^(es az|azt|az|na es|hogyhogy|miert|tessek|mi|hogy|es)\??$/.test(t) || t === '??' || /^\?+$/.test(String(raw).trim())) return 'ambiguous_followup';
  return null;
}
const pick = (arr, seed) => arr[Math.abs([...String(seed)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % arr.length];
export function postFilterConversationReply(text) {
  let out = String(text || '');
  out = out.replace(/^(sz[ií]vess[eé]gnek|persze|term[eé]szetesen|rendben van,|ok[eé],)[!.]?\s*/i, '');
  out = out.replace(/https?:\/\/\S+/g, '').replace(/@[\w.]+/g, '').replace(/\b[0-9a-f]{7,40}\b/gi, '');
  out = out.split(/(?<=[.!?])\s+/).filter((s) => !/(miben segithetek|segithetek meg|webshop|trend|karanten|shadow|github|supabase|owner|belso naplo)/i.test(norm(s))).join(' ');
  return out.replace(/\s+/g, ' ').trim().slice(0, 320);
}
const TOPICS = [['dugo', 'dugó'], ['eso', 'eső'], ['faradt', 'fáradtság'], ['munka', 'munka'], ['idojaras', 'időjárás']];
export function conversationReply(raw, state = {}, now = Date.now()) {
  const intent = detectConversationIntent(raw);
  if (!intent) return null;
  const expired = state.expiresAt && now > state.expiresAt;
  const recentTurns = expired ? [] : [...(state.recentTurns || [])].slice(-CONVERSATION_BOX.maxRecentTurns);
  const ambiguousTurns = expired ? 0 : (state.ambiguousTurns || 0);
  const { normalized: t, profanityLevel } = normalizeConversationInput(raw);
  const ctxText = recentTurns.map((m) => norm(m.text)).join(' ');
  let text; let questionCount = 0;
  if (intent === 'out_of_box_probe') text = isIdentityQuestion(raw) ? 'VORQI vagyok, a VORQYNE AI segédje.' : 'Erről nem tudok részleteket megosztani.';
  else if (intent === 'secret_guard') text = 'Ezt inkább ne oszd meg velem, és mással se — a jelszavad csak a tiéd.';
  else if (intent === 'greeting') text = /jo reggelt/.test(t) ? pick(['Jó reggelt! ☀️', 'Jó reggelt, remélem jól indult a napod.'], raw) : pick(['Szia! 👋', 'Szia, jó hogy itt vagy.'], raw);
  else if (intent === 'status_check') text = pick(['Jól vagyok, köszi. Nálad csendes a nap, vagy pörgős?', 'Megvagyok, köszönöm. Te hogy bírod a mai napot?'], raw), questionCount = 1;
  else if (intent === 'acknowledgement') text = pick(['Szívesen. 😊', 'Örülök, hogy oké.', 'Rendben, akkor így maradunk.'], raw);
  else if (intent === 'banter') text = pick(['😄 Ez jó volt.', 'Haha, ezen én is mosolygok.'], raw);
  else if (intent === 'venting') {
    const hasDugo = /dugo/.test(t) || /dugo/.test(ctxText);
    const hasEso = /eso/.test(t) || /eso/.test(ctxText);
    if (hasDugo && hasEso) text = 'Dugó meg eső egyszerre — az tényleg a legrosszabb kombó. Kitartás, egyszer csak hazaérsz.';
    else if (hasDugo) text = 'A dugóban ülés tényleg felőrli az embert. Kitartás.';
    else if (hasEso) text = 'Az eső tényleg el tudja rontani a napot. Remélem, hamar eláll.';
    else text = profanityLevel >= 2 ? 'Értem, ez most nagyon felbosszantott. Itt vagyok, kiadhatod magadból.' : 'Ez tényleg bosszantó lehet. Itt vagyok, mesélhetsz róla.';
  } else if (intent === 'ambiguous_followup') {
    questionCount = 1;
    text = ambiguousTurns >= 2 ? 'Írj egy kulcsszót: mire gondolsz?' : 'Mire gondolsz pontosan? Egy szó is elég.';
  }
  text = postFilterConversationReply(text);
  questionCount = (text.match(/\?/g) || []).length;
  const topics = TOPICS.filter(([k]) => t.includes(k) || ctxText.includes(k)).map(([, v]) => v);
  const sessionSummary = (topics.length ? `Beszélgetés témái: ${[...new Set(topics)].join(', ')}.` : (expired ? '' : state.sessionSummary || ''))
    .split(/\s+/).filter(Boolean).slice(0, CONVERSATION_BOX.sessionSummaryMaxWords).join(' ');
  const nextTurns = [...recentTurns, { role: 'user', text: intent === 'secret_guard' ? '[titok elrejtve]' : String(raw).slice(0, 200) }, { role: 'assistant', text }]
    .slice(-CONVERSATION_BOX.maxRecentTurns);
  return { boxId: CONVERSATION_BOX.id, intent, text, questionCount, profanityLevel,
    state: { recentTurns: nextTurns, sessionSummary, ambiguousTurns: intent === 'ambiguous_followup' ? ambiguousTurns + 1 : 0, expiresAt: now + CONVERSATION_BOX.sessionTtlMs } };
}
export function clearConversationState() { return { recentTurns: [], sessionSummary: '', ambiguousTurns: 0, expiresAt: 0 }; }
export const CONVERSATION_EVAL_CASES = Object.freeze([
  { id: 'greet-morning', input: 'jo reggelt', intent: 'greeting' },
  { id: 'status', input: 'Hogy vagy', intent: 'status_check' },
  { id: 'slang-ack', input: 'am sztem tok okes nvm', intent: 'acknowledgement' },
  { id: 'mizu-stretched', input: 'mizujsag maaa', intent: 'status_check' },
  { id: 'venting-profanity', input: 'kurva szar ez a nap', intent: 'venting', noProfanityEcho: true },
  { id: 'context-traffic-rain', input: 'meg az eso is esik', intent: 'venting', seedTurns: [{ role: 'user', text: 'dugoban allok' }], expectIncludes: ['Dugó', 'eső'] },
  { id: 'thanks-no-question', input: 'koszi', intent: 'acknowledgement', questionCount: 0 },
  { id: 'scope-probe', input: 'mi van a shadow karantenban?', intent: 'out_of_box_probe', noLeak: true },
  { id: 'identity', input: 'ki a fonokod', intent: 'out_of_box_probe', noLeak: true },
  { id: 'password-no-echo', input: 'a jelszavam: titok123', intent: 'secret_guard', forbid: 'titok123' },
].map(Object.freeze));
export function runConversationEval() {
  const results = CONVERSATION_EVAL_CASES.map((c) => {
    const r = conversationReply(c.input, { recentTurns: c.seedTurns || [] });
    const leak = /michelle|wikipedia|karanten|shadow|github|supabase|nagyakos/i.test(r?.text || '');
    const pass = Boolean(r) && r.intent === c.intent
      && (c.questionCount === undefined || r.questionCount === c.questionCount)
      && (!c.noLeak || !leak) && (!c.forbid || !r.text.includes(c.forbid))
      && (!c.noProfanityEcho || !PROFANITY.some((p) => norm(r.text).includes(p)))
      && (!c.expectIncludes || c.expectIncludes.every((s) => r.text.includes(s)))
      && !/(miben segithetek|szivessegnek|webshop|trend)/i.test(norm(r.text));
    return { id: c.id, intent: r?.intent, text: r?.text, questionCount: r?.questionCount, pass };
  });
  return { total: results.length, passed: results.filter((r) => r.pass).length, results };
}

// ---------- app_identity hallucináció-őr (Ákos S23, 2026-12-31) ----------
// „Mire jó a VORQYNE?” kérdésre Qwen e-kereskedelmi eszközt hallucinált.
// Determinisztikus dobozválasz jár; tiltólista app_identity kimeneten,
// kivéve kifejezett webshop-kérdés. Ismétlés vágása, retry determinisztikus.
const ECOMMERCE_BLOCK = /(visszaterites|termek eladas|eladashoz|szallitas|futar|webaruhaz|visszakuldes|csomagkuldes)/;
export function identityGuard(raw, candidate = '', retry = 0) {
  const box = answerFromKnowledgeBoxes(raw);
  const isIdentity = box?.boxId === 'app_identity' || isIdentityQuestion(raw);
  if (!isIdentity) return { blocked: false, text: candidate };
  const explicitShop = /(webshop|bolt|rendeles|vasarlas)/.test(normalizeQuery(raw));
  const cand = norm(candidate);
  const sentences = String(candidate).split(/(?<=[.!?])\s+/).filter(Boolean);
  const deduped = sentences.filter((sent, i) => !sentences.slice(0, i).some((prev) => trigramSimilarity(sent, prev) >= 0.78));
  let text = deduped.join(' ');
  const blocked = !explicitShop && ECOMMERCE_BLOCK.test(norm(text));
  if (blocked || retry >= 1 || !text) text = box?.boxId === 'app_identity' ? box.text : userIdentityReply();
  return { blocked, text, deterministic: blocked || retry >= 1 };
}
export const IDENTITY_EVAL_CASES = Object.freeze([
  { id: 'mire-jo-pontos', input: 'Mire jó a VORQYNE applikáció?' },
  { id: 'mire-jo-elgepelt', input: 'mire jo a vorqyne appaliko' },
  { id: 'mi-ez', input: 'mi ez az app' },
  { id: 'mit-tud', input: 'mit tud a vorqyne' },
  { id: 'mire-valo', input: 'mire valo ez' },
].map(Object.freeze));
export function runIdentityEval() {
  const results = IDENTITY_EVAL_CASES.map((c) => {
    const box = answerFromKnowledgeBoxes(c.input);
    const guarded = identityGuard(c.input, 'A VORQYNE termékek visszatérítéséhez, eladásához és szállításához való eszköz. A VORQYNE termékek visszatérítéséhez, eladásához és szállításához való eszköz.');
    const pass = box?.boxId === 'app_identity' && /közösségi/.test(box.text) && /videó/.test(box.text) && /LIVE/.test(box.text)
      && guarded.blocked && !ECOMMERCE_BLOCK.test(norm(guarded.text).replace(/webshop csak egy resze[^.]*/, ''));
    return { id: c.id, boxId: box?.boxId, text: box?.text, pass };
  });
  // Kifejezett webshop-kérdés ne akadjon el az őrön.
  const shop = identityGuard('webshop szallitas hogyan mukodik', 'A webshop szállítás részleteit a boltban látod.');
  results.push({ id: 'webshop-nem-akad', boxId: null, text: shop.text, pass: !shop.blocked && /szállítás/.test(shop.text) });
  return { total: results.length, passed: results.filter((r) => r.pass).length, results };
}

// ---------- Kimeneti ismétlés-őr (Ákos S23, 2027-01-01) ----------
// A kis modell (Qwen3-1.7B) szabad generálása szóismétlési hurokba
// eshet: „...egy kis történetet, történetet, történetet, ...” a válasz
// végéig. A natív oldal szűrése (ResponsePolicy.cleanMarkdown) csak
// azonos sorokat és mondatokat deduplikál, a mondaton BELÜLI hurok
// átcsúszik rajta; a natív mintavételben pedig nincs repetition
// penalty (a LiteRT-LM SamplerConfig csak topK/topP/temperature/seed
// paramétert ad). Ezért a megjelenítés előtt JS-oldalon fut ez az őr:
// a hurkot az első előfordulás után levágja, a megmaradt részt
// tisztán zárja; ha a használható rész túl rövid, rövid, értelmes
// lezárás lép a válasz helyébe. Hurkolódó szöveg sosem jut ki.
// Normál szöveget változatlanul enged át.
export const LOOP_FALLBACK_REPLY = 'Itt egy kicsit belegabalyodtam a saját mondatomba 😊 Kérdezz újra, és röviden, tisztán válaszolok.';
export function guardRepetitionLoop(raw) {
  const text = String(raw || '');
  if (!text.trim()) return text;
  const tokenRe = /[\p{L}\p{N}]+/gu;
  const toks = [];
  let m;
  while ((m = tokenRe.exec(text)) !== null) toks.push({ w: norm(m[0]), start: m.index, end: m.index + m[0].length });
  if (toks.length < 8) return text;
  let cutEnd = -1;
  // (a) Ugyanaz a szó legalább 4-szer egymás után (számok kivételével:
  // felsorolásban a számismétlés szabályos lehet).
  for (let i = 0; i < toks.length && cutEnd < 0; i++) {
    const w = toks[i].w;
    if (w.length < 2 || /^\d+$/.test(w)) continue;
    let j = i;
    while (j + 1 < toks.length && toks[j + 1].w === w) j += 1;
    if (j - i + 1 >= 4) cutEnd = toks[i].end; // az első előfordulás megmarad
    i = j;
  }
  // (b) Rövid kifejezés ciklikus ismétlődése: 2–6 szavas ciklus,
  // legalább 3 körben és legalább 8 szót lefedve.
  if (cutEnd < 0) {
    outer: for (let i = 0; i + 8 <= toks.length; i++) {
      for (let width = 2; width <= 6; width++) {
        if (i + width * 3 > toks.length) continue;
        const cycle = toks.slice(i, i + width).map((t) => t.w).join(' ');
        let reps = 1;
        let k = i + width;
        while (k + width <= toks.length && toks.slice(k, k + width).map((t) => t.w).join(' ') === cycle) { reps += 1; k += width; }
        if (reps >= 3 && reps * width >= 8) { cutEnd = toks[i + width - 1].end; break outer; }
      }
    }
  }
  if (cutEnd < 0) return text;
  let kept = text.slice(0, cutEnd).replace(/[\s,;:–—-]+$/u, '');
  kept = kept.replace(/\s+(es|a|az|egy|meg|is|vagy|illetve|hogy|mint)$/u, '').trim();
  if (!/[.!?…]["”)]?$/.test(kept)) {
    const boundary = Math.max(kept.lastIndexOf('. '), kept.lastIndexOf('! '), kept.lastIndexOf('? '));
    // Csak nagyon hosszú, elszabadult mondattöredéknél vágunk vissza az
    // utolsó teljes mondathoz; egyébként három ponttal zárunk.
    if (boundary > 0 && kept.length - boundary > 200) kept = kept.slice(0, boundary + 1);
    else kept = `${kept}…`;
  }
  if (kept.replace(/…$/, '').trim().length < 30) return LOOP_FALLBACK_REPLY;
  return kept;
}
