// VORQI vegyes gyűjtés — Ákos 2026-12-29: Wi-Fi és mobilnet is, óránként, napi napló.
// Csak javaslat + karantén, automata beépítés nincs. Háttérben az Android megállíthatja
// az appot, ezért nyitáskor/előtérben óránkénti ellenőrzés és pótlás történik.
export const VORQI_MIXED_COLLECT_KEY = '@vorqyne/vorqi-mixed-collect';
export const VORQI_MIXED_LIMITS = Object.freeze({
  intervalMs: 60 * 60 * 1000,
  maxPerRun: 2,
  maxPerGoal: 1,
  dailyProposalCap: 24,
  logDays: 14,
});
export const VORQI_MIXED_LOCKS = Object.freeze({
  wifiOnly: false, mobileAllowed: true, autoApplyKnowledge: false,
  autoCodeDeploy: false, autoSanction: false, visibleToUsers: false,
});
export function defaultMixedState() {
  return { enabled: true, lastRunAt: null, days: {} };
}
export function sanitizeMixedState(raw) {
  const base = defaultMixedState();
  if (!raw || typeof raw !== 'object') return base;
  const days = {};
  for (const [day, v] of Object.entries(raw.days || {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !v || typeof v !== 'object') continue;
    days[day] = {
      runs: Math.max(0, Number(v.runs) || 0),
      fresh: Math.max(0, Number(v.fresh) || 0),
      quarantined: Math.max(0, Number(v.quarantined) || 0),
      skipped: Math.max(0, Number(v.skipped) || 0),
      errors: Math.max(0, Number(v.errors) || 0),
      sources: Array.isArray(v.sources) ? v.sources.filter(s => typeof s === 'string').slice(0, 40) : [],
      lastErrors: Array.isArray(v.lastErrors) ? v.lastErrors.filter(s => typeof s === 'string').map(s => s.slice(0, 160)).slice(0, 4) : [],
      lastRunAt: typeof v.lastRunAt === 'string' ? v.lastRunAt : null,
      lastFresh: Math.max(0, Number(v.lastFresh) || 0),
      lastSkipped: Math.max(0, Number(v.lastSkipped) || 0),
      lastErrorCount: Math.max(0, Number(v.lastErrorCount) || 0),
    };
  }
  return { enabled: raw.enabled !== false, lastRunAt: typeof raw.lastRunAt === 'string' ? raw.lastRunAt : null, days };
}
export function dayKey(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function isMixedDue(state, now = new Date()) {
  const s = sanitizeMixedState(state);
  if (!s.enabled) return false;
  const today = s.days[dayKey(now)];
  if (today && today.fresh >= VORQI_MIXED_LIMITS.dailyProposalCap) return false;
  if (!s.lastRunAt) return true;
  const last = Date.parse(s.lastRunAt);
  return !Number.isFinite(last) || now.getTime() - last >= VORQI_MIXED_LIMITS.intervalMs;
}
export function recordMixedRun(state, result = {}, now = new Date()) {
  const s = sanitizeMixedState(state);
  const day = dayKey(now);
  const prev = s.days[day] || { runs: 0, fresh: 0, quarantined: 0, skipped: 0, errors: 0, sources: [], lastErrors: [], lastRunAt: null };
  const proposals = Array.isArray(result.proposals) ? result.proposals : [];
  const sources = [...prev.sources];
  for (const x of proposals) {
    const src = String(x?.sourceUrl || x?.url || x?.title || '').slice(0, 200);
    if (src && !sources.includes(src)) sources.push(src);
  }
  s.days[day] = {
    runs: prev.runs + 1,
    fresh: prev.fresh + proposals.length,
    quarantined: prev.quarantined + proposals.filter(x => x?.status === 'quarantined').length,
    skipped: prev.skipped + (Array.isArray(result.skipped) ? result.skipped.length : 0),
    errors: prev.errors + (Array.isArray(result.errors) ? result.errors.length : 0),
    sources: sources.slice(-40),
    lastErrors: (Array.isArray(result.errors) ? result.errors : []).map(e => String(e).slice(0, 160)).slice(0, 4),
    lastRunAt: now.toISOString(),
    lastFresh: proposals.length,
    lastSkipped: Array.isArray(result.skipped) ? result.skipped.length : 0,
    lastErrorCount: Array.isArray(result.errors) ? result.errors.length : 0,
  };
  s.lastRunAt = now.toISOString();
  const keys = Object.keys(s.days).sort();
  while (keys.length > VORQI_MIXED_LIMITS.logDays) delete s.days[keys.shift()];
  return s;
}
export function mixedDailyLogText(state, now = new Date()) {
  const s = sanitizeMixedState(state);
  const day = dayKey(now);
  const d = s.days[day];
  if (!d) return `Napi napló (${day}): ma még nem futott vegyes gyűjtés.`;
  const errText = d.errors && d.lastErrors?.length ? ` Hiba oka: ${d.lastErrors.join('; ')}` : '';
  const lt = d.lastRunAt ? new Date(d.lastRunAt) : null; const lastClock = lt && Number.isFinite(lt.getTime()) ? `${String(lt.getHours()).padStart(2,'0')}:${String(lt.getMinutes()).padStart(2,'0')}` : '';
  const lastText = d.lastRunAt ? ` Utolsó kör (${lastClock} helyi idő): ${d.lastFresh || 0} új javaslat · ${d.lastSkipped || 0} kihagyott · ${d.lastErrorCount || 0} hiba.` : '';
  return `Napi napló (${day}): ${d.runs} kör · ${d.fresh} új javaslat · ${d.quarantined} karantén · ${d.skipped} kihagyott · ${d.errors} hiba.${lastText}${errText}`;
}
