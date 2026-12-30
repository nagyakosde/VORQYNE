// Veyra híd kliensoldal — biztonságos rész. Secret nincs kliensben.
// Táblák csak Ákos engedélyével aktivált migráció után léteznek; addig a
// szinkron őszintén hibát ad és minden helyben naplózva marad.
import { VEYRA_FOTEL_ENABLED, featureDisabledResult } from './featureFlags.js';
import { bridgeGuard, SECRET_REGEX } from './vorqiBrain.js';
export const VEYRA_BRIDGE_LIMIT = 'Veyra híd aktív: üzeneted Supabase hídba megy, Veyra rendszeres ellenőrzéskor válaszol, válasza itt a fotelben jelenik meg. Nem azonnali chat, ellenőrzési időköz van. Secret kliensbe nem kerül.';
export function bridgeMessageRow(ownerId, text) {
  const body = String(text || '').trim().slice(0, 4000);
  if (!ownerId || !body) return null;
  return { owner_id: ownerId, direction: 'akos_to_veyra', body, status: 'pending' };
}
export function bridgeApprovalRow(ownerId, entry) {
  if (!ownerId || !entry?.title) return null;
  const approved = String(entry.action || '').includes('jovahagyas');
  return { owner_id: ownerId, proposal_title: String(entry.title).slice(0, 300),
    decision: approved ? 'approved' : 'rejected', risk: String(entry.risk || 'unknown').slice(0, 100),
    reason: String(entry.reason || '').slice(0, 500), decided_by: 'akos' };
}
export function bridgeStatusRow(ownerId, watch) {
  if (!ownerId) return null;
  return { owner_id: ownerId, vorqi_mode: watch?.vorqiState?.mode || 'off',
    strictness: watch?.vorqiState?.strictness || 'lenient',
    pending_count: watch?.proposals?.pending || 0,
    quarantined_count: watch?.proposals?.quarantined || 0,
    last_event: String(watch?.lastEvents?.[0]?.text || '').slice(0, 300),
    updated_at: new Date().toISOString() };
}
export async function syncVeyraBridge(supabase, { ownerId, messages = [], dutyLog = [], watch = null } = {}) {
  if (!VEYRA_FOTEL_ENABLED) return featureDisabledResult('veyra_fotel');
  if (!supabase || !ownerId) return { ok: false, error: 'nincs bejelentkezett OWNER vagy kapcsolat', synced: 0 };
  let synced = 0;
  try {
    for (const m of messages.filter(m => !m.bridgeId && m.from !== 'Veyra').slice(-10)) {
      const row = bridgeMessageRow(ownerId, m.text); if (!row) continue;
      const { error } = await supabase.from('veyra_bridge_messages').insert(row);
      if (error) throw error; synced += 1;
    }
    for (const e of dutyLog.slice(-10)) {
      const row = bridgeApprovalRow(ownerId, e); if (!row) continue;
      const { error } = await supabase.from('veyra_bridge_approvals').insert(row);
      if (error) throw error; synced += 1;
    }
    const status = bridgeStatusRow(ownerId, watch);
    if (status) { const { error } = await supabase.from('veyra_bridge_status').upsert(status); if (error) throw error; synced += 1; }
    return { ok: true, synced, error: null };
  } catch (e) {
    return { ok: false, synced, error: 'híd tábla még nincs aktiválva vagy RLS tilt: ' + String(e?.message || e) };
  }
}

// Kétirányú híd: Ákos üzenete azonnal Supabase-be megy, Veyra válasza
// rendszeres ellenőrzés után ugyanide kerül vissza, fotel pollinggal olvassa.
export async function sendBridgeMessage(supabase, ownerId, text) {
  if (!VEYRA_FOTEL_ENABLED) return featureDisabledResult('veyra_fotel');
  const row = bridgeMessageRow(ownerId, text);
  if (!supabase || !row) return { ok: false, error: 'nincs bejelentkezett OWNER vagy üres üzenet' };
  const { data, error } = await supabase.from('veyra_bridge_messages').insert(row).select('id,created_at').single();
  if (error) return { ok: false, error: String(error.message || error) };
  return { ok: true, id: data?.id || null, at: data?.created_at || null };
}
export async function fetchBridgeMessages(supabase, ownerId) {
  if (!VEYRA_FOTEL_ENABLED) return featureDisabledResult('veyra_fotel');
  if (!supabase || !ownerId) return { ok: false, messages: [], error: 'nincs bejelentkezett OWNER' };
  const { data, error } = await supabase.from('veyra_bridge_messages')
    .select('id,direction,body,status,created_at').eq('owner_id', ownerId)
    .order('created_at', { ascending: true }).limit(100);
  if (error) return { ok: false, messages: [], error: String(error.message || error) };
  return { ok: true, messages: data || [], error: null };
}
export function mergeBridgeMessages(local = [], remote = []) {
  const out = [...(Array.isArray(local) ? local : [])];
  const seen = new Set(out.map(m => String(m.bridgeId || m.id || '')));
  const seenText = new Set(out.map(m => (m.from || 'Ákos') + '|' + String(m.text || '').trim()));
  for (const r of Array.isArray(remote) ? remote : []) {
    if (!r?.id || seen.has(String(r.id))) continue;
    const from = r.direction === 'veyra_to_akos' ? 'Veyra' : 'Ákos';
    const text = String(r.body || '').trim().slice(0, 4000);
    if (!text) continue;
    if (from === 'Ákos' && seenText.has(from + '|' + text)) {
      const localMsg = out.find(m => (m.from || 'Ákos') === 'Ákos' && String(m.text || '').trim() === text && !m.bridgeId);
      if (localMsg) { localMsg.bridgeId = r.id; localMsg.status = r.status === 'answered' ? 'Veyra megválaszolta' : 'hídba elküldve · Veyra ellenőrzésére vár'; }
      continue;
    }
    out.push({ id: 'bridge-' + r.id, bridgeId: r.id, from, text, at: r.created_at || '',
      status: from === 'Veyra' ? 'Veyra válasza hídból' : (r.status === 'answered' ? 'Veyra megválaszolta' : 'hídba elküldve · Veyra ellenőrzésére vár') });
    seen.add(String(r.id)); seenText.add(from + '|' + text);
  }
  return out.sort((a, b) => String(a.at || '').localeCompare(String(b.at || ''))).slice(-100);
}

