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


// Válaszváltozatosság: ugyanarra a kérdésre VORQI nem ugyanazt a szöveget
// adja vissza egymás után, hanem a változatok közül mindig a következőt.
const variantCounters = new Map();

function pickVariant(key: string, variants: string[]): string {
  if (!variants || variants.length === 0) return '';
  const index = variantCounters.get(key) || 0;
  variantCounters.set(key, index + 1);
  return variants[index % variants.length];
}

const REPEAT_NOTES = [
  'Ezt az előbb is kérdezted, de szívesen elmondom újra, kicsit másképp. ',
  'Persze, elmondom még egyszer, más megfogalmazásban. ',
  'Rendben, itt van újra, röviden összefoglalva. ',
];

let lastLocalQuestion = '';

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
const OPTION_STEPS: Record<string, { texts: string[]; options?: [string, string][] }> = {
  upload: { texts: ['Videót az alsó navigáció közepén lévő + gombbal tudsz feltölteni. Válaszd ki vagy vedd fel a videót, adj hozzá feliratot, majd koppints a közzétételre. 😊'] },
  live: { texts: ['LIVE-ot az alsó navigáció közepén lévő + gomb menüjéből tudsz indítani. A LIVE és a valódi pénzes COIN használata 18 éves kortól érhető el.'] },
  coins: {
    texts: ['Melyik érdekel?'],
    options: [['coins-difference', 'Mi a különbség a két coin között?'], ['gift-prices', 'Ajándékárak'], ['frame-prices', 'Keretárak'], ['wheel', 'Szerencsekerék']],
  },
  'coins-difference': { texts: ['Kétféle coin van. A COIN a LIVE ajándékokra való, valódi pénzbeli értékkel. A VORQYNE COIN-nak nincs pénzbeli értéke: profilkép-keretekre, szerencsekerékre és játékokra használhatod.'] },
  'gift-prices': { texts: ['LIVE-ban normál ajándékok is vannak: Neon Rózsa 5, Csillagpor Kávé 10, Holdfény Lufi 15, Szívfény 20, Tapsvihar 25, Konfetti Ágyú 30, Neon Mikrofon 40 és Fénykorona 50 COIN. Prémium ajándékok: AETHER 120, PRISMA 250, IGNIS 900, VELOCITY 1800, NOCTIS 5000 és NEXUS 9000 COIN. Mindegyiket ×1, ×3 és ×5 kombóban is elküldheted, csak LIVE adásban.'] },
  'frame-prices': { texts: ['A profilkép-kereteket VORQYNE COIN-ért veheted meg: Neon Kristály 50, Rózsaszín Fénykorona 80, Lila Csillagaura 200, Kék Gyöngyhullám 300, Kristály Korona 700, Tűzgyűrű 1000, Jégkristály Korona 2500 és Lángörvény 5000 VORQYNE COIN.'] },
  wheel: { texts: ['A szerencsekerékkel 24 óránként egyszer ingyen pörgethetsz. Nyerhetsz 1, 3 vagy 5 VORQYNE COIN-t, illetve profilkép-keretet is.'] },
  shop: { texts: ['A webshopban meg tudod nézni a VORQYNE termékeket, de az éles rendelés és fizetés még nem érhető el. Amint elindul, az appban fogod tudni leadni a rendelésedet.'] },
  games: { texts: ['A VORQYNE GEMSTORM két valódi játékos párbaja, tét nélkül. Öt forduló van, aki több pontot szerez, az nyer, és a győztes fix 10 VORQYNE COIN-t kap.'] },
  other: { texts: ['Persze! 😊 Írd le nyugodtan a kérdésedet, és segítek.'] },
};

export function vorqiOptionReply(optionId: string): VorqiReply | null {
  const [, step] = String(optionId || '').split(':');
  const found = OPTION_STEPS[step];
  if (!found) return null;
  return {
    text: pickVariant(`option-${step}`, found.texts),
    options: found.options?.map(([id, label]) => ({ id: `hu:${id}`, label })),
  };
}

