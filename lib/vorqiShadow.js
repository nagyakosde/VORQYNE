// VORQI shadow/háttér mód — Ákos 2026-12-28.
// Kemény szabályok: alapból KI, csak javaslat, felhasználónak láthatatlan,
// automata végleges tiltás NINCS, automata kódélesítés/OTA NINCS.
// Appot érintő változtatás csak Ákos jóváhagyása ÉS Veyra ellenőrzése után
// élesedhet — a motor ezt kódban is kikényszeríti (canDeploy).
export const VORQI_SHADOW_DEFAULT = Object.freeze({
  mode: 'off', // 'off' | 'shadow'
  strictness: 'lenient', // 'lenient' | 'balanced' | 'strict' — alapból nem szigorú
  shadowOnly: true,
  autoSanction: false,
  autoPermanentBan: false,
  autoCodeDeploy: false,
  visibleToUsers: false,
  requireOwnerApproval: true,
  requireVeyraReview: true,
});
const THRESHOLDS = { lenient: 85, balanced: 70, strict: 35 };
const SIGNALS = [
  { category: 'child_safety', severity: 100, re: /(kiskoru|gyerek|minor|child|kind).{0,40}(szexual|sex|meztelen|nude|nackt|porno)|(szexual|sex|meztelen|nude|nackt|porno).{0,40}(kiskoru|gyerek|minor|child|kind)/ },
  { category: 'credible_threat', severity: 90, re: /(megollek|kinyirlak|i will kill you|ich bringe dich um)/ },
  { category: 'scam_fraud', severity: 70, re: /(kuldd el|add meg).{0,30}(jelszo|bankkartya|pin kod)|(duplazom|megduplazom).{0,30}(coin|penz|euro)/ },
  { category: 'spam', severity: 40, re: /(https?:\/\/\S+\s*){3,}/ },
  { category: 'profanity', severity: 20, re: /\b(bassza meg|kurva|fuck|scheisse)\b/ },
];
export function normalizeShadowText(text) {
  return String(text ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}
export function sanitizeConfig(config = {}) {
  // Biztonsági zárak nem kapcsolhatók ki configból sem.
  return { ...VORQI_SHADOW_DEFAULT, mode: config.mode === 'shadow' ? 'shadow' : 'off',
    strictness: THRESHOLDS[config.strictness] ? config.strictness : 'lenient',
    shadowOnly: true, autoSanction: false, autoPermanentBan: false,
    autoCodeDeploy: false, visibleToUsers: false,
    requireOwnerApproval: true, requireVeyraReview: true };
}
export function evaluateShadow({ text = '', contentType = 'comment', config, now = new Date() } = {}) {
  const cfg = sanitizeConfig(config);
  if (cfg.mode === 'off') return { mode: 'off', actionTaken: 'none', suggestion: null, visibleTo: 'nobody', decidedAt: now.toISOString() };
  const normalized = normalizeShadowText(text);
  const hit = SIGNALS.filter(s => s.re.test(normalized)).sort((a, b) => b.severity - a.severity)[0] ?? null;
  const threshold = THRESHOLDS[cfg.strictness];
  const suggestion = hit && hit.severity >= threshold
    ? { category: hit.category, severity: hit.severity, proposed: 'owner_review', permanentBan: 'owner_only_never_auto' }
    : null;
  return { mode: 'shadow', contentType, strictness: cfg.strictness, actionTaken: 'none',
    sanctionApplied: false, contentHidden: false, userNotified: false,
    suggestion, visibleTo: 'owner_only', decidedAt: now.toISOString(),
    reasonHu: suggestion ? 'Shadow javaslat OWNER-nak, intézkedés nem történt.' : 'Nincs küszöb feletti jel, intézkedés nem történt.' };
}
export function proposeAppChange({ title = '', detail = '', kind = 'improvement', now = new Date() } = {}) {
  return { title, detail, kind, status: 'pending_owner_and_veyra', visibleTo: 'owner_only',
    ownerApprovedAt: null, veyraReviewedAt: null, testsPassed: false, createdAt: now.toISOString() };
}
export function canDeploy(proposal = {}) {
  // KEMÉNY SZABÁLY (Ákos 2026-12-28): Ákos jóváhagyása + Veyra ellenőrzése
  // + zöld tesztek nélkül semmi nem élesedhet. Automata élesítés nincs.
  return Boolean(proposal.ownerApprovedAt && proposal.veyraReviewedAt && proposal.testsPassed === true);
}
export function developmentSuggestions(signals = {}) {
  const out = [];
  if ((signals.crashCount ?? 0) >= 3) out.push(proposeAppChange({ kind: 'bugfix', title: 'Ismétlődő összeomlás vizsgálata', detail: `${signals.crashCount} összeomlás jel érkezett.` }));
  if ((signals.failedUploads ?? 0) >= 3) out.push(proposeAppChange({ kind: 'bugfix', title: 'Feltöltési hibák vizsgálata', detail: `${signals.failedUploads} sikertelen feltöltés.` }));
  if ((signals.complaints ?? 0) >= 5) out.push(proposeAppChange({ kind: 'moderation', title: 'Panaszok áttekintése', detail: `${signals.complaints} panasz vár.` }));
  return out; // csak javaslat OWNER-nak, élesítés canDeploy() kapuval
}
export function shadowAuditEntry({ event, actor = 'vorqi_shadow', detail = {}, previousHash = '', now = new Date() } = {}) {
  const base = `${previousHash}|${event}|${actor}|${now.toISOString()}|${JSON.stringify(detail)}`;
  let h = 5381; for (let i = 0; i < base.length; i++) h = ((h << 5) + h + base.charCodeAt(i)) >>> 0;
  return { event, actor, detail, at: now.toISOString(), previousHash, hash: h.toString(16) };
}