// Jóváhagyás/elutasítás azonnali hídszinkronja: cím + döntés + forrás +
// kivonat + időpont a meglévő veyra_bridge_approvals táblába (reason mező),
// hogy Veyra napi beépítése lássa Ákos döntését, ne csak a telefon.
export function proposalApprovalRow(ownerId, proposal, approved, now = new Date()) {
  if (!ownerId || !proposal?.title) return null;
  const detail = String(proposal.detail || '').replace(/\s+/g, ' ').trim();
  const urlMatch = detail.match(/https:\/\/[^\s)]+/);
  const source = String(proposal.sourceUrl || proposal.source_url || proposal.url || (urlMatch ? urlMatch[0] : '')).slice(0, 500);
  const reason = [
    'Forrás: ' + (source || 'nincs megadva'),
    'Típus: ' + String(proposal.kind || 'knowledge'),
    'Lekérdezve: ' + String(proposal.createdAt || 'ismeretlen'),
    'Döntés ideje: ' + now.toISOString(),
    'Kivonat: ' + detail.slice(0, 2500),
  ].join(' | ').slice(0, 3500);
  return { owner_id: ownerId, proposal_title: String(proposal.title).slice(0, 300),
    decision: approved ? 'approved' : 'rejected',
    risk: String(proposal.veyraDutyStatus || proposal.risk || 'unknown').slice(0, 100),
    reason, decided_by: 'akos' };
}
export async function sendBridgeApproval(supabase, ownerId, proposal, approved) {
  if (!VEYRA_FOTEL_ENABLED) return featureDisabledResult('veyra_fotel');
  const row = proposalApprovalRow(ownerId, proposal, approved);
  if (!supabase || !row) return { ok: false, error: 'nincs bejelentkezett OWNER vagy üres javaslat' };
  const { error } = await supabase.from('veyra_bridge_approvals').insert(row);
  if (error) return { ok: false, error: String(error.message || error) };
  return { ok: true, error: null };
}

