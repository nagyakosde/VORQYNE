// Veyra híd kliensoldal — biztonságos rész. Secret nincs kliensben.
// Táblák csak Ákos engedélyével aktivált migráció után léteznek; addig a
// szinkron őszintén hibát ad és minden helyben naplózva marad.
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
  const row = bridgeMessageRow(ownerId, text);
  if (!supabase || !row) return { ok: false, error: 'nincs bejelentkezett OWNER vagy üres üzenet' };
  const { data, error } = await supabase.from('veyra_bridge_messages').insert(row).select('id,created_at').single();
  if (error) return { ok: false, error: String(error.message || error) };
  return { ok: true, id: data?.id || null, at: data?.created_at || null };
}
export async function fetchBridgeMessages(supabase, ownerId) {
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