const FAQ = [
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['publikalni', 'publikalas', 'publikal', 'feltolteni', 'feltoltes', 'toltsek', 'tolthetek', 'posztolni', 'megosztani']) &&
      hasAny(words, ['video', 'videot', 'hogy', 'hogyan', 'tudok', 'lehet', 'szeretnek', 'akarok']),
    answers: [
      'Videót az alsó navigáció közepén lévő + gombbal tudsz feltölteni. Válaszd ki vagy vedd fel a videót, adj hozzá feliratot, majd koppints a közzétételre. 😊',
      'A feltöltéshez koppints az alsó sáv közepén lévő + gombra, válaszd ki vagy vedd fel a videót, írj hozzá feliratot, és tedd közzé. 😊',
      'Egyszerű: + gomb alul középen, videó kiválasztása vagy felvétele, felirat, majd közzététel. 😊',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      hasWord(words, 'live') &&
      hasAny(words, ['inditani', 'inditas', 'kezdeni', 'hogy', 'hogyan', 'tudok', 'lehet']),
    answers: [
      'LIVE-ot az alsó navigáció közepén lévő + gomb menüjéből tudsz indítani. A LIVE és a valódi pénzes COIN használata 18 éves kortól érhető el.',
      'A LIVE indítása az alsó + gomb menüjében van. Fontos: LIVE-hoz és valódi pénzes COIN-hoz 18 éves kor kell.',
      'Koppints alul középen a + gombra, ott találod a LIVE indítását. Ez 18 éves kortól érhető el, ahogy a valódi pénzes COIN is.',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['regisztralni', 'regisztracio', 'fiokot', 'jelentkezni']) &&
      hasAny(words, ['hogy', 'hogyan', 'tudok', 'lehet', 'kell']),
    answers: [
      'A bejelentkező képernyőn a regisztrációt választva tudsz fiókot létrehozni. A VORQYNE általános használata 16 éves kortól, a LIVE és a valódi pénzes COIN 18 éves kortól érhető el.',
      'Fiókot a bejelentkező képernyőről, a regisztrációval hozhatsz létre. Általános használat 16 éves kortól, LIVE és valódi pénzes COIN 18 éves kortól.',
      'A regisztrációt a bejelentkező képernyőn találod. 16 éves kortól használhatod az appot, a LIVE és a valódi pénzes COIN 18 éves kortól érhető el.',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['uzenetek', 'uzenetet', 'chatelni', 'irni']) &&
      hasAny(words, ['hol', 'hogy', 'hogyan', 'tudok', 'lehet', 'talalom']),
    answers: [
      'Az üzeneteket a Profil oldalon az Üzenetek gombbal éred el. Ott tudsz beszélgetést nyitni és válaszolni is.',
      'Üzenetekhez menj a Profil oldalra, és koppints az Üzenetek gombra. Beszélgetést nyitni és válaszolni is ott tudsz.',
      'A Profil oldalon lévő Üzenetek gomb visz a beszélgetéseidhez, ott tudsz írni és válaszolni is.',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['ertesitesek', 'ertesitest', 'csengo']) &&
      hasAny(words, ['hol', 'hogy', 'hogyan', 'talalom', 'allitani']),
    answers: [
      'Az értesítéseket az Üzeneteken belül találod, külön fülön. A kapcsolóikat ugyanott, a ⚙ Beállítás opcióban tudod állítani.',
      'Értesítések az Üzeneteken belül, külön fülön vannak. A kapcsolókat ott, a ⚙ Beállítás alatt állíthatod.',
      'Nyisd meg az Üzeneteket, ott külön fülön találod az értesítéseket, a ⚙ Beállításban pedig a kapcsolóikat.',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['profilkep', 'profilomat', 'profilom']) &&
      hasAny(words, ['valtoztatni', 'cserelni', 'szerkeszteni', 'hogy', 'hogyan', 'hol']),
    answers: [
      'A profilodat a jobb alsó Profil menüben tudod szerkeszteni, ott a profilképedet is lecserélheted.',
      'Profilkép cseréjéhez menj a jobb alsó Profil menübe, ott tudod szerkeszteni a profilodat.',
      'A jobb alsó Profil menüben éred el a profil szerkesztését, a profilkép cseréjét is.',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      hasPhrase(text, ['vorqyne coin']) ||
      (hasWord(words, 'coin') && hasAny(words, ['mire', 'mirejo', 'mire jo', 'kulonbseg', 'mi'])),
    answers: [
      'Kétféle coin van. A COIN a LIVE ajándékokra való, valódi pénzbeli értékkel. A VORQYNE COIN-nak nincs pénzbeli értéke: profilkép-keretekre, szerencsekerékre és játékokra használhatod.',
      'A COIN a LIVE ajándékokra való, valódi pénzbeli értékkel. A VORQYNE COIN más: nincs pénzbeli értéke, keretekre, szerencsekerékre és játékokra jó.',
      'Két coinrendszer fut egymás mellett: COIN LIVE ajándékokra, valódi pénzbeli értékkel; VORQYNE COIN pénzbeli érték nélkül, keretekre, szerencsekerékre és játékokra.',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['ajandek', 'ajandekot', 'ajandekok']) &&
      hasAny(words, ['mennyibe', 'ar', 'arak', 'kuldjek', 'kuldeni', 'hogy', 'milyen']),
    answers: [
      'LIVE-ban normál ajándékok is vannak: Neon Rózsa 5, Csillagpor Kávé 10, Holdfény Lufi 15, Szívfény 20, Tapsvihar 25, Konfetti Ágyú 30, Neon Mikrofon 40 és Fénykorona 50 COIN. Prémium ajándékok: AETHER 120, PRISMA 250, IGNIS 900, VELOCITY 1800, NOCTIS 5000 és NEXUS 9000 COIN. Mindegyiket ×1, ×3 és ×5 kombóban is elküldheted, csak LIVE adásban.',
      'Hat LIVE ajándék van: AETHER 120, PRISMA 250, IGNIS 900, VELOCITY 1800, NOCTIS 5000, NEXUS 9000 COIN, mindegyik ×1, ×3 és ×5 kombóban is.',
      'Az ajándékárak: AETHER 120, PRISMA 250, IGNIS 900, VELOCITY 1800, NOCTIS 5000 és NEXUS 9000 COIN. Kombóban ×1, ×3 és ×5 is küldhető.',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['keret', 'keretet', 'keretek']) &&
      hasAny(words, ['mennyibe', 'ar', 'arak', 'venni', 'vasarolni', 'hogy', 'milyen']),
    answers: [
      'A profilkép-kereteket VORQYNE COIN-ért veheted meg: Neon Kristály 50, Rózsaszín Fénykorona 80, Lila Csillagaura 200, Kék Gyöngyhullám 300, Kristály Korona 700, Tűzgyűrű 1000, Jégkristály Korona 2500 és Lángörvény 5000 VORQYNE COIN.',
      'Keretárak VORQYNE COIN-ban: Neon Kristály 50, Rózsaszín Fénykorona 80, Lila Csillagaura 200, Kék Gyöngyhullám 300, Kristály Korona 700, Tűzgyűrű 1000, Jégkristály Korona 2500, Lángörvény 5000.',
      'Ezek a keretek kaphatók VORQYNE COIN-ért: Neon Kristály 50, Rózsaszín Fénykorona 80, Lila Csillagaura 200, Kék Gyöngyhullám 300, Kristály Korona 700, Tűzgyűrű 1000, Jégkristály Korona 2500 és Lángörvény 5000.',
    ],
  },
  {
    match: (text: string, words: string[]) => hasWord(words, 'szerencsekerek') || hasPhrase(text, ['szerencse kerek']),
    answers: [
      'A szerencsekerékkel 24 óránként egyszer ingyen pörgethetsz. Nyerhetsz 1, 3 vagy 5 VORQYNE COIN-t, illetve profilkép-keretet is.',
      'Szerencsekeréken 24 óránként egyszer pörgethetsz ingyen, 1, 3 vagy 5 VORQYNE COIN-ért, de keretet is nyerhetsz.',
      'Naponta egyszer ingyen pörgethetsz a szerencsekeréken. A nyeremény 1, 3 vagy 5 VORQYNE COIN, illetve profilkép-keret lehet.',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      hasWord(words, 'gemstorm') ||
      (hasWord(words, 'jatek') && hasAny(words, ['hogy', 'hogyan', 'mukodik', 'szabaly'])),
    answers: [
      'A VORQYNE GEMSTORM két valódi játékos párbaja, tét nélkül. Öt forduló van, aki több pontot szerez, az nyer, és a győztes fix 10 VORQYNE COIN-t kap.',
      'GEMSTORM-ban két valódi játékos játszik egymás ellen, tét nélkül, öt fordulóban. A több pontot szerző nyer, fix 10 VORQYNE COIN-nal.',
      'A GEMSTORM tét nélküli párbaj két valódi játékos között: öt forduló, több pont nyer, a győztes fix 10 VORQYNE COIN-t kap.',
    ],
  },
  {
    // „Webshop” gyors parancs: a kínálatra kérdez, nem a rendelés menetére.
    match: (text: string, words: string[]) =>
      hasAny(words, ['webshop', 'webaruhaz', 'bolt']) &&
      hasAny(words, ['kinalatat', 'kinalat', 'kinalata', 'valasztek', 'valasztekat', 'termekek', 'termekeket']),
    answers: [
      'A VORQYNE webshopban VORQYNE- és VORQI-mintás termékeket találsz: pólókat, kapucnis pulóvereket, bögréket és sapkákat, sőt gyerekruhákat is. A termékeket már meg tudod nézni, de az éles rendelés és fizetés még nem érhető el — amint elindul, az appban jelezzük.',
      'A webshop kínálatában VORQYNE- és VORQI-mintás pólók, kapucnis pulóverek, bögrék, sapkák és gyerekruhák vannak. Nézelődni már tudsz, éles rendelés és fizetés még nem érhető el.',
      'Ezeket találod a VORQYNE webshopban: pólókat, kapucnis pulóvereket, bögréket, sapkákat és gyerekruhákat, VORQYNE- és VORQI-mintával. Rendelni és fizetni még nem lehet, amint elindul, az appban jelezzük.',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['webshop', 'rendelni', 'rendeles', 'rendelhetek', 'rendel', 'vasarolni', 'bolt', 'termek']) &&
      hasAny(words, ['hogy', 'hogyan', 'tudok', 'lehet', 'mikor', 'mennyibe', 'rendelhetek']),
    answers: [
      'A webshopban meg tudod nézni a VORQYNE termékeket, de az éles rendelés és fizetés még nem érhető el. Amint elindul, az appban fogod tudni leadni a rendelésedet.',
      'A termékeket már meg tudod nézni a webshopban, rendelni és fizetni viszont még nem lehet. Amint elindul, az appban adhatod majd le a rendelést.',
      'Webshopban egyelőre nézelődni tudsz a VORQYNE termékek között; éles rendelés és fizetés még nincs, induláskor az appban lesz elérhető.',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      (hasWord(words, 'vorqi') || hasPhrase(text, ['kapcsolhatlak ki', 'kikapcsolhatlak'])) &&
      hasAny(words, ['kikapcsolni', 'kikapcsolas', 'kapcsolhatlak', 'kikapcsolhatlak', 'eltuntetni', 'leallitani', 'rejtse', 'rejteni']),
    answers: [
      'Engem a Beállításokban tudsz kikapcsolni, a VORQI AI segéd résznél. Ott a lebegő ikon megjelenítését is külön kapcsolhatod.',
      'A Beállításokban, a VORQI AI segéd résznél tudsz kikapcsolni. A lebegő ikont is ott kapcsolhatod külön.',
      'Kikapcsolni a Beállítások VORQI AI segéd részénél tudsz, a lebegő ikon kapcsolója is ott van.',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['beallitasok', 'beallitas']) &&
      hasAny(words, ['hol', 'hogy', 'hogyan', 'talalom']),
    answers: [
      'A beállításokat a Profil oldal menüjében találod meg.',
      'Beállításokhoz a Profil oldal menüjébe menj.',
      'A Profil oldal menüjében találod a beállításokat.',
    ],
  },
  {
    match: (text: string, words: string[]) =>
      hasAny(words, ['nyelv', 'nyelven', 'nyelvek']) &&
      hasAny(words, ['beszelsz', 'tudsz', 'hany', 'valtoztatni', 'allitani']),
    answers: [
      'Az app felülete és a köszönésem 32 európai nyelven elérhető, a nyelvet a VORQI képernyő jobb felső sarkában, a földgömb ikonnal tudod váltani. Szabad beszélgetésben nyelvenként eltérhet a minőségem, ezen még dolgozunk. 🌍',
      '32 európai nyelv közül választhatsz a jobb felső földgömb ikonnal: a felület és a köszönés minden nyelven megy, a szabad válasz minősége nyelvenként még nem egyforma. 🌍',
      'A felület 32 európai nyelven használható, váltani a jobb felső földgömb ikonnal tudsz. Őszintén: emberi szintű beszélgetés még nem minden nyelven egyformán erős nálam. 🌍',
    ],
  },
  {
    // „Trend ötletek” gyors parancs és változatai. Ellenőrzött válasz jár:
    // élő közösségi adatot VORQI nem lát, ezért számot/trendet nem talál
    // ki — bevált, tényszerű alkotói formátumokat ad. (Ákos S23,
    // 2027-01-01: a modell erre értelmetlen, sablonos listát generált.)
    // A „trend” illeszkedés pontos szóra megy, hogy a „trendi” típusú
    // beszélgetést ne lopja el.
    match: (text: string, words: string[]) =>
      words.includes('videotrend') ||
      words.includes('videotrendek') ||
      hasPhrase(text, ['trend otletek', 'video trend']) ||
      (words.includes('trend') &&
        ['otlet', 'otletet', 'otleteket', 'otletek'].some((w) => words.includes(w))),
    answers: [
      'Persze! Élő közösségi adatokat nem látok, ezért kész számokat nem ígérek, de ezek a formátumok szoktak jól működni rövid videóknál:\n1. Erős kezdés – az első két másodpercben derüljön ki, miről szól a videó\n2. Előtte–utána – mutasd meg a kiinduló állapotot és a kész eredményt\n3. Kérdés a nézőkhöz – egy egyszerű kérdés, amire kommentben lehet válaszolni\nBármelyiket választod, tegyél rá feliratot: sokan hang nélkül néznek videót.',
      'Mutatok három bevált formátumot — élő trendadatot nem látok, ezért számokat nem találok ki:\n1. Erős kezdés – az első két másodpercben derüljön ki, miről szól a videó\n2. Előtte–utána – mutasd meg a kiinduló állapotot és a kész eredményt\n3. Kérdés a nézőkhöz – egy egyszerű kérdés, amire kommentben lehet válaszolni\nA saját stílusod és a felirat sokat számít: sokan hang nélkül görgetnek.',
      'Három ötlet, ami rövid videóban jól szokott működni:\n1. Erős kezdés – az első két másodpercben derüljön ki, miről szól a videó\n2. Előtte–utána – mutasd meg a kiinduló állapotot és a kész eredményt\n3. Kérdés a nézőkhöz – egy egyszerű kérdés, amire kommentben lehet válaszolni\nÉlő közösségi számokat nem látok, ezért ezek nem garantált trendek, hanem bevált formátumok — a többit a stílusod adja.',
    ],
  },
  {
    // Lista-elemekre koppintva a felület „Mesélj bővebben erről: …”
    // üzenetet küld. Erre is ellenőrzött, tényszerű alkotói tanács jár,
    // nem a modell szabad generálása (az ismétlődési hurokba esett).
    match: (text: string, words: string[]) => hasPhrase(text, ['meselj bovebben errol', 'meselj bovebben', 'bovebben errol']),
    answers: [
      'Így tudod kibontani az ötletet videóvá:\n1. Kezdd a legerősebb pillanattal, ne a felvezetéssel\n2. Egy videó, egy gondolat — ne zsúfolj bele több témát\n3. Tegyél rá feliratot, mert sokan hang nélkül görgetnek\n4. A végén kérdezz vissza a nézőktől, attól indulnak be a kommentek\nHa leírod, melyik részét készítenéd el, segítek a szövegében is.',
      'Így lesz belőle kész videó:\n1. Az első pillanat legyen a legerősebb, ne a felvezetés\n2. Maradj egy gondolatnál, ne zsúfolj bele több témát\n3. Feliratot tegyél rá, sokan hang nélkül néznek videót\n4. A végén kérdezz vissza a nézőktől, hogy legyen komment\nÍrd le, melyik rész érdekel legjobban, és segítek megfogalmazni.',
    ],
  },
];

/**
 * Helyi válasz, ha a kérdés köszönés, szleng vagy ismert GYIK.
 * Egyébként null, és a modell válaszol.
 */

/**
 * Köszönésnél a modell válaszol természetesen, saját szavaival; a helyi
 * réteg csak a lépcsőzetes opciókat adja hozzá a válasz alá.
 */
export function vorqiGreetingReplyOptions(raw: string): VorqiOption[] {
  const text = normalize(raw);
  if (!text) return [];
  const words = text.split(' ');
  for (const [lang, , , howPhrases] of LANG_GREETINGS) {
    if (howPhrases.some((phrase) => text === phrase || text.startsWith(`${phrase} `) || text.endsWith(` ${phrase}`) || (words.length <= 3 && phrase.indexOf(' ') === -1 && words.includes(phrase)))) {
      return vorqiGreetingOptions(lang);
    }
  }
  if (words.length <= 5) {
    for (const [lang, greetings] of LANG_GREETINGS) {
      const hit = greetings.some(
        (greeting) => text === greeting || text.startsWith(`${greeting} `) || (greeting.indexOf(' ') === -1 && (/[^a-z0-9]/.test(greeting) ? words.includes(greeting) : hasWord(words, greeting))),
      );
      if (hit) return vorqiGreetingOptions(lang);
    }
  }
  return [];
}

export function vorqiLocalReply(raw: string): VorqiReply | null {
  const answer = vorqiLocalAnswer(raw);
  return answer ? { text: answer } : null;
}

/**
 * Csak ellenőrzött ténykérdésekre ad helyi választ (árak, lépések,
 * korhatár, bolt állapota), változó megfogalmazásban. Köszönésre,
 * beszélgetésre, Muse-ra és „miben tudsz segíteni” kérdésre a modell
 * válaszol természetesen, nem sablonból.
 */
export function vorqiLocalAnswer(raw: string): string | null {
  const text = normalize(raw);
  if (!text) return null;
  const words = text.split(' ');

  for (let i = 0; i < FAQ.length; i += 1) {
    const item = FAQ[i];
    if (item.match(text, words)) {
      const repeated = text === lastLocalQuestion;
      lastLocalQuestion = text;
      const answer = pickVariant(`faq-${i}`, item.answers);
      return repeated ? pickVariant('repeat-note', REPEAT_NOTES) + answer : answer;
    }
  }
  lastLocalQuestion = text;
  return null;
}
