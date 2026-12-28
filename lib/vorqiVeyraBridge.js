// Veyra híd kliensoldal — biztonságos rész. Secret nincs kliensben.
// Táblák csak Ákos engedélyével aktivált migráció után léteznek; addig a
// szinkron őszintén hibát ad és minden helyben naplózva marad.
export const VEYRA_BRIDGE_LIMIT = 'Veyra híd: kliensoldal kész, backend migráció aktiválása csak Ákos külön engedélyével. Addig üzenet/jóváhagyás helyben naplózva, valós idejű Veyra válasz nincs. Secret kliensbe nem kerül.';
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
  if (!supabase || !ownerId) return { ok: false, error: 'nincs bejelentkezett OWNER vagy kapcsolat', synced: 0 };
  let synced = 0;
  try {
    for (const m of messages.slice(-10)) {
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
