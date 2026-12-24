/**
 * VORQI helyi, ellenőrzött válaszai magyarul.
 *
 * A köszönésekre, a szlengre és a gyakori VORQYNE-kérdésekre VORQI
 * azonnal, hibátlan magyarsággal válaszol, felesleges visszakérdezés
 * nélkül. Minden más kérdést a telefonon futó modell kap meg.
 * Árat vagy feltételt csak a meglévő tudásbázis alapján írunk le.
 */

function normalize(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return rows[a.length][b.length];
}

/** Szó szerepel-e a kérdésben, egy betűs elütést is megengedve. */
function hasWord(words: string[], target: string): boolean {
  return words.some(
    (word: string) => word === target || (target.length >= 5 && levenshtein(word, target) <= 1),
  );
}

function hasAny(words: string[], targets: string[]): boolean {
  return targets.some((target: string) => hasWord(words, target));
}

function hasPhrase(text: string, phrases: string[]): boolean {
  return phrases.some((phrase: string) => text.includes(phrase));
}

const GREETINGS = [
  'mizu', 'mizujs', 'mizus', 'szia', 'sziasztok', 'hello', 'helo', 'hali',
  'csa', 'csao', 'udv', 'szevasz', 'szervusz', 'hej', 'hi', 'hey',
];

const FAQ = [
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['publikalni', 'publikalas', 'publikal', 'feltolteni', 'feltoltes', 'toltsek', 'tolthetek', 'posztolni', 'megosztani']) &&
      hasAny(words, ['video', 'videot', 'hogy', 'hogyan', 'tudok', 'lehet', 'szeretnek', 'akarok']),
    answer:
      'Videót az alsó navigáció közepén lévő + gombbal tudsz feltölteni. Válaszd ki vagy vedd fel a videót, adj hozzá feliratot, majd koppints a közzétételre. 😊',
  },
  {
    match: (text: string, words: string[]) =>
      hasWord(words, 'live') &&
      hasAny(words, ['inditani', 'inditas', 'kezdeni', 'hogy', 'hogyan', 'tudok', 'lehet']),
    answer:
      'LIVE-ot az alsó navigáció közepén lévő + gomb menüjéből tudsz indítani. A LIVE és a valódi pénzes COIN használata 18 éves kortól érhető el.',
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['regisztralni', 'regisztracio', 'fiokot', 'jelentkezni']) &&
      hasAny(words, ['hogy', 'hogyan', 'tudok', 'lehet', 'kell']),
    answer:
      'A bejelentkező képernyőn a regisztrációt választva tudsz fiókot létrehozni. A VORQYNE általános használata 16 éves kortól, a LIVE és a valódi pénzes COIN 18 éves kortól érhető el.',
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['uzenetek', 'uzenetet', 'chatelni', 'irni']) &&
      hasAny(words, ['hol', 'hogy', 'hogyan', 'tudok', 'lehet', 'talalom']),
    answer:
      'Az üzeneteket a Profil oldalon az Üzenetek gombbal éred el. Ott tudsz beszélgetést nyitni és válaszolni is.',
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['ertesitesek', 'ertesitest', 'csengo']) &&
      hasAny(words, ['hol', 'hogy', 'hogyan', 'talalom', 'allitani']),
    answer:
      'Az értesítéseket az Üzeneteken belül találod, külön fülön. A kapcsolóikat ugyanott, a ⚙ Beállítás opcióban tudod állítani.',
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['profilkep', 'profilomat', 'profilom']) &&
      hasAny(words, ['valtoztatni', 'cserelni', 'szerkeszteni', 'hogy', 'hogyan', 'hol']),
    answer:
      'A profilodat a jobb alsó Profil menüben tudod szerkeszteni, ott a profilképedet is lecserélheted.',
  },
  {
    match: (text: string, words: string[]) =>
      hasPhrase(text, ['vorqyne coin']) ||
      (hasWord(words, 'coin') && hasAny(words, ['mire', 'mirejo', 'mire jo', 'kulonbseg', 'mi'])),
    answer:
      'Kétféle coin van. A COIN a LIVE ajándékokra való, valódi pénzbeli értékkel. A VORQYNE COIN-nak nincs pénzbeli értéke: profilkép-keretekre, szerencsekerékre és játékokra használhatod.',
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['ajandek', 'ajandekot', 'ajandekok']) &&
      hasAny(words, ['mennyibe', 'ar', 'arak', 'kuldjek', 'kuldeni', 'hogy', 'milyen']),
    answer:
      'LIVE-ban hat ajándékot küldhetsz: AETHER 120, PRISMA 250, IGNIS 900, VELOCITY 1800, NOCTIS 5000 és NEXUS 9000 COIN. Mindegyiket ×1, ×3 és ×5 kombóban is elküldheted.',
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['keret', 'keretet', 'keretek']) &&
      hasAny(words, ['mennyibe', 'ar', 'arak', 'venni', 'vasarolni', 'hogy', 'milyen']),
    answer:
      'A profilkép-kereteket VORQYNE COIN-ért veheted meg: Neon Kristály 50, Rózsaszín Fénykorona 80, Lila Csillagaura 200, Kék Gyöngyhullám 300, Kristály Korona 700, Tűzgyűrű 1000, Jégkristály Korona 2500 és Lángörvény 5000 VORQYNE COIN.',
  },
  {
    match: (text: string, words: string[]) => hasWord(words, 'szerencsekerek') || hasPhrase(text, ['szerencse kerek']),
    answer:
      'A szerencsekerékkel 24 óránként egyszer ingyen pörgethetsz. Nyerhetsz 1, 3 vagy 5 VORQYNE COIN-t, illetve profilkép-keretet is.',
  },
  {
    match: (text: string, words: string[]) =>
      hasWord(words, 'gemstorm') ||
      (hasWord(words, 'jatek') && hasAny(words, ['hogy', 'hogyan', 'mukodik', 'szabaly'])),
    answer:
      'A VORQYNE GEMSTORM két valódi játékos párbaja, tét nélkül. Öt forduló van, aki több pontot szerez, az nyer, és a győztes fix 10 VORQYNE COIN-t kap.',
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['webshop', 'rendelni', 'rendeles', 'rendelhetek', 'rendel', 'vasarolni', 'bolt', 'termek']) &&
      hasAny(words, ['hogy', 'hogyan', 'tudok', 'lehet', 'mikor', 'mennyibe', 'rendelhetek']),
    answer:
      'A webshopban meg tudod nézni a VORQYNE termékeket, de az éles rendelés és fizetés még nem érhető el. Amint elindul, az appban fogod tudni leadni a rendelésedet.',
  },
  {
    match: (text: string, words: string[]) =>
      (hasWord(words, 'vorqi') || hasPhrase(text, ['kapcsolhatlak ki', 'kikapcsolhatlak'])) &&
      hasAny(words, ['kikapcsolni', 'kikapcsolas', 'kapcsolhatlak', 'kikapcsolhatlak', 'eltuntetni', 'leallitani', 'rejtse', 'rejteni']),
    answer:
      'Engem a Beállításokban tudsz kikapcsolni, a VORQI AI segéd résznél. Ott a lebegő ikon megjelenítését is külön kapcsolhatod.',
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['beallitasok', 'beallitas']) &&
      hasAny(words, ['hol', 'hogy', 'hogyan', 'talalom']),
    answer: 'A beállításokat a Profil oldal menüjében találod meg.',
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['nyelv', 'nyelven', 'nyelvek']) &&
      hasAny(words, ['beszelsz', 'tudsz', 'hany', 'valtoztatni', 'allitani']),
    answer:
      '32 európai nyelven beszélek. A nyelvet a VORQI képernyő jobb felső sarkában, a földgömb ikonnal tudod váltani. 🌍',
  },
];

