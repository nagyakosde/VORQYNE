import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  isIdentityQuestion,
  userIdentityReply,
  guardRepetitionLoop,
  LOOP_FALLBACK_REPLY,
} from './lib/vorqiBrain.js';

// VORQI válaszbiztonság (Ákos S23, 2027-01-01, 0.4.16):
// 1) „Trend ötletek” gyors parancsra a modell értelmetlen listát adott.
// 2) Lista-részletezésre a válasz szóismétlési hurokba esett.
// 3) „Mesélj magadról” kérdésre töredékes, értelmetlen válasz jött.
// A javítás: ellenőrzött helyi válasz a gyors parancsokra és az
// identitáskérdésekre, plusz JS-oldali ismétlés-őr a modellválaszokra.

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

async function loadAnswers() {
  const source = read('./lib/vorqiAnswers.ts')
    .replace(/export type VorqiOption = \{[^}]+\};/g, '')
    .replace(/export type VorqiReply = \{[^}]+\};/g, '')
    .replace(/: Record<[^>]+>/g, '')
    .replace(/: \[string, string\[\], string, string\[\], string\]\[\]/g, '')
    .replace(/: string\[\]/g, '')
    .replace(/: VorqiOption\[\]/g, '')
    .replace(/: VorqiReply \| null/g, '')
    .replace(/: string \| null/g, '')
    .replace(/: (string|number|boolean)/g, '');
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
}

test('identitás: „Mesélj magadról” és változatai felismerve, ékezettel, ékezet nélkül és elütéssel is', () => {
  for (const q of [
    'Mesélj magadról',
    'meselj magadrol',
    'Meséj magadrol',
    'meselj magadrool',
    'Mesélj magadról valamit!',
    'Ki vagy?',
    'ki vagy te',
    'Mutatkozz be!',
    'bemutatkozz',
    'Mi a neved?',
    'Ki készített téged?',
  ]) {
    assert.equal(isIdentityQuestion(q), true, q);
  }
  for (const q of ['Mesélj a tengerről', 'Mesélj egy viccet', 'Mesélj róla, milyen volt a napod', 'Milyen videótrend pörög most?']) {
    assert.equal(isIdentityQuestion(q), false, q);
  }
  assert.match(userIdentityReply(), /VORQI vagyok, a VORQYNE AI segédje/);
});

test('ismétlés-őr: a „történetet” hurok levágva, tiszta lezárással', () => {
  const loopText =
    'Találós kérdés egy olyan kérdés, amely nem egyértelmű, nem egyértelmű választ keres, hanem a válasz meggyőzést, értékességet, szívességet, egy kis történetet, ' +
    'történetet, '.repeat(24) +
    'történetet.';
  const out = guardRepetitionLoop(loopText);
  assert.ok(!out.includes('történetet, történetet'), out);
  assert.ok(out.length < loopText.length);
  assert.ok(out.startsWith('Találós kérdés'));
  assert.ok(!out.trimEnd().endsWith(','));
  assert.ok(out.includes('egy kis történetet…'), out);
});

test('ismétlés-őr: tiszta hurok helyett biztonságos lezárás', () => {
  const pure = 'Történetet, '.repeat(30).trim();
  assert.equal(guardRepetitionLoop(pure), LOOP_FALLBACK_REPLY);
});

test('ismétlés-őr: kifejezés-ciklus is levágva', () => {
  const cyc =
    'A videó elején mutasd meg a végeredményt, mert így mindenki érti, miről szól a felvétel: röviden és érthetően, '.repeat(1) +
    'röviden és érthetően, röviden és érthetően, röviden és érthetően.';
  const out = guardRepetitionLoop(cyc);
  assert.ok(!out.includes('érthetően, röviden'), out);
  assert.ok(out.length < cyc.length);
});

test('ismétlés-őr: normál szöveg változatlan', () => {
  const normal =
    'A VORQYNE-on rövid videókat nézhetsz, LIVE adást indíthatsz, és követheted a kedvenc alkotóidat. Ha kérdésed van a beállításokról, szívesen segítek részletesen is.';
  assert.equal(guardRepetitionLoop(normal), normal);
  const emphasis = 'Ez nagyon nagyon nagyon jó lett, örülök neki, és szívesen megmutatom máskor is neked.';
  assert.equal(guardRepetitionLoop(emphasis), emphasis);
  const list = 'Íme három ötlet:\n1. Erős kezdés – az első két másodperc számít\n2. Előtte–utána felvétel\n3. Kérdés a nézőkhöz a végén';
  assert.equal(guardRepetitionLoop(list), list);
  const prices = 'Az ajándékok: Neon Rózsa 5, Csillagpor Kávé 10, Holdfény Lufi 15, Szívfény 20 COIN, mindegyik ×1, ×3 és ×5 kombóban is küldhető.';
  assert.equal(guardRepetitionLoop(prices), prices);
});

test('helyi válasz: „Trend ötletek” gyors parancs ellenőrzött listát ad, nem a modellt', async () => {
  const { vorqiLocalReply } = await loadAnswers();
  const chip = vorqiLocalReply('Milyen videótrend pörög most a közösségben? Adj 3 ötletet!');
  assert.ok(chip, 'a gyors parancs promptjára helyi válasz kell');
  assert.match(chip.text, /Erős kezdés/);
  assert.match(chip.text, /Előtte–utána/);
  assert.match(chip.text, /Kérdés a nézőkhöz/);
  const label = vorqiLocalReply('Trend ötletek');
  assert.ok(label, 'a parancscímkére is helyi válasz kell');
  // Hasonló, de nem trend-téma: nem lophatja el a helyi réteg.
  assert.equal(vorqiLocalReply('Milyen trendi frizurát csináljak?'), null);
  assert.equal(vorqiLocalReply('Mesélj egy viccet'), null);
});

test('helyi válasz: lista-részletezés („Mesélj bővebben erről”) ellenőrzött tanácsot ad', async () => {
  const { vorqiLocalReply } = await loadAnswers();
  const reply = vorqiLocalReply('Mesélj bővebben erről: Erős kezdés – az első két másodpercben derüljön ki, miről szól a videó');
  assert.ok(reply, 'a részletező üzenetre helyi válasz kell');
  assert.match(reply.text, /felirat/i);
  assert.match(reply.text, /1\./);
});

test('helyi válasz: „Webshop” gyors parancs a kínálatot mutatja', async () => {
  const { vorqiLocalReply, vorqiLocalAnswer } = await loadAnswers();
  const chip = vorqiLocalReply('Mutasd a VORQYNE Webshop kínálatát!');
  assert.ok(chip, 'a webshop parancsra helyi válasz kell');
  assert.match(chip.text, /póló/);
  assert.match(chip.text, /gyerekruh/);
  // A rendelés menete továbbra is a rendelős választ kapja.
  assert.match(vorqiLocalAnswer('Hogyan rendelhetek a webshopból?'), /éles rendelés és fizetés még nem érhető el/);
});

test('rétegzés: „Mesélj magadról” nem a helyi GYIK, hanem az identitásút dolga', async () => {
  const { vorqiLocalReply } = await loadAnswers();
  assert.equal(vorqiLocalReply('Mesélj magadról'), null);
  assert.equal(isIdentityQuestion('Mesélj magadról'), true);
});

test('bekötés: a képernyő a natív asszisztens-üzeneteket az ismétlés-őrön át jeleníti meg', () => {
  const screen = read('./vorqi.tsx');
  assert.match(screen, /guardRepetitionLoop/);
  assert.match(screen, /message\.role === 'assistant' \? \{ \.\.\.message, text: guardRepetitionLoop\(message\.text\) \}/);
});
