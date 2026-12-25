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
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\u0370-\u04ff\s]/g, ' ')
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


export type VorqiOption = { id: string; label: string };
export type VorqiReply = { text: string; options?: VorqiOption[] };

const OPTION_LABELS: Record<string, string[]> = {
  hu: ['Videó feltöltése', 'LIVE indítása', 'Coin és ajándékok', 'Webshop', 'Játékok', 'Egyéb kérdés'],
  en: ['Upload a video', 'Start a LIVE', 'Coins and gifts', 'Webshop', 'Games', 'Another question'],
  de: ['Video hochladen', 'LIVE starten', 'Coins und Geschenke', 'Webshop', 'Spiele', 'Andere Frage'],
  fr: ['Publier une vidéo', 'Démarrer un LIVE', 'Coins et cadeaux', 'Boutique', 'Jeux', 'Autre question'],
  es: ['Subir un vídeo', 'Iniciar un LIVE', 'Coins y regalos', 'Tienda', 'Juegos', 'Otra pregunta'],
  it: ['Carica un video', 'Avvia una LIVE', 'Coin e regali', 'Negozio', 'Giochi', 'Altra domanda'],
  pt: ['Enviar um vídeo', 'Iniciar uma LIVE', 'Coins e presentes', 'Loja', 'Jogos', 'Outra pergunta'],
  nl: ["Video uploaden", 'LIVE starten', 'Coins en cadeaus', 'Webshop', 'Spellen', 'Andere vraag'],
  pl: ['Prześlij wideo', 'Rozpocznij LIVE', 'Coiny i prezenty', 'Sklep', 'Gry', 'Inne pytanie'],
  cs: ['Nahrát video', 'Spustit LIVE', 'Coiny a dárky', 'Obchod', 'Hry', 'Jiná otázka'],
  sk: ['Nahrať video', 'Spustiť LIVE', 'Coiny a darčeky', 'Obchod', 'Hry', 'Iná otázka'],
  ro: ['Încarcă un videoclip', 'Pornește un LIVE', 'Coinuri și cadouri', 'Magazin', 'Jocuri', 'Altă întrebare'],
  hr: ['Prenesi video', 'Pokreni LIVE', 'Coinovi i darovi', 'Trgovina', 'Igre', 'Drugo pitanje'],
  sl: ['Naloži video', 'Začni LIVE', 'Coini in darila', 'Trgovina', 'Igre', 'Drugo vprašanje'],
  bg: ['Качи видео', 'Стартирай LIVE', 'Койни и подаръци', 'Магазин', 'Игри', 'Друг въпрос'],
  el: ['Ανέβασε βίντεο', 'Ξεκίνα LIVE', 'Coins και δώρα', 'Κατάστημα', 'Παιχνίδια', 'Άλλη ερώτηση'],
  tr: ['Video yükle', 'LIVE başlat', 'Coin ve hediyeler', 'Mağaza', 'Oyunlar', 'Başka soru'],
  uk: ['Завантажити відео', 'Почати LIVE', 'Коїни та подарунки', 'Магазин', 'Ігри', 'Інше питання'],
  ru: ['Загрузить видео', 'Начать LIVE', 'Коины и подарки', 'Магазин', 'Игры', 'Другой вопрос'],
  fi: ['Lataa video', 'Aloita LIVE', 'Coinit ja lahjat', 'Kauppa', 'Pelit', 'Muu kysymys'],
  sv: ['Ladda upp video', 'Starta LIVE', 'Coins och gåvor', 'Butik', 'Spel', 'Annan fråga'],
  da: ['Upload video', 'Start LIVE', 'Coins og gaver', 'Butik', 'Spil', 'Andet spørgsmål'],
  no: ['Last opp video', 'Start LIVE', 'Coins og gaver', 'Butikk', 'Spill', 'Annet spørsmål'],
  et: ['Laadi video üles', 'Alusta LIVE-i', 'Coinid ja kingitused', 'Pood', 'Mängud', 'Muu küsimus'],
  lv: ['Augšupielādēt video', 'Sākt LIVE', 'Coini un dāvanas', 'Veikals', 'Spēles', 'Cits jautājums'],
  lt: ['Įkelti vaizdo įrašą', 'Pradėti LIVE', 'Coinai ir dovanos', 'Parduotuvė', 'Žaidimai', 'Kitas klausimas'],
  sq: ['Ngarko video', 'Nis LIVE', 'Coin dhe dhurata', 'Dyqani', 'Lojëra', 'Pyetje tjetër'],
  mk: ['Прикачи видео', 'Започни LIVE', 'Коини и подароци', 'Продавница', 'Игри', 'Друго прашање'],
  sr: ['Отпреми видео', 'Покрени LIVE', 'Коини и поклони', 'Продавница', 'Игре', 'Друго питање'],
  is: ['Hlaða upp myndbandi', 'Byrja LIVE', 'Coin og gjafir', 'Verslun', 'Leikir', 'Önnur spurning'],
  ga: ['Uaslódáil físeán', 'Tosaigh LIVE', 'Coins agus bronntanais', 'Siopa', 'Cluichí', 'Ceist eile'],
  mt: ['Tella’ vidjo', 'Ibda LIVE', 'Coins u rigali', 'Ħanut', 'Logħob', 'Mistoqsija oħra'],
};
const OPTION_IDS = ['upload', 'live', 'coins', 'shop', 'games', 'other'];

