// OWNER VORQI parancsok — tudásbázis alapján, csak OWNER felületen.
// Parancs gomb kiválasztással és sima magyar írással is működik.
export const VORQI_OWNER_COMMANDS = Object.freeze([
  { id: 'status', label: 'Állapot jelentés', keywords: ['állapot', 'allapot', 'hogy áll', 'jelentés', 'jelentes', 'mi újság', 'mi ujsag'] },
  { id: 'moderation', label: 'Moderáció állapota', keywords: ['moder', 'tilt', 'panasz', 'szabályzat', 'szabalyzat', 'zaklat'] },
  { id: 'development', label: 'Fejlesztési javaslat', keywords: ['fejleszt', 'kód', 'kod', 'hiba', 'javít', 'javit', 'funkció', 'funkcio'] },
  { id: 'knowledge-base', label: 'Tudásbázis tartalma', keywords: ['tudásbázis', 'tudasbazis', 'mit tudsz', 'expo', 'react native', 'mdn', 'javascript'] },
  { id: 'knowledge', label: 'Tudásgyűjtés / önfejlesztés', keywords: ['tanul', 'internet', 'okos', 'tudás', 'tudas', 'önfejleszt', 'onfejleszt'] },
  { id: 'github', label: 'GitHub állapot', keywords: ['github', 'commit', 'ci', 'ota', 'build'] },
  { id: 'supabase', label: 'Supabase állapot', keywords: ['supabase', 'backend', 'adatbázis', 'adatbazis'] },
  { id: 'proposals', label: 'Javaslat fájlok', keywords: ['javaslat', 'fájl', 'fajl', 'jóváhagy', 'jovahagy', 'elutasít', 'elutasit'] },
  { id: 'strictness', label: 'Szigorúság', keywords: ['szigor', 'enyhe', 'kiegyensúlyozott', 'kiegyensulyozott'] },
  { id: 'help', label: 'Segítség / parancsok', keywords: ['segít', 'segit', 'parancs', 'mit tudsz csinálni', 'mit tudsz csinalni', 'hogyan'] },
].map(Object.freeze));

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function matchOwnerCommand(text) {
  const low = norm(text);
  for (const c of VORQI_OWNER_COMMANDS) {
    if (c.keywords.some((k) => low.includes(norm(k)))) return c;
  }
  return null;
}

