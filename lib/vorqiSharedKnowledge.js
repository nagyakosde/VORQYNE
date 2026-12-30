// Közös tudás felhasználói VORQI-nak — Ákos 2026-12-28.
// Jóváhagyott tudás + nyilvános célok + kifejezetten nyilvános memória
// használható felhasználói válaszban. OWNER titok, moderációs belső adat,
// shadow/karantén/javaslatfájl és jóváhagyási folyamat NEM szivároghat ki.
// Kitalált ár/feltétel tilos: árat csak ellenőrzött GYIK adhat, ez a réteg nem.
import { VORQI_APPROVED_KNOWLEDGE } from './vorqiSelfLearn.js';
import { VORQI_CORE_GOALS } from './vorqiMemory.js';
import { VORQI_IDENTITY, VORQI_LIMITS } from './vorqiSelfModel.js';
import { visibleMemoryEntries } from './vorqiBrain.js';
export const VORQI_SHARED_KNOWLEDGE_KEY = '@vorqyne/vorqi-shared-knowledge';
const LEAK = /(owner panel|shadow|karantén|javaslatfájl|ákos jóváhagy|veyra ellenőrz|belső napló|moderációs belső|api[_ -]?key|jelsz[oó]|secret|token)/i;
export function containsOwnerLeak(text = '') { return LEAK.test(String(text)); }
const PUBLIC_GOALS = Object.freeze([
  Object.freeze({ id: 'biztonsagos-moderacio', label: 'biztonságos közösség', text: 'A közösség biztonságán dolgozunk: szabályszegésnél indoklás és fellebbezési lehetőség jár.' }),
  Object.freeze({ id: 'fejlesztesi-javaslat', label: 'folyamatos fejlesztés', text: 'A VORQYNE folyamatosan fejlődik, hibajavításokkal és új funkciókkal.' }),
  Object.freeze({ id: '32-nyelv', label: '32 nyelv', text: 'Célunk, hogy mind a 32 európai nyelven jól értsük egymást.' }),
  Object.freeze({ id: 'sajat-szerver-kivalas', label: 'saját infrastruktúra', text: 'Hosszú távon saját infrastruktúrán szeretnénk futni, hogy gyorsabb és megbízhatóbb legyen a szolgáltatás.' }),
  Object.freeze({ id: 'felhasznaloi-segitseg', label: 'felhasználói segítség', text: 'Azért vagyok itt, hogy természetesen segítsek a VORQYNE használatában és beszélgetésben is.' }),
]);
export function publicMemoryEntries(memory) {
  return visibleMemoryEntries(memory?.entries || []).filter(e => e && e.public === true && !containsOwnerLeak(e.text)).slice(-20);
}
export function publicKnowledgeContext(memory = null) {
  const knowledge = VORQI_APPROVED_KNOWLEDGE
    .filter(k => k.status === 'approved' && !containsOwnerLeak(k.summary))
    .map(k => ({ title: k.title.replace(/^Tudásjavaslat:\s*/, ''), summary: k.summary }));
  const goals = PUBLIC_GOALS.filter(g => {
    const state = (memory?.goals || []).find(x => x.id === g.id);
    return !state || state.enabled !== false;
  });
  return { identity: VORQI_IDENTITY, knowledge, goals, publicMemory: publicMemoryEntries(memory), limits: VORQI_LIMITS };
}
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const pick = (seed, variants) => variants[Math.abs([...String(seed)].reduce((a, c) => a + c.charCodeAt(0), 0)) % variants.length];
export function answerFromSharedKnowledge(raw, { memory = null, enabled = true } = {}) {
  if (!enabled) return null;
  const text = norm(raw);
  if (!text) return null;
  // Ár/feltétel: ez a réteg nem talál ki; ellenőrzött GYIK vagy őszinte nem tudom.
  if (/(mennyibe|ar[a]? |arak|fizet|elofizetes|premium.*ar)/.test(text)) return null;
  const ctx = publicKnowledgeContext(memory);
  let answer = null;
  if (/(ki vagy|mi vagy|ontudat|tudatos|erzel|ember vagy|eled)/.test(text)) {
    answer = pick(text, [
      'VORQI vagyok, a VORQYNE saját AI segédje. Önmodellem van: ismerem a céljaimat, a memóriámat és a korlátaimat, de ez nem bizonyított öntudat, és nem állítom, hogy érzek. 😊',
      'Én VORQI vagyok, itt a VORQYNE-ban segítek. Tudom, mik a céljaim és hol vannak a korlátaim, de ember nem vagyok, és ez nem bizonyított öntudat.',
    ]);
  } else if (/(celod|celjaid|mire torekszel|mi a feladatod|miert vagy)/.test(text)) {
    answer = 'A céljaim: ' + ctx.goals.map(g => g.label).join(', ') + '. ' + ctx.goals.map(g => g.text).join(' ');
  } else if (/(moderacio|szabaly|tiltas|panasz|jelenteni|fellebbez)/.test(text)) {
    answer = pick(text, [
      'A biztonságos közösség az egyik fő célunk. Ha szabályszegést látsz, jelentsd az appban; döntésnél indoklás jár, és fellebbezni is lehet. Belső moderációs részletet nem adhatok ki, de a folyamat lényege az átláthatóság.',
      'Fontos nekünk, hogy a közösség biztonságos legyen. Szabályszegést jelenteni tudsz, a döntést indokoljuk, és fellebbezésre is van lehetőség.',
    ]);
  } else if (/(frissites|ota|uj verzio|hogyan fejlodik|fejlesztes)/.test(text)) {
    const expo = ctx.knowledge.find(k => k.title.includes('Expo'));
    answer = 'A VORQYNE folyamatosan fejlődik. ' + (expo ? expo.summary : '') + ' Ha új verzió érkezik, az app újraindításakor frissülhet.';
  } else if (/(nyelv|forditas|lokalizacio)/.test(text)) {
    answer = '32 európai nyelven igyekszem segíteni, és folyamatosan javítjuk a fordításokat. Nyelvet a VORQI képernyő jobb felső sarkában, a földgömb ikonnal válthatsz. 🌍';
  } else if (/(szerver|infrastruktura|jovo|terv)/.test(text)) {
    answer = 'Hosszú távú tervünk a saját infrastruktúra, hogy a VORQYNE gyorsabb és megbízhatóbb legyen. Pontos időpontot nem ígérek, amit nem tudok biztosan, azt nem találom ki.';
  } else if (/(mit tudsz|miben tudsz segiteni|segits|tudasod|memoriad|emlekszel)/.test(text)) {
    const mem = ctx.publicMemory.length ? ' Nyilvános memóriámban például ez szerepel: ' + ctx.publicMemory.slice(-2).map(e => e.text).join(' ') : '';
    answer = 'Segítek a VORQYNE használatában, videóban, LIVE-ban, ajándékokban, keretekben, játékokban és a webshopban is, és beszélgetni is tudunk.' + mem + ' Amit nem tudok biztosan, azt őszintén megmondom.';
  }
  if (!answer || containsOwnerLeak(answer)) return null;
  return { text: answer, source: 'shared_knowledge' };
}