export function vorqiGreetingOptions(lang: string): VorqiOption[] {
  const labels = OPTION_LABELS[lang] || OPTION_LABELS.en;
  return OPTION_IDS.map((id, i) => ({ id: `${lang}:${id}`, label: labels[i] }));
}

// Köszönések 32 európai nyelven: [nyelv, köszönő szavak/kifejezések normalizált alakban,
// visszaköszönés + „miben segíthetek”, „hogy vagy” kifejezések, természetes válasz]
const LANG_GREETINGS: [string, string[], string, string[], string][] = [
  ['hu', ['szia', 'sziasztok', 'hali', 'udv', 'szevasz', 'szervusz', 'csa', 'csao', 'jo reggelt', 'jo napot', 'jo estet', 'szep jo reggelt'],
    'Szia! 😊 Örülök, hogy itt vagy. Miben segíthetek?',
    ['mizu', 'mizujs', 'mizus', 'hogy vagy', 'hogy erzed magad', 'mi a helyzet', 'mi ujsag', 'mi van veled', 'szia hogy vagy'],
    'Köszönöm, jól vagyok! 😊 Veled mi újság? Miben segíthetek?'],
  ['en', ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening', 'greetings'],
    'Hi there! 😊 Great to see you. How can I help you?',
    ['how are you', 'how is it going', 'hows it going', 'whats up', 'how do you feel'],
    "Thanks, I'm doing well! 😊 How about you? How can I help?"],
  ['de', ['hallo', 'guten morgen', 'guten tag', 'guten abend', 'servus', 'moin', 'gruss gott'],
    'Hallo! 😊 Schön, dass du da bist. Wie kann ich dir helfen?',
    ['wie geht es dir', 'wie gehts', 'wie geht es', 'was geht'],
    'Danke, mir geht es gut! 😊 Und dir? Wie kann ich dir helfen?'],
  ['fr', ['bonjour', 'salut', 'bonsoir', 'coucou'],
    'Bonjour ! 😊 Ravi de te voir. Comment puis-je t’aider ?',
    ['comment vas tu', 'comment allez vous', 'ca va', 'comment ca va'],
    'Merci, je vais très bien ! 😊 Et toi ? Comment puis-je t’aider ?'],
  ['es', ['hola', 'buenos dias', 'buenas tardes', 'buenas noches', 'buenas'],
    '¡Hola! 😊 Encantado de verte. ¿En qué puedo ayudarte?',
    ['como estas', 'que tal', 'como te va'],
    '¡Muy bien, gracias! 😊 ¿Y tú? ¿En qué puedo ayudarte?'],
  ['it', ['ciao', 'buongiorno', 'buonasera', 'salve'],
    'Ciao! 😊 Felice di vederti. Come posso aiutarti?',
    ['come stai', 'come va', 'tutto bene'],
    'Bene, grazie! 😊 E tu? Come posso aiutarti?'],
  ['pt', ['ola', 'bom dia', 'boa tarde', 'boa noite', 'oi'],
    'Olá! 😊 Que bom ver-te. Como posso ajudar?',
    ['como estas', 'como vai', 'tudo bem'],
    'Estou bem, obrigado! 😊 E contigo? Como posso ajudar?'],
  ['nl', ['hallo', 'goedemorgen', 'goedemiddag', 'goedenavond', 'hoi', 'dag'],
    'Hallo! 😊 Leuk je te zien. Waarmee kan ik je helpen?',
    ['hoe gaat het', 'hoe is het'],
    'Goed, dank je! 😊 En met jou? Waarmee kan ik je helpen?'],
  ['pl', ['czesc', 'dzien dobry', 'dobry wieczor', 'hej', 'witaj'],
    'Cześć! 😊 Miło Cię widzieć. W czym mogę pomóc?',
    ['jak sie masz', 'co slychac', 'jak tam'],
    'Dziękuję, u mnie dobrze! 😊 A u Ciebie? W czym mogę pomóc?'],
  ['cs', ['ahoj', 'dobry den', 'dobre rano', 'dobry vecer', 'cau', 'nazdar'],
    'Ahoj! 😊 Rád tě vidím. Jak ti můžu pomoct?',
    ['jak se mas', 'jak se vede'],
    'Děkuji, mám se dobře! 😊 A ty? Jak ti můžu pomoct?'],
  ['sk', ['ahoj', 'dobry den', 'dobre rano', 'dobry vecer', 'cau'],
    'Ahoj! 😊 Rád ťa vidím. Ako ti môžem pomôcť?',
    ['ako sa mas', 'ako sa dari'],
    'Ďakujem, mám sa dobre! 😊 A ty? Ako ti môžem pomôcť?'],
  ['ro', ['salut', 'buna ziua', 'buna dimineata', 'buna seara', 'buna'],
    'Salut! 😊 Mă bucur să te văd. Cu ce te pot ajuta?',
    ['ce faci', 'cum esti', 'cum merge'],
    'Mulțumesc, sunt bine! 😊 Tu ce faci? Cu ce te pot ajuta?'],
  ['hr', ['bok', 'dobro jutro', 'dobar dan', 'dobra vecer', 'pozdrav'],
    'Bok! 😊 Drago mi je što si tu. Kako ti mogu pomoći?',
    ['kako si', 'kako ide'],
    'Hvala, dobro sam! 😊 A ti? Kako ti mogu pomoći?'],
  ['sl', ['zivjo', 'dobro jutro', 'dober dan', 'dober vecer', 'pozdravljeni'],
    'Živjo! 😊 Vesel sem, da si tu. Kako ti lahko pomagam?',
    ['kako si', 'kako gre'],
    'Hvala, dobro sem! 😊 Pa ti? Kako ti lahko pomagam?'],
  ['bg', ['zdravei', 'dobro utro', 'dobar den', 'dobar vecher', 'здравей', 'добро утро'],
    'Здравей! 😊 Радвам се да те видя. С какво мога да помогна?',
    ['kak si', 'как си'],
    'Благодаря, добре съм! 😊 А ти? С какво мога да помогна?'],
  ['el', ['geia sou', 'geia sas', 'kalimera', 'kalispera', 'γεια σου', 'καλημερα', 'καλησπερα'],
    'Γειά σου! 😊 Χαίρομαι που σε βλέπω. Πώς μπορώ να βοηθήσω;',
    ['ti kaneis', 'τι κανεις'],
    'Καλά, ευχαριστώ! 😊 Εσύ; Πώς μπορώ να βοηθήσω;'],
  ['tr', ['merhaba', 'gunaydin', 'iyi gunler', 'iyi aksamlar', 'selam'],
    'Merhaba! 😊 Seni gördüğüme sevindim. Nasıl yardımcı olabilirim?',
    ['nasilsin', 'naber', 'ne haber'],
    'İyiyim, teşekkürler! 😊 Sen nasılsın? Nasıl yardımcı olabilirim?'],
  ['uk', ['pryvit', 'dobryi den', 'dobroho ranku', 'привіт', 'добрий день', 'доброго ранку'],
    'Привіт! 😊 Радий тебе бачити. Чим можу допомогти?',
    ['yak spravy', 'як справи'],
    'Дякую, у мене все добре! 😊 А в тебе? Чим можу допомогти?'],
  ['ru', ['privet', 'dobryi den', 'dobroe utro', 'привет', 'добрый день', 'доброе утро', 'здравствуйте'],
    'Привет! 😊 Рад тебя видеть. Чем могу помочь?',
    ['kak dela', 'как дела'],
    'Спасибо, у меня всё хорошо! 😊 А у тебя? Чем могу помочь?'],
  ['fi', ['hei', 'moi', 'huomenta', 'hyvaa huomenta', 'hyvaa paivaa', 'terve'],
    'Hei! 😊 Mukava nähdä sinua. Miten voin auttaa?',
    ['mita kuuluu', 'miten menee'],
    'Kiitos, hyvin menee! 😊 Entä sinulle? Miten voin auttaa?'],
  ['sv', ['hej', 'god morgon', 'god dag', 'god kvall', 'halloj'],
    'Hej! 😊 Kul att se dig. Hur kan jag hjälpa dig?',
    ['hur mar du', 'hur ar det', 'hur gar det'],
    'Tack, jag mår bra! 😊 Och du? Hur kan jag hjälpa dig?'],
  ['da', ['hej', 'godmorgen', 'god dag', 'godaften'],
    'Hej! 😊 Dejligt at se dig. Hvordan kan jeg hjælpe?',
    ['hvordan har du det', 'hvordan gar det'],
    'Tak, jeg har det godt! 😊 Og dig? Hvordan kan jeg hjælpe?'],
  ['no', ['hei', 'god morgen', 'god dag', 'god kveld', 'hallo'],
    'Hei! 😊 Hyggelig å se deg. Hvordan kan jeg hjelpe deg?',
    ['hvordan har du det', 'hvordan gar det'],
    'Takk, jeg har det bra! 😊 Og du? Hvordan kan jeg hjelpe deg?'],
  ['et', ['tere', 'tere hommikust', 'tere paevast', 'tere ohtust'],
    'Tere! 😊 Rõõm sind näha. Kuidas saan aidata?',
    ['kuidas laheb', 'kuidas elad'],
    'Aitäh, läheb hästi! 😊 Ja sul? Kuidas saan aidata?'],
  ['lv', ['sveiki', 'labrit', 'labdien', 'labvakar', 'cau'],
    'Sveiki! 😊 Prieks tevi redzēt. Kā varu palīdzēt?',
    ['ka klajas', 'ka iet'],
    'Paldies, man klājas labi! 😊 Un tev? Kā varu palīdzēt?'],
  ['lt', ['labas', 'labas rytas', 'laba diena', 'labas vakaras', 'sveiki'],
    'Labas! 😊 Džiaugiuosi tave matydamas. Kuo galiu padėti?',
    ['kaip sekasi', 'kaip gyveni'],
    'Ačiū, man sekasi gerai! 😊 O tau? Kuo galiu padėti?'],
  ['sq', ['pershendetje', 'miremengjes', 'miredita', 'mirembrema', 'tungjatjeta'],
    'Përshëndetje! 😊 Gëzohem që je këtu. Si mund të ndihmoj?',
    ['si je', 'si shkon'],
    'Faleminderit, jam mirë! 😊 Po ti? Si mund të ndihmoj?'],
  ['mk', ['zdravo', 'dobro utro', 'dobar den', 'здраво', 'добро утро', 'добар ден'],
    'Здраво! 😊 Мило ми е што си тука. Како можам да помогнам?',
    ['kako si', 'како си'],
    'Благодарам, добро сум! 😊 А ти? Како можам да помогнам?'],
  ['sr', ['zdravo', 'dobro jutro', 'dobar dan', 'здраво', 'добро јутро', 'добар дан'],
    'Здраво! 😊 Драго ми је што си ту. Како могу да помогнем?',
    ['kako si', 'како си'],
    'Хвала, добро сам! 😊 А ти? Како могу да помогнем?'],
  ['is', ['halló', 'halló', 'godan daginn', 'gott kvold', 'saell'],
    'Halló! 😊 Gaman að sjá þig. Hvernig get ég hjálpað?',
    ['hvad segir thu', 'hvernig hefur thu thad'],
    'Takk, mér líður vel! 😊 En þú? Hvernig get ég hjálpað?'],
  ['ga', ['dia dhuit', 'maidin mhaith', 'traithnona maith', 'haigh'],
    'Dia dhuit! 😊 Go deas tú a fheiceáil. Conas is féidir liom cabhrú?',
    ['conas ata tu', 'conas ta tu'],
    'Go maith, go raibh maith agat! 😊 Agus tusa? Conas is féidir liom cabhrú?'],
  ['mt', ['bongu', 'bonswa', 'sahha', 'hello'],
    'Bonġu! 😊 Kuntent li narak. Kif nista’ ngħin?',
    ['kif int', 'kif sejjer'],
    'Tajjeb, grazzi! 😊 U int? Kif nista’ ngħin?'],
];

