// Veyra ügyelet a figyelő fotelből — Ákos 2026-12-28.
// Biztonságos határ: alacsony kockázatú tudás előellenőrzése Veyra státusszal.
// Kritikus kód/tiltás/pénz/jogi továbbra is Ákos jóváhagyását igényli.
// Minden ügyeleti döntés naplózva. Őszintén: ez nem valódi 24 órás élő
// ügyelet az appban, hanem naplózott előellenőrzési pont.
export const VEYRA_DUTY_LIMIT = 'Őszintén: ez nem valódi 24 órás élő ügyelet az appban. Veyra előellenőrzése naplózott ellenőrzési pont; kritikus kód, tiltás, pénz és jogi döntés továbbra is Ákos jóváhagyását igényli.';
const CRITICAL = /(kódélesítés|code deploy|tiltás|ban\b|szankció|pénz|fizetés|coin.*ár|árváltozás|jogi|legal|szerződés|gdpr|adatvédelmi incidens|jelszó|secret|token)/i;
export function classifyProposalRisk(proposal = {}) {
  if (proposal.status === 'quarantined') return { risk: 'critical', reason: 'karanténos tartalom, Ákos döntése kell' };
  if (proposal.code) return { risk: 'critical', reason: 'kódot tartalmaz, Ákos jóváhagyása kell' };
  if (proposal.kind && proposal.kind !== 'knowledge') return { risk: 'critical', reason: 'nem tudásjavaslat: ' + proposal.kind };
  const text = [proposal.title, proposal.detail].filter(Boolean).join(' ');
  if (CRITICAL.test(text)) return { risk: 'critical', reason: 'kritikus téma (kód/tiltás/pénz/jogi), Ákos jóváhagyása kell' };
  if (!proposal.sourceUrl) return { risk: 'critical', reason: 'forrás nélküli javaslat' };
  return { risk: 'low', reason: 'alacsony kockázatú tudásjavaslat forrással, kód nélkül' };
}
export function veyraDutyPreReview(proposals = [], now = new Date()) {
  const log = []; let preChecked = 0; let escalated = 0;
  const next = (proposals || []).map(x => {
    const pending = !String(x.status || '').includes('approved') && !String(x.status || '').includes('rejected');
    if (!pending || x.veyraDutyStatus) return x;
    const { risk, reason } = classifyProposalRisk(x);
    if (risk === 'low') {
      preChecked++;
      const entry = { at: now.toISOString(), action: 'veyra_eloeellenorzes', title: x.title || 'Javaslat', risk, reason, by: 'Veyra (ügyeleti előellenőrzés)' };
      log.push(entry);
      return { ...x, veyraDutyStatus: 'veyra_eloeellenorizve_alacsony_kockazat', veyraDutyAt: now.toISOString(), veyraDutyReason: reason };
    }
    escalated++;
    log.push({ at: now.toISOString(), action: 'akos_jovahagyas_kell', title: x.title || 'Javaslat', risk, reason, by: 'Veyra (ügyeleti előellenőrzés)' });
    return { ...x, veyraDutyStatus: 'akos_jovahagyas_kell_kritikus', veyraDutyAt: now.toISOString(), veyraDutyReason: reason };
  });
  return { proposals: next, log, preChecked, escalated, limit: VEYRA_DUTY_LIMIT,
    note: 'Előellenőrzés nem végleges jóváhagyás: tudásbázisba továbbra is Ákos jóváhagyása + Veyra ellenőrzése + zöld teszt kell.' };
}
export function appendDutyLog(existing = [], newEntries = []) {
  return [...(Array.isArray(existing) ? existing : []), ...(newEntries || [])].slice(-100);
}