// Automatikus Veyra-ellenőrzés (Ákos irodai jóváhagyása, 2026-12-30):
// függő javaslat Ákos továbbítása nélkül hídba megy ellenőrzésre, Veyra
// döntése (veyra_bridge_approvals, decided_by='veyra') visszaolvasva
// automatikusan alkalmazódik. Ákos kézi döntése továbbra is érvényes.
function hash36(base) {
  let h = 5381;
  for (let i = 0; i < base.length; i++) h = ((h << 5) + h + base.charCodeAt(i)) >>> 0;
  return 'vorqi-' + h.toString(36);
}
export function normalizeBridgeTitle(title) {
  return String(title || '')
    .replace(/^\s*tudásjavaslat\s*(\(szabad web\))?\s*:\s*/i, '')
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}
function proposalSource(proposal) {
  const detail = String(proposal?.detail || '');
  const urlMatch = detail.match(/https:\/\/[^\s)]+/);
  return String(proposal?.sourceUrl || proposal?.url || (urlMatch ? urlMatch[0] : ''));
}
// Stabil azonosító: cím + forrás, gyűjtési időpont NÉLKÜL, így ugyanaz a
// javaslat újragyűjtve is ugyanazt az azonosítót kapja, a korábbi döntés
// rátalál. A régi (időpontos) azonosítót döntés-alkalmazáskor szintén nézzük.
export function proposalReviewId(proposal) {
  return hash36([normalizeBridgeTitle(proposal?.title), proposalSource(proposal).toLowerCase().replace(/\/+$/, '')].join('|'));
}
function legacyProposalReviewId(proposal) {
  const base = [proposal?.title || '', proposalSource(proposal), proposal?.createdAt || ''].join('|');
  return hash36(base);
}
export function isPendingProposal(x) {
  const st = String(x?.status || '');
  return !st.includes('approved') && !st.includes('rejected') && st !== 'quarantined';
}
export function proposalReviewMessageRow(ownerId, proposal) {
  if (!ownerId || !proposal?.title || !isPendingProposal(proposal)) return null;
  const detail = String(proposal.detail || '').replace(/\s+/g, ' ').trim();
  const urlMatch = detail.match(/https:\/\/[^\s)]+/);
  const source = String(proposal.sourceUrl || proposal.url || (urlMatch ? urlMatch[0] : 'nincs megadva')).slice(0, 500);
  const body = [
    '[VORQI-JAVASLAT-ELLENORZES]',
    'Javaslat-azonosító: ' + proposalReviewId(proposal),
    'Cím: ' + String(proposal.title).slice(0, 300),
    'Cél: ' + String(proposal.goalLabel || proposal.goalId || '-'),
    'Forrás: ' + source,
    'Lekérdezve: ' + String(proposal.createdAt || 'ismeretlen'),
    'Kivonat: ' + detail.slice(0, 2500),
  ].join('\n').slice(0, 3900);
  return { owner_id: ownerId, direction: 'akos_to_veyra', body, status: 'pending' };
}
export async function sendProposalForReview(supabase, ownerId, proposal) {
  if (!VEYRA_FOTEL_ENABLED) return featureDisabledResult('veyra_fotel');
  // Gemini bridgeGuard: nyers markup/titok nem megy hídba; summary/category/
  // evidenceRef hiányában a javaslat helyben marad, nem vész el.
  const guardText = `${proposal?.title || ''} ${proposal?.summary || ''}`;
  if (SECRET_REGEX.test(guardText)) return { ok: false, error: 'bridgeGuard: titok nem kerülhet hídba' };
  const guard = bridgeGuard({ title: proposal?.title, summary: String(proposal?.summary || proposal?.title || '').slice(0, 160), category: proposal?.category || 'tudas', evidenceRef: proposal?.evidenceRef || proposal?.sourceUrl || proposal?.source || 'helyi-javaslat' });
  if (!guard.allowed && guard.reasons.some((r) => r.includes('nyers'))) return { ok: false, error: 'bridgeGuard: ' + guard.reasons.join('; ') };
  const row = proposalReviewMessageRow(ownerId, proposal);
  if (!supabase || !row) return { ok: false, error: 'nincs bejelentkezett OWNER vagy nem függő javaslat' };
  const { data, error } = await supabase.from('veyra_bridge_messages').insert(row).select('id,created_at').single();
  if (error) return { ok: false, error: String(error.message || error) };
  return { ok: true, id: data?.id || null, reviewId: proposalReviewId(proposal) };
}
export async function fetchVeyraDecisions(supabase, ownerId) {
  if (!VEYRA_FOTEL_ENABLED) return featureDisabledResult('veyra_fotel');
  if (!supabase || !ownerId) return { ok: false, decisions: [], error: 'nincs bejelentkezett OWNER' };
  const { data, error } = await supabase.from('veyra_bridge_approvals')
    .select('proposal_title,decision,risk,reason,decided_by,created_at')
    .eq('owner_id', ownerId).eq('decided_by', 'veyra')
    .order('created_at', { ascending: false }).limit(50);
  if (error) return { ok: false, decisions: [], error: String(error.message || error) };
  return { ok: true, decisions: data || [], error: null };
}
export function applyVeyraDecisions(proposals = [], decisions = [], now = new Date()) {
  let applied = 0;
  const next = (proposals || []).map((x) => {
    if (!isPendingProposal(x) || x.bridgeDecisionApplied) return x;
    const rid = proposalReviewId(x);
    const legacyRid = legacyProposalReviewId(x);
    const titleKey = normalizeBridgeTitle(x.title);
    const source = proposalSource(x).toLowerCase().replace(/\/+$/, '');
    const d = (decisions || []).find((row) => row && row.decided_by === 'veyra'
      && (String(row.reason || '').includes(rid) || String(row.reason || '').includes(legacyRid)
        || (titleKey && normalizeBridgeTitle(row.proposal_title) === titleKey)
        || (source && String(row.reason || '').toLowerCase().includes(source))));
    if (!d || !['approved', 'rejected'].includes(d.decision)) return x;
    applied++;
    const ok = d.decision === 'approved';
    return { ...x,
      status: ok ? 'approved_by_veyra' : 'rejected_by_veyra',
      ownerApprovedAt: ok ? (x.ownerApprovedAt || now.toISOString()) : x.ownerApprovedAt,
      ownerApprovalText: x.ownerApprovalText || 'Ákos irodai jóváhagyása alapján Veyra döntött automatikusan.',
      veyraReviewedAt: d.created_at || now.toISOString(),
      veyraReviewReason: String(d.reason || '').slice(0, 1000),
      bridgeDecision: d.decision, bridgeDecisionApplied: true,
      bridgeSyncPending: false, bridgeSyncedAt: d.created_at || now.toISOString() };
  });
  return { proposals: next, applied };
}