// Lépcsőzetes opciók válasza: következő lépcső vagy azonnali, ellenőrzött válasz.
const OPTION_STEPS: Record<string, { text: string; options?: [string, string][] }> = {
  upload: { text: 'Videót az alsó navigáció közepén lévő + gombbal tudsz feltölteni. Válaszd ki vagy vedd fel a videót, adj hozzá feliratot, majd koppints a közzétételre. 😊' },
  live: { text: 'LIVE-ot az alsó navigáció közepén lévő + gomb menüjéből tudsz indítani. A LIVE és a valódi pénzes COIN használata 18 éves kortól érhető el.' },
  coins: {
    text: 'Melyik érdekel?',
    options: [['coins-difference', 'Mi a különbség a két coin között?'], ['gift-prices', 'Ajándékárak'], ['frame-prices', 'Keretárak'], ['wheel', 'Szerencsekerék']],
  },
  'coins-difference': { text: 'Kétféle coin van. A COIN a LIVE ajándékokra való, valódi pénzbeli értékkel. A VORQYNE COIN-nak nincs pénzbeli értéke: profilkép-keretekre, szerencsekerékre és játékokra használhatod.' },
  'gift-prices': { text: 'LIVE-ban hat ajándékot küldhetsz: AETHER 120, PRISMA 250, IGNIS 900, VELOCITY 1800, NOCTIS 5000 és NEXUS 9000 COIN. Mindegyiket ×1, ×3 és ×5 kombóban is elküldheted.' },
  'frame-prices': { text: 'A profilkép-kereteket VORQYNE COIN-ért veheted meg: Neon Kristály 50, Rózsaszín Fénykorona 80, Lila Csillagaura 200, Kék Gyöngyhullám 300, Kristály Korona 700, Tűzgyűrű 1000, Jégkristály Korona 2500 és Lángörvény 5000 VORQYNE COIN.' },
  wheel: { text: 'A szerencsekerékkel 24 óránként egyszer ingyen pörgethetsz. Nyerhetsz 1, 3 vagy 5 VORQYNE COIN-t, illetve profilkép-keretet is.' },
  shop: { text: 'A webshopban meg tudod nézni a VORQYNE termékeket, de az éles rendelés és fizetés még nem érhető el. Amint elindul, az appban fogod tudni leadni a rendelésedet.' },
  games: { text: 'A VORQYNE GEMSTORM két valódi játékos párbaja, tét nélkül. Öt forduló van, aki több pontot szerez, az nyer, és a győztes fix 10 VORQYNE COIN-t kap.' },
  other: { text: 'Persze! 😊 Írd le nyugodtan a kérdésedet, és segítek.' },
};

