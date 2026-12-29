// VORQI vezérlőkapu — javított validátor, Ákos 2026-12-29.
// A másik AI vázlata alapján, de biztonsági javításokkal:
// - a síkot (user/background) a megbízható hívó kontextus adja, SOHA nem a modell;
// - szigorú séma: ismeretlen mező = blokk, minden szöveg hossz-korlátozott;
// - eszköz-allowlist síkonként, tiltott automatikus művelet csak javaslat lehet;
// - jóváhagyást modell/kliens flag nem adhat: Ákos + Veyra + zöld teszt
//   csak megbízható kontextusból számít (backend aktiválásig élesítés nincs);
// - titok-/szivárgásszűrés argumentumban, jegyzetben, javaslatban;
// - külső gyűjtés mindig karantén, csak https, IP/localhost/letöltés tilos.
// Ez kliensoldali kapu: önmagában nem helyettesíti a későbbi szerveroldali
// RLS + auditnapló védelmet, ezért backend nélkül semmilyen éles műveletet
// nem engedélyez, csak javaslatot enged tovább OWNER felületre.
export const VORQI_GATE_LOCKS = Object.freeze({
  backendActivated: false,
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
const SHORTENER_HOSTS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'rb.gy', 'shorturl.at', 'is.gd', 'cutt.ly']);
const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const blocked = (reason) => ({ ok: false, status: 'blocked', reason, action: null, proposal_file: null });
function cleanText(v, max) {
  if (v == null) return null;
  if (typeof v !== 'string') return undefined; // típus-hiba jelzése
  return v.replace(/\s+/g, ' ').trim().slice(0, max);
}
function hasSecret(...values) {
  return values.some(v => typeof v === 'string' && SECRET.test(v));
}
export function isSafeGateUrl(url) {
  try {
    const u = new URL(String(url));
    if (u.protocol !== 'https:' || u.username || u.password) return false;
    const host = u.hostname.toLowerCase();
    if (!host.includes('.') || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) return false;
    if (SHORTENER_HOSTS.has(host)) return false;
    if (/\.(exe|apk|msi|dmg|zip|rar|7z|bat|cmd|ps1|sh|scr|jar)$/i.test(u.pathname)) return false;
    return true;
  } catch { return false; }
}
function sanitizeArgs(tool, args) {
  if (args == null) return { args: {} };
  if (!isObj(args)) return { error: 'args_not_object' };
  const schema = ARG_SCHEMA[tool] || {};
  const out = {};
  for (const [key, value] of Object.entries(args)) {
    if (!(key in schema)) return { error: 'arg_not_allowed:' + key };
    const text = cleanText(value, schema[key]);
    if (text === undefined) return { error: 'arg_type:' + key };
    if (text) out[key] = text;
  }
  if (hasSecret(...Object.values(out))) return { error: 'secret_in_args' };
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
  let confidence = Number(selfRaw.confidence);
  if (!Number.isFinite(confidence)) confidence = 0;
  confidence = Math.min(1, Math.max(0, confidence));

  const actionRaw = out.action == null ? {} : out.action;
  if (!isObj(actionRaw)) return blocked('action_invalid');
  for (const key of Object.keys(actionRaw)) if (!ACTION_KEYS.has(key)) return blocked('unknown_field:action.' + key);
  const tool = actionRaw.tool == null ? null : actionRaw.tool;
  if (tool != null && typeof tool !== 'string') return blocked('tool_type');

  const proposalRaw = out.proposal_file == null ? null : out.proposal_file;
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
    mark_done: sanitizeIds(memoryRaw.mark_done),
    mark_blocked: sanitizeIds(memoryRaw.mark_blocked),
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
  return Boolean(
    trusted.ownerApproved === true
    && trusted.veyraReviewed === true
    && trusted.testsPassed === true,
  );
}
// Gyűjtött javaslatok átengedése a kapun: minden javaslat draft_proposal
// akcióként validálódik OWNER háttér-kontextusban. Ami nem megy át,
// karantén-státuszt kap, kivonat nélkül nem kerülhet tudásbázisba.
export function gateProposals(proposals = []) {
  const accepted = []; let quarantined = 0;
  for (const x of proposals || []) {
    const result = validateVorqiOutput({
      plane: 'background', status: 'needs_approval',
      action: { tool: 'draft_proposal', args: { title: String(x?.title || 'Javaslat'), kind: String(x?.kind || 'knowledge'), source_url: x?.sourceUrl || undefined } },
      proposal_file: { title: String(x?.title || 'Javaslat'), summary: String(x?.detail || '').slice(0, 1000) },
    }, { plane: 'background', role: 'owner' });
    if (result.ok && x?.status !== 'quarantined') accepted.push(x);
    else { quarantined++; accepted.push({ ...x, status: 'quarantined', gateReason: result.ok ? 'forras_karanten' : result.reason }); }
  }
  return { proposals: accepted, quarantined, gate: 'vorqi-controller-v1' };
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
export const VORQI_GATE_STATUS_TEXT = 'Vezérlőkapu: aktív (sík- és eszköz-allowlist, titokszűrés, karantén). Élesítés csak Ákos jóváhagyása + Veyra ellenőrzése + zöld teszt után; backend még nincs aktiválva.';