/**
 * Helyi válasz, ha a kérdés köszönés, szleng vagy ismert GYIK.
 * Egyébként null, és a modell válaszol.
 */
export function vorqiLocalAnswer(raw: string): string | null {
  const text = normalize(raw);
  if (!text) return null;
  const words = text.split(' ');

  // Köszönések és szleng: természetes válasz, visszakérdezés nélkül.
  if (words.length <= 4 && hasAny(words, GREETINGS)) {
    return 'Szia! 😊 Jól vagyok, köszönöm. Miben segíthetek?';
  }
  if (hasPhrase(text, ['jo reggelt'])) return 'Jó reggelt! 😊 Miben segíthetek ma?';
  if (hasPhrase(text, ['jo estet'])) return 'Jó estét! 😊 Miben segíthetek?';
  if (hasPhrase(text, ['jo ejszakat', 'jo ejt'])) {
    return 'Jó éjszakát! 🌙 Pihenj jól, holnap is itt leszek.';
  }
  if (hasPhrase(text, ['hogy vagy', 'hogy erzed magad', 'mi a helyzet', 'mi ujsag', 'mi van veled'])) {
    return 'Köszönöm, jól vagyok! 😊 Te hogy vagy? Miben segíthetek?';
  }
  if (hasPhrase(text, ['mi a neved', 'hogy hivnak', 'ki vagy'])) {
    return 'VORQI vagyok, a VORQYNE AI segédje. 😊 Kérdezz bátran az appról, vagy csak beszélgessünk!';
  }
  if (hasPhrase(text, ['koszonom', 'koszi', 'hala'])) {
    return 'Nagyon szívesen! 😊 Ha még valamiben segíthetek, csak szólj.';
  }
  if (hasPhrase(text, ['viszlat', 'szia szia', 'bye', 'megyek', 'csao'])) {
    return 'Szia, szép napot! 👋 Itt leszek, ha szükséged van rám.';
  }
  if (hasPhrase(text, ['unalom', 'unatkozom', 'beszelgessunk', 'meselj valamit'])) {
    return 'Persze, beszélgessünk! 😊 Meséljek egy rövid viccet, vagy inkább kérdezz valamit a VORQYNE-ról?';
  }
  if (hasPhrase(text, ['vicc', 'viccet'])) {
    return 'Rendben! 😄 Miért nem szeret a számítógép strandolni? Mert fél a vírustól. Tudok még egyet, ha szeretnéd!';
  }

  for (const item of FAQ) {
    if (item.match(text, words)) return item.answer;
  }
  return null;
}