export function vorqiOptionReply(optionId: string): VorqiReply | null {
  const [, step] = String(optionId || '').split(':');
  const found = OPTION_STEPS[step];
  if (!found) return null;
  return {
    text: found.text,
    options: found.options?.map(([id, label]) => ({ id: `hu:${id}`, label })),
  };
}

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

export function vorqiLocalReply(raw: string): VorqiReply | null {
  const text = normalize(raw);
  if (!text) return null;
  const words = text.split(' ');

  // „Hogy vagy?” bármelyik nyelven: természetes válasz + opciók.
  for (const [lang, , , howPhrases, howAnswer] of LANG_GREETINGS) {
    if (howPhrases.some((phrase) => text === phrase || text.startsWith(`${phrase} `) || text.endsWith(` ${phrase}`) || (words.length <= 3 && phrase.indexOf(' ') === -1 && words.includes(phrase)))) {
      return { text: howAnswer, options: vorqiGreetingOptions(lang) };
    }
  }
  // Köszönés bármelyik nyelven: visszaköszönés ugyanazon a nyelven + opciók.
  if (words.length <= 5) {
    for (const [lang, greetings, reply] of LANG_GREETINGS) {
      const hit = greetings.some(
        (greeting) => text === greeting || text.startsWith(`${greeting} `) || (greeting.indexOf(' ') === -1 && (/[^a-z0-9]/.test(greeting) ? words.includes(greeting) : hasWord(words, greeting))),
      );
      if (hit) return { text: reply, options: vorqiGreetingOptions(lang) };
    }
  }

  const answer = vorqiLocalAnswer(raw);
  return answer ? { text: answer } : null;
}

export function vorqiLocalAnswer(raw: string): string | null {
  const text = normalize(raw);
  if (!text) return null;
  const words = text.split(' ');

  if (hasPhrase(text, ['jo ejszakat', 'jo ejt'])) {
    return 'Jó éjszakát! 🌙 Pihenj jól, holnap is itt leszek.';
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
