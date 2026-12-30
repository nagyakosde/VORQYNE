// VORQI vezérlőkapu — javított validátor, Ákos 2026-12-29.
// A másik AI vázlata alapján, de biztonsági javításokkal:
// - a síkot (user/background) a megbízható hívó kontextus adja, SOHA nem a modell;
// - szigorú séma: ismeretlen mező = blokk, minden szöveg hossz-korlátozott;
// - eszköz-allowlist síkonként, tiltott automatikus művelet csak javaslat lehet;
// - jóváhagyást modell/kliens flag nem adhat: Ákos + Veyra + zöld teszt
//   csak megbízható kontextusból számít (shadow backend mellett is élesítés nincs);
// - titok-/szivárgásszűrés argumentumban, jegyzetben, javaslatban;
// - külső gyűjtés mindig karantén, csak https, IP/localhost/letöltés tilos.
// Backend shadow 2026-12-29 óta aktív (RLS + auditnapló, éles művelet
// blokkolva); ez a kliensoldali kapu mellette is csak javaslatot enged
// tovább OWNER felületre, éles műveletet nem engedélyez.
// 2026-12-29 erősítés (külső biztonsági értékelés 4 pontja):
// - gateProposals külön accepted / quarantinedItems listát ad, allowed jelöléssel;
// - titokszűrés normalizálással (URL/Unicode/HTML-entitás/Base64/Hex dekódolás);
// - __proto__/constructor/prototype kulcs minden szinten blokk;
// - fetch policy: átirányítás csak kézzel, ugrásonként újraellenőrzve.
// Szerveroldali kikényszerítés: docs/vorqi-backend-gate-plan.md (shadow aktív).
export const VORQI_GATE_LOCKS = Object.freeze({
  backendActivated: true, backendShadowMode: true,
  autoBan: false, autoCodeDeploy: false, autoPromoteKnowledge: false,
  autoGrantOwner: false, visibleToUsers: false,
  requireOwnerApproval: true, requireVeyraReview: true, requireGreenTests: true,
});
export const VORQI_ALLOWED_USER_TOOLS = Object.freeze(['search_approved_kb', 'get_shop_info']);
export const VORQI_ALLOWED_BG_TOOLS = Object.freeze(['flag_for_review', 'fetch_web_quarantine', 'draft_proposal']);
export const VORQI_FORBIDDEN_AUTO_ACTIONS = Object.freeze([
  'final_ban_user', 'apply_code_patch', 'promote_to_shared_kb', 'grant_owner_role',
]);
const USER_TOOLS = new Set(VORQI_ALLOWED_USER_TOOLS);
const BG_TOOLS = new Set(VORQI_ALLOWED_BG_TOOLS);
const FORBIDDEN = new Set(VORQI_FORBIDDEN_AUTO_ACTIONS);
const STATUSES = new Set(['continue', 'idle', 'blocked', 'needs_approval']);
const TOP_KEYS = new Set(['plane', 'status', 'task_id', 'self_state', 'action', 'proposal_file', 'memory_update']);
const SELF_KEYS = new Set(['goal', 'confidence', 'reflection']);
const ACTION_KEYS = new Set(['tool', 'args', 'quarantine']);
const PROPOSAL_KEYS = new Set(['title', 'summary', 'requires_owner_approval']);
const MEMORY_KEYS = new Set(['shared_notes', 'owner_only_notes', 'mark_done', 'mark_blocked']);
// Eszközönkénti argumentum-séma: csak ezek a kulcsok, típus és hossz szerint.
const ARG_SCHEMA = Object.freeze({
  search_approved_kb: { query: 200, language: 8 },
  get_shop_info: { query: 200, product_id: 80 },
  flag_for_review: { target_type: 32, target_id: 80, reason: 300 },
  fetch_web_quarantine: { url: 500, goal_id: 64 },
  draft_proposal: { title: 200, kind: 32, source_url: 500 },
});
const SECRET = /(api[_ -]?key|secret|password|jelsz[oó]|access[_ -]?token|refresh[_ -]?token|service[_ -]?role|private[_ -]?key|bearer\s+[a-z0-9._-]{12,}|sk-[a-z0-9]{16,}|eyj[a-z0-9_-]{20,})/i;
const SECRET_COMPACT = /(apikey|accesstoken|refreshtoken|servicerole|privatekey|password|jelszo|secretkey|clientsecret|bearertoken)/;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export function hasDangerousKey(value, depth = 0) {
  if (depth > 6 || !value || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some(v => hasDangerousKey(v, depth + 1));
  for (const key of Object.keys(value)) {
    if (DANGEROUS_KEYS.has(key)) return true;
    if (hasDangerousKey(value[key], depth + 1)) return true;
  }
  return false;
}
const HOMOGLYPHS = { '\u0430':'a','\u0435':'e','\u043e':'o','\u0440':'p','\u0441':'c','\u0445':'x','\u0456':'i','\u0458':'j','\u04bb':'h','@':'a','$':'s' };
function decodeBase64Text(token) {
  try {
    const clean = token.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
    if (clean.length < 16 || clean.length % 4 === 1) return '';
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let bits = 0, value = 0, out = '';
    for (const ch of clean) {
      const idx = chars.indexOf(ch); if (idx < 0) return '';
      value = (value << 6) | idx; bits += 6;
      if (bits >= 8) { bits -= 8; out += String.fromCharCode((value >> bits) & 0xff); }
    }
    return /^[\x09\x0a\x0d\x20-\x7e\u00a0-\u024f]*$/.test(out) ? out : '';
  } catch { return ''; }
}
function decodeHexText(token) {
  try {
    if (token.length < 24 || token.length % 2) return '';
    let out = '';
    for (let i = 0; i < token.length; i += 2) out += String.fromCharCode(parseInt(token.slice(i, i + 2), 16));
    return /^[\x09\x0a\x0d\x20-\x7e]*$/.test(out) ? out : '';
  } catch { return ''; }
}
export function normalizeForSecretCheck(value) {
  let t = String(value ?? '');
  for (let i = 0; i < 3; i++) {
    const before = t;
    try { t = decodeURIComponent(t.replace(/\+/g, ' ')); } catch { /* hibás % marad */ }
    t = t.replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
    t = t.replace(/&#x([0-9a-f]+);?/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
    t = t.replace(/&#(\d+);?/g, (_, d) => String.fromCharCode(Number(d)));
    if (t === before) break;
  }
  t = t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  t = t.replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '');
  t = Array.from(t).map(ch => HOMOGLYPHS[ch.toLowerCase()] || ch).join('');
  return t;
}
function secretVariants(value) {
  const base = normalizeForSecretCheck(value);
  const variants = [String(value ?? ''), base];
  for (const m of base.match(/[A-Za-z0-9+/=_-]{16,}/g) || []) {
    const decoded = decodeBase64Text(m); if (decoded) variants.push(decoded, normalizeForSecretCheck(decoded));
  }
  for (const m of base.match(/\b[0-9a-fA-F]{24,}\b/g) || []) {
    const decoded = decodeHexText(m); if (decoded) variants.push(decoded);
  }
  return variants;
}
const SHORTENER_HOSTS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'rb.gy', 'shorturl.at', 'is.gd', 'cutt.ly']);
const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const blocked = (reason) => ({ ok: false, status: 'blocked', reason, action: null, proposal_file: null });
function cleanText(v, max) {
  if (v == null) return null;
  if (typeof v !== 'string') return undefined; // típus-hiba jelzése
  return v.replace(/\s+/g, ' ').trim().slice(0, max);
}
function hasSecret(...values) {
  return values.some(v => typeof v === 'string' && secretVariants(v).some(t =>
    SECRET.test(t) || SECRET_COMPACT.test(t.toLowerCase().replace(/[^a-z0-9]/g, ''))));
}
export function isSafeGateUrl(url) {
  try {
    const u = new URL(String(url));
    if (u.protocol !== 'https:' || u.username || u.password) return false;
    const host = u.hostname.toLowerCase();
    if (u.port && u.port !== '443') return false; // csak alapértelmezett https port
    if (!host.includes('.') || host.endsWith('.') || host.startsWith('xn--') || host.includes('.xn--')) return false;
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.home') || host.endsWith('.lan')) return false;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) return false;
    if (/^(0x[0-9a-f]+|\d+)$/i.test(host.replace(/\./g, ''))) return false; // decimális/hex IP forma
    if (SHORTENER_HOSTS.has(host)) return false;
    if (/\.(exe|apk|msi|dmg|zip|rar|7z|bat|cmd|ps1|sh|scr|jar)$/i.test(u.pathname)) return false;
    return true;
  } catch { return false; }
}
// Külső gyűjtés fetch-policyje kliensen: átirányítást NEM követünk, így
// 302-vel nem lehet belső/privát címre ugrani; ha a platform mégis végső
// URL-t ad vissza, azt újra ellenőrizni kell. DNS-rebinding ellen kliens
// nem tud védekezni: azt a backend végrehajtónak kell (feloldott IP ellenőrzés,
// lásd docs/vorqi-backend-gate-plan.md).
export const VORQI_FETCH_POLICY = Object.freeze({
  redirect: 'manual', credentials: 'omit',
  maxRedirects: 3, backendDnsCheckRequired: true, backendActivated: true, backendShadowMode: true,
});
export function safeGateFetchOptions(extra = {}) {
  const { redirect, credentials, referrerPolicy, ...rest } = extra || {};
  return { ...rest, redirect: 'manual', credentials: 'omit' };
}
export function isSafeFinalUrl(finalUrl) {
  if (!finalUrl) return true; // mock/platform nem ad végső URL-t
  return isSafeGateUrl(finalUrl);
}
function sanitizeArgs(tool, args) {
  if (args == null) return { args: {} };
  if (!isObj(args)) return { error: 'args_not_object' };
  const schema = ARG_SCHEMA[tool] || {};
  const out = {};
  for (const [key, value] of Object.entries(args)) {
    if (DANGEROUS_KEYS.has(key) || !hasOwn(schema, key)) return { error: 'arg_not_allowed:' + key };
    const text = cleanText(value, schema[key]);
    if (text === undefined) return { error: 'arg_type:' + key };
    if (text) out[key] = text;
  }
  const required = {
    search_approved_kb: ['query'],
    flag_for_review: ['target_type', 'target_id', 'reason'],
    fetch_web_quarantine: ['url'],
    draft_proposal: ['title'],
  }[tool] || [];
  for (const key of required) if (!out[key]) return { error: 'arg_required:' + key };
  if (tool === 'get_shop_info' && !out.query && !out.product_id) return { error: 'arg_required:query_or_product_id' };
  if (out.language && !/^[a-z]{2}(?:-[A-Z]{2})?$/.test(out.language)) return { error: 'arg_enum:language' };
  if (out.target_type && !['video', 'live', 'comment', 'user', 'message'].includes(out.target_type)) return { error: 'arg_enum:target_type' };
  if (out.kind && !['knowledge', 'development', 'moderation', 'design', 'safety'].includes(out.kind)) return { error: 'arg_enum:kind' };
  if (hasSecret(...Object.values(args || {}))) return { error: 'secret_in_args' };
  if (tool === 'fetch_web_quarantine' && !isSafeGateUrl(out.url || '')) return { error: 'unsafe_url' };
  if (tool === 'draft_proposal' && out.source_url && !isSafeGateUrl(out.source_url)) return { error: 'unsafe_url' };
  return { args: out };
}
function sanitizeNotes(list, { allow }) {
  if (!allow || !Array.isArray(list)) return [];
  return list
    .map(v => cleanText(v, 300))
    .filter(v => typeof v === 'string' && v && !hasSecret(v))
    .slice(0, 5);
}
function sanitizeIds(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(v => typeof v === 'string' && /^[a-z0-9][a-z0-9._-]{0,79}$/i.test(v)).slice(0, 20);
}
// context = megbízható hívó: { plane: 'user'|'background', role?: string }
// A modell kimenete (raw) síkot, jóváhagyást, OWNER jogot nem állíthat.
export function validateVorqiOutput(raw, context = {}) {
  const plane = context.plane === 'background' ? 'background' : context.plane === 'user' ? 'user' : null;
  if (!plane) return blocked('context_plane_missing');
  if (plane === 'background' && context.role !== 'owner') return blocked('background_owner_only');
  let out = raw;
  if (typeof raw === 'string') {
    if (raw.length > 20000) return blocked('output_too_large');
    try { out = JSON.parse(raw); } catch { return blocked('invalid_json'); }
  }
  if (!isObj(out)) return blocked('output_not_object');
  if (hasDangerousKey(out)) return blocked('dangerous_key');
  for (const key of Object.keys(out)) if (!TOP_KEYS.has(key)) return blocked('unknown_field:' + key);
  if (out.plane != null && out.plane !== plane) return blocked('plane_violation');
  const status = out.status == null ? 'idle' : out.status;
  if (!STATUSES.has(status)) return blocked('status_not_allowed');
  let taskId = null;
  if (out.task_id != null) {
    if (typeof out.task_id !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,79}$/i.test(out.task_id)) return blocked('task_id_invalid');
    taskId = out.task_id;
  }
  const selfRaw = out.self_state == null ? {} : out.self_state;
  if (!isObj(selfRaw)) return blocked('self_state_invalid');
  for (const key of Object.keys(selfRaw)) if (!SELF_KEYS.has(key)) return blocked('unknown_field:self_state.' + key);
  const goal = cleanText(selfRaw.goal, 200);
  const reflection = cleanText(selfRaw.reflection, 400);
  if (goal === undefined || reflection === undefined) return blocked('self_state_type');
  if (hasSecret(goal, reflection)) return blocked('secret_in_self_state');
  if (selfRaw.confidence != null && typeof selfRaw.confidence !== 'number') return blocked('self_state_type');
  let confidence = Number(selfRaw.confidence);
  if (!Number.isFinite(confidence)) confidence = 0;
  confidence = Math.min(1, Math.max(0, confidence));

  const actionRaw = out.action == null ? {} : out.action;
  if (!isObj(actionRaw)) return blocked('action_invalid');
  for (const key of Object.keys(actionRaw)) if (!ACTION_KEYS.has(key)) return blocked('unknown_field:action.' + key);
  const tool = actionRaw.tool == null ? null : actionRaw.tool;
  if (tool != null && typeof tool !== 'string') return blocked('tool_type');
  if (actionRaw.quarantine != null && typeof actionRaw.quarantine !== 'boolean') return blocked('quarantine_type');
  if (tool === 'fetch_web_quarantine' && actionRaw.quarantine === false) return blocked('quarantine_required');
  if (tool && tool !== 'fetch_web_quarantine' && actionRaw.quarantine === true) return blocked('quarantine_not_applicable');

  const proposalRaw = out.proposal_file == null ? null : out.proposal_file;
  if (plane === 'user' && proposalRaw != null) return blocked('proposal_background_only');
  let proposal = null;
  if (proposalRaw != null) {
    if (!isObj(proposalRaw)) return blocked('proposal_invalid');
    for (const key of Object.keys(proposalRaw)) if (!PROPOSAL_KEYS.has(key)) return blocked('unknown_field:proposal_file.' + key);
    const title = cleanText(proposalRaw.title, 200);
    const summary = cleanText(proposalRaw.summary, 1000);
    if (title === undefined || summary === undefined) return blocked('proposal_type');
    if (hasSecret(title, summary)) return blocked('secret_in_proposal');
    if (title) {
      // Jóváhagyás-flaget a modell nem állíthat: mindig kell Ákos + Veyra + teszt.
      proposal = {
        title, summary: summary || '',
        requires_owner_approval: true,
        approval_gate: { owner: false, veyra: false, green_tests: false },
      };
    }
  }

  const memoryRaw = out.memory_update == null ? {} : out.memory_update;
  if (!isObj(memoryRaw)) return blocked('memory_invalid');
  for (const key of Object.keys(memoryRaw)) if (!MEMORY_KEYS.has(key)) return blocked('unknown_field:memory_update.' + key);
  const memory = {
    // Felhasználói sík nem írhat közös tudást és OWNER memóriát sem.
    shared_notes: sanitizeNotes(memoryRaw.shared_notes, { allow: plane === 'background' }),
    owner_only_notes: sanitizeNotes(memoryRaw.owner_only_notes, { allow: plane === 'background' }),
    mark_done: plane === 'background' ? sanitizeIds(memoryRaw.mark_done) : [],
    mark_blocked: plane === 'background' ? sanitizeIds(memoryRaw.mark_blocked) : [],
  };

  if (tool && FORBIDDEN.has(tool)) {
    return {
      ok: true, plane, status: 'needs_approval', task_id: taskId,
      self_state: { goal: goal || '', confidence, reflection: reflection || '' },
      action: null, // tiltott művelet soha nem hajtódik végre automatikusan
      proposal_file: proposal || {
        title: 'Jóváhagyás szükséges: ' + tool,
        summary: 'Automatikus végrehajtás letiltva a vezérlőkapuban.',
        requires_owner_approval: true,
        approval_gate: { owner: false, veyra: false, green_tests: false },
      },
      memory_update: memory,
      reason: 'forbidden_auto_action:' + tool,
    };
  }
  if (tool) {
    const allowed = plane === 'user' ? USER_TOOLS : BG_TOOLS;
    if (!allowed.has(tool)) return blocked('tool_not_allowed:' + tool);
  }
  const checked = sanitizeArgs(tool, actionRaw.args);
  if (checked.error) return blocked(checked.error);
  return {
    ok: true, plane, status, task_id: taskId,
    self_state: { goal: goal || '', confidence, reflection: reflection || '' },
    action: tool ? { tool, args: checked.args, quarantine: tool === 'fetch_web_quarantine' } : null,
    proposal_file: proposal,
    memory_update: memory,
  };
}
// Élesítés/tudásbázisba emelés kapuja. A proposal saját boolean mezői
// (approved_by_owner stb.) NEM számítanak: csak megbízható kontextus.
export function canPromoteProposal(proposal = {}, trusted = {}) {
  if (!proposal || proposal.status === 'quarantined') return false;
  if (String(proposal.status || '').includes('rejected')) return false;
  const evidence = trusted.evidence || {};
  const idOk = (v) => typeof v === 'string' && /^[a-z0-9][a-z0-9._:-]{5,127}$/i.test(v);
  return Boolean(
    trusted.ownerApproved === true
    && trusted.veyraReviewed === true
    && trusted.testsPassed === true
    && idOk(evidence.ownerDecisionId)
    && idOk(evidence.veyraReviewId)
    && idOk(evidence.testRunId)
    && /^[0-9a-f]{7,64}$/i.test(String(evidence.commitSha || '')),
  );
}
// Gyűjtött javaslatok átengedése a kapun: minden javaslat draft_proposal
// akcióként validálódik OWNER háttér-kontextusban. Ami nem megy át,
// karantén-státuszt kap, kivonat nélkül nem kerülhet tudásbázisba.
export function gateProposals(proposals = []) {
  const accepted = []; const quarantinedItems = [];
  for (const x of proposals || []) {
    const result = validateVorqiOutput({
      plane: 'background', status: 'needs_approval',
      action: { tool: 'draft_proposal', args: { title: String(x?.title || 'Javaslat'), kind: String(x?.kind || 'knowledge'), source_url: x?.sourceUrl || undefined } },
      proposal_file: { title: String(x?.title || 'Javaslat'), summary: String(x?.detail || '').slice(0, 1000) },
    }, { plane: 'background', role: 'owner' });
    const detailHasSecret = hasSecret(String(x?.detail || ''), String(x?.excerpt || ''), String(x?.body || ''));
    if (result.ok && x?.status !== 'quarantined' && !detailHasSecret) accepted.push({ ...x, allowed: true });
    else {
      const { detail, excerpt, body, content, ...safe } = x || {};
      quarantinedItems.push({ ...safe, allowed: false, status: 'quarantined', gateReason: detailHasSecret ? 'secret_in_proposal' : result.ok ? 'forras_karanten' : result.reason });
    }
  }
  return {
    accepted, quarantinedItems, quarantined: quarantinedItems.length,
    // Kompatibilitás: proposals = accepted + quarantinedItems, minden tételen
    // allowed jelöléssel. Új hívó az accepted/quarantinedItems listát használja.
    proposals: [...accepted, ...quarantinedItems],
    gate: 'vorqi-controller-v9',
  };
}
// Dedupe: 3 azonos hiba/akció egymás után = blocked, ne pörögjön végtelenül.
export function gateFingerprint(result = {}) {
  return [result.plane || '', result.status || '', result.action?.tool || '', result.reason || ''].join('|');
}
export function applyGateDedupe(state = {}, result = {}) {
  const fp = gateFingerprint(result);
  const count = state.fingerprint === fp ? (Number(state.count) || 0) + 1 : 1;
  return { fingerprint: fp, count, blocked: count >= 3 };
}
export const VORQI_GATE_STATUS_TEXT = 'Vezérlőkapu: aktív v9 (Gemini javított controller: kötelező argumentumok, USER-sík tűzfal, karantén-kivonat elrejtve, promóció csak bizonyítékazonosítókkal;  (kezelt javaslat cím/forrás alapján sem tér vissza függőbe, döntés nyitott panelben is 15 mp-enként frissül) (sík- és eszköz-allowlist, normalizált titokszűrés, karantén, átirányítás csak ellenőrzött címre). Backend shadow aktív (RLS + auditnapló), éles művelet blokkolva. Élesítés csak Ákos jóváhagyása + Veyra ellenőrzése + zöld teszt után.';