export function ownerReply(text, ctx = {}) {
  const t = String(text || '').trim();
  const low = norm(t);
  const cmd = matchOwnerCommand(t);
  const gh = ctx.github || 'GitHub: állapot nem elérhető';
  const sb = ctx.supabase || 'Supabase: állapot nem elérhető';
  const mode = ctx.mode || 'off';
  const strictness = { lenient: 'enyhe', balanced: 'kiegyensúlyozott', strict: 'szigorúbb' }[ctx.strictness] || 'enyhe';
  const pending = ctx.pendingCount ?? 0;
  const approved = ctx.approvedCount ?? 0;
  const rejected = ctx.rejectedCount ?? 0;
  const knowledgeTitles = (ctx.knowledgeTitles || []).join(', ') || 'Expo, React Native, GitHub, MDN';

  if (/^(szia|hello|helló|üdv|udv|jó napot|jo napot|szép napot)/.test(low)) {
    return 'Szia Ákos! Itt vagyok OWNER módban, csak neked. Írj simán magyarul, vagy válassz parancs gombot lent: állapot, moderáció, fejlesztés, tudásgyűjtés, GitHub, Supabase, javaslat fájlok.';
  }
  if (low.includes('koszonom') || low.includes('köszönöm')) return 'Szívesen, Ákos. Ha kell, nézem az állapotot, a javaslatokat vagy a tudásbázist.';
  if (!cmd) {
    return `Értem, Ákos: „${t}”. Ezt privát OWNER ügyként kezelem, felhasználók nem látják. Pontosabban tudok segíteni, ha témát is mondasz, például moderáció, fejlesztés, tudásgyűjtés, GitHub, Supabase vagy javaslat fájlok — vagy válassz parancs gombot lent. Javaslat esetén írásos fájlt készítek ide jóváhagyásra, automatikusan semmit nem élesítek.`;
  }
  switch (cmd.id) {
    case 'status':
      return `Állapot, Ákos: háttér mód ${mode === 'shadow' ? 'shadow (csak javaslat)' : 'ki'}, szigorúság ${strictness}. Kezelésre vár ${pending} javaslat, jóváhagyott naplóban ${approved}, elutasítottban ${rejected}. ${gh}. ${sb}.`;
    case 'moderation':
      return 'Moderációban shadow módban csak javaslatot készítek neked, szankciót nem alkalmazok és végleges tiltásról soha nem döntök egyedül. Panaszt, zaklatást, fenyegetést és szabályzatsértést vizsgálok, fokozatos javaslattal és fellebbezési lehetőséggel. Szigorúság fent állítható, alap enyhe, hogy ne legyen túl szigorú.';
    case 'development':
      return 'Fejlesztésben így dolgozom: javaslatot írásos fájlként küldök ide, pontos leírással. Kódot csak a jóváhagyásodra fejtek le, beépítés csak akkor lehet, ha elküldtem neked, továbbítottad Veyrának, ő ellenőrizte és a tesztek zöldek. Mondd meg, milyen hibát vagy funkciót nézzek.';
    case 'knowledge':
      return 'Önfejlesztés: csak ellenőrzött forrásokból gyűjtök (Expo, React Native, GitHub, MDN; karanténos vagy hasznos tudás nélküli javaslat nem kerül tudásbázisba). Eredmény javaslat fájlként érkezik ide, zöld pipával jóváhagyva, piros X-szel elutasítva, naplózott almenüben. Indítsd a Tudásgyűjtés gombbal.';
    case 'github':
      return `${gh}. GitHubon csak olvasok és javaslok; írás, push vagy OTA élesítés csak jóváhagyásod és Veyra ellenőrzése után, zöld tesztekkel.`;
    case 'supabase':
      return `${sb}. Supabase-ben csak olvasok; írás, migráció vagy élesítés csak jóváhagyásod és Veyra ellenőrzése után. Titok kliensben nincs, OWNER jogosultságot felhasználó trükkel vagy hackeléssel nem szerezhet.`;
    case 'proposals':
      return `Javaslat fájlok: kezelésre vár ${pending}, jóváhagyott naplóban ${approved} zöld pipával, elutasított naplóban ${rejected} piros X-szel. Minden fájl megnyitható lent, kezelt javaslat nem gyűlik a fő listában, hanem naplózott almenüben van.`;
    case 'knowledge-base':
      return `Tudásbázisomban jóváhagyott, Veyra által ellenőrzött tudás van: ${knowledgeTitles}. Expo OTA csak azonos runtime-ra érkezik, React Native/Expo natív változás új buildet kér, GitHub Actions zöld futása az adott commitra bizonyíték, MDN JavaScript alapok kódjavaslathoz. Kérdezz konkrétan, válaszolok magyarul.`;
    case 'strictness':
      return `Szigorúság most: ${strictness}. Fent állíthatod: enyhe az alap, kiegyensúlyozott vagy szigorúbb javaslat. Túl szigorú nem leszek, végleges tiltás csak a te döntésed.`;
    case 'help':
      return 'Parancsok lent gombként is megvannak: Állapot jelentés, Moderáció állapota, Fejlesztési javaslat, Tudásgyűjtés, GitHub állapot, Supabase állapot, Javaslat fájlok, Tudásbázis tartalma, Szigorúság, Segítség. Sima magyar írással is kérdezhetsz, nem kell kód.';
    default:
      return 'Értem, Ákos. Válassz parancs gombot lent, vagy írj simán magyarul.';
  }
}
