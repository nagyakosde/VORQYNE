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
const isRecord=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const FIELD_LABELS:Record<string,string>={name:'Név',coin_cost:'Ár',active:'Aktív',status:'Állapot',rarity:'Kategória',caption:'Leírás',visibility:'Láthatóság',title:'Cím',banned_until:'Tiltás lejárata',live_banned_until:'LIVE tiltás lejárata',permanent:'Végleges',asset_url:'Kép'};
const STATUS_LABELS:Record<string,string>={published:'Közzétéve',removed:'Eltávolítva',live:'Élőben',ended:'Leállítva',public:'Nyilvános',followers:'Követőknek',private:'Privát',basic:'Normál',premium:'Prémium',epic:'Epikus',legendary:'Legendás'};
function readableValue(key:string,v:unknown):string{
  if(v==null)return '—';
  if(key==='coin_cost')return `${v} COIN`;
  if(key==='active'||key==='permanent')return v?'igen':'nem';
  if((key==='banned_until'||key==='live_banned_until')&&typeof v==='string')return v==='infinity'?'végleges':formatAuditTime(v);
  if(typeof v==='string')return STATUS_LABELS[v]||v;
  if(typeof v==='boolean')return v?'igen':'nem';
  return String(v);
}
export function formatAuditValueChange(e:AuditEntry):string{
  const oldV=isRecord(e.old_value)?e.old_value:null;
  const newV=isRecord(e.new_value)?e.new_value:null;
  if(!oldV&&!newV)return '';
  const keys=Array.from(new Set([...Object.keys(oldV||{}),...Object.keys(newV||{})]))
    .filter(k=>JSON.stringify(oldV?.[k])!==JSON.stringify(newV?.[k])||!oldV||!newV);
  const shown=keys.filter(k=>!(e.action==='update_gift_price'&&k==='name'));
  if(shown.length===0)return '';
  return shown.map(k=>{
    const label=FIELD_LABELS[k]||k;
    if(oldV&&newV)return `Előző ${label.toLocaleLowerCase('hu')}: ${readableValue(k,oldV[k])} · Új ${label.toLocaleLowerCase('hu')}: ${readableValue(k,newV[k])}`;
    return `${label}: ${readableValue(k,(newV||oldV)?.[k])}`;
  }).join('\n');
}
export function auditEntryText(e:AuditEntry):string {
  return [
    `${formatAuditTime(e.created_at)} · ${ACTION_LABELS[e.action]||e.action}`,
    `Ki: ${e.actor_username||e.actor_id||'ismeretlen'} · Jogosultság: ${(e.actor_role||'ismeretlen').toUpperCase()}`,
    `Kivel/mivel: ${e.target_username||e.target_user_id||e.entity_id||'—'}${e.entity_type?` (${e.entity_type})`:''}`,
    `Miért: ${e.reason||'—'}`,
    e.duration_hours!=null?`Időtartam: ${e.duration_hours} óra${e.banned_until?` · Lejárat: ${formatAuditTime(e.banned_until)}`:''}`:'',
    formatAuditValueChange(e),
    `Eredmény: ${e.result||'sikeres'}`,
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
