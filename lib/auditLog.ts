export type AuditEntry = {
  id: string; created_at: string; actor_id: string | null; actor_username: string | null;
  actor_role: string | null; action: string; target_user_id: string | null;
  target_username: string | null; entity_type: string | null; entity_id: string | null;
  reason: string | null; duration_hours: number | null; banned_until: string | null;
  old_value: unknown; new_value: unknown; result: string | null;
};
export const ACTION_LABELS: Record<string,string> = {
  update_gift_price:'Ajándék árazásának módosítása', delete_gift:'Ajándék törlése',
  create_gift:'Ajándék feltöltése', rename_gift:'Ajándék nevének átírása', delete_post:'Videó törlése', ban_user:'Felhasználó tiltása',
  unban_user:'Felhasználó tiltásának feloldása', stop_live:'LIVE leállítása',
  ban_live:'LIVE tiltása', unban_live:'LIVE tiltásának feloldása',
  remove_content:'Tartalom eltávolítása', restrict_live:'LIVE korlátozása',
  suspend:'Fiók felfüggesztése', ban:'Felhasználó tiltása', warn:'Figyelmeztetés', mute:'Némítás',
};
export function formatAuditTime(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const p = (n:number)=>String(n).padStart(2,'0');
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
const show = (v:unknown)=> v==null ? '—' : typeof v==='string' ? v : JSON.stringify(v);
export function auditEntryText(e:AuditEntry):string {
  return [
    `${formatAuditTime(e.created_at)} · ${ACTION_LABELS[e.action]||e.action}`,
    `Ki: ${e.actor_username||e.actor_id||'ismeretlen'} · Jogosultság: ${(e.actor_role||'ismeretlen').toUpperCase()}`,
    `Kivel/mivel: ${e.target_username||e.target_user_id||e.entity_id||'—'}${e.entity_type?` (${e.entity_type})`:''}`,
    `Miért: ${e.reason||'—'}`,
    e.duration_hours!=null?`Időtartam: ${e.duration_hours} óra${e.banned_until?` · Lejárat: ${formatAuditTime(e.banned_until)}`:''}`:'',
    `Előző érték: ${show(e.old_value)} · Új érték: ${show(e.new_value)} · Eredmény: ${e.result||'sikeres'}`,
    `Naplóazonosító: ${e.id}`,
  ].filter(Boolean).join('\n');
}
export function auditDocumentText(entries:AuditEntry[], ownerName:string):string {
  return [`VORQYNE névre szóló napló – ${ownerName}`,`Exportálva: ${formatAuditTime(new Date().toISOString())}`,`Bejegyzések: ${entries.length}`,'',...entries.map(auditEntryText).join('\n\n').split('\n')].join('\n');
}

export type AuditPerson = { actorId: string; name: string; role: string; count: number; lastAt: string; entries: AuditEntry[] };
export function groupAuditByPerson(entries:AuditEntry[]):AuditPerson[] {
  const map=new Map<string,AuditPerson>();
  for(const e of entries){
    const actorId=e.actor_id||'ismeretlen';
    const name=e.actor_username||actorId;
    const role=(e.actor_role||'ismeretlen').toUpperCase();
    const existing=map.get(actorId);
    if(existing){existing.count+=1;existing.entries.push(e);if(e.created_at>existing.lastAt)existing.lastAt=e.created_at;}
    else map.set(actorId,{actorId,name,role,count:1,lastAt:e.created_at,entries:[e]});
  }
  return Array.from(map.values()).sort((a,b)=>b.lastAt.localeCompare(a.lastAt));
}
