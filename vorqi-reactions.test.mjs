// VORQI reakció-állapotgép tesztek (Ákos specifikációja, 2027-01-01).
// Futtatás a repó gyökeréből: node --test vorqi-reactions.test.mjs
// (a meglévő *.test.mjs mintát követi)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  VorqiReactionState as S,
  VorqiReactionEvent as E,
  nextVorqiReaction,
  isLoopingReaction,
  createVorqiReactionMachine,
  VORQI_IDLE_TO_YAWN_MS,
  VORQI_MIN_RESPONDING_MS,
  vorqiRespondingReleaseDelayMs,
} from './lib/vorqiReactions.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('belépés után alapállás jön', () => {
  assert.equal(nextVorqiReaction(S.ENTER, E.CLIP_ENDED), S.IDLE);
});

test('tétlenségi lánc: idle -> ásítás -> pingpong -> idle', () => {
  assert.equal(nextVorqiReaction(S.IDLE, E.IDLE_TIMEOUT), S.YAWN);
  assert.equal(nextVorqiReaction(S.YAWN, E.CLIP_ENDED), S.PINGPONG);
  assert.equal(nextVorqiReaction(S.PINGPONG, E.CLIP_ENDED), S.IDLE);
});

test('gépelés indulásakor az ásítás azonnal megszakad', () => {
  assert.equal(nextVorqiReaction(S.YAWN, E.TYPING_START), S.LISTENING);
});

test('gépelés indulásakor a pingpong azonnal megszakad', () => {
  assert.equal(nextVorqiReaction(S.PINGPONG, E.TYPING_START), S.LISTENING);
});

test('gépelés figyelés: mező ürülésekor vissza alapállásba', () => {
  assert.equal(nextVorqiReaction(S.LISTENING, E.TYPING_STOP), S.IDLE);
});

test('válaszgenerálás minden állapotból gépelésre vált', () => {
  for (const from of [S.ENTER, S.IDLE, S.LISTENING, S.YAWN, S.PINGPONG]) {
    assert.equal(nextVorqiReaction(from, E.RESPONSE_START), S.RESPONDING, `innen: ${from}`);
  }
});

test('válasz alatt a gépelés nem írja felül a gépelő animációt', () => {
  assert.equal(nextVorqiReaction(S.RESPONDING, E.TYPING_START), S.RESPONDING);
  assert.equal(nextVorqiReaction(S.RESPONDING, E.RESPONSE_DONE), S.IDLE);
});

test('tétlenségi időzítő csak idle-ban hat', () => {
  assert.equal(nextVorqiReaction(S.LISTENING, E.IDLE_TIMEOUT), S.LISTENING);
  assert.equal(nextVorqiReaction(S.RESPONDING, E.IDLE_TIMEOUT), S.RESPONDING);
  assert.equal(nextVorqiReaction(S.YAWN, E.IDLE_TIMEOUT), S.YAWN);
});

test('hurkolt és egyszeri klipek besorolása', () => {
  assert.equal(isLoopingReaction(S.IDLE), true);
  assert.equal(isLoopingReaction(S.LISTENING), true);
  assert.equal(isLoopingReaction(S.RESPONDING), true);
  assert.equal(isLoopingReaction(S.ENTER), false);
  assert.equal(isLoopingReaction(S.YAWN), false);
  assert.equal(isLoopingReaction(S.PINGPONG), false);
});

test('gép: teljes forgatókönyv a specifikáció sorrendjében', () => {
  const seen = [];
  const m = createVorqiReactionMachine((s) => seen.push(s));
  assert.equal(m.state, S.ENTER); // megnyitás: integetés
  m.dispatch(E.CLIP_ENDED);
  assert.equal(m.state, S.IDLE); // alapállás
  m.dispatch(E.IDLE_TIMEOUT);
  assert.equal(m.state, S.YAWN); // csak nézik: ásítás
  m.dispatch(E.CLIP_ENDED);
  assert.equal(m.state, S.PINGPONG); // továbbra is nézik: pingpong
  m.dispatch(E.TYPING_START);
  assert.equal(m.state, S.LISTENING); // gépelni kezdenek: azonnal figyel
  m.dispatch(E.TYPING_STOP);
  assert.equal(m.state, S.IDLE);
  m.dispatch(E.RESPONSE_START);
  assert.equal(m.state, S.RESPONDING); // VORQI válaszol: gépel
  m.dispatch(E.RESPONSE_DONE);
  assert.equal(m.state, S.IDLE);
  assert.deepEqual(seen, [S.IDLE, S.YAWN, S.PINGPONG, S.LISTENING, S.IDLE, S.RESPONDING, S.IDLE]);
});

test('tétlenségi küszöb pozitív, másodperc nagyságrendű', () => {
  assert.ok(VORQI_IDLE_TO_YAWN_MS >= 3000 && VORQI_IDLE_TO_YAWN_MS <= 15000);
});

// --- Responding minimum megjelenési idő (Ákos, 2027-01-01) ------------
// A gépelő animáció kiváltója a felhasználói művelet (küldés/gyors
// opció), nem a natív generating jelző; a jelzés legalább ~1,2 mp-ig
// él, valódi generálásnál a generálás végéig.

test('responding minimum idő ~1,2 mp nagyságrendű', () => {
  assert.ok(VORQI_MIN_RESPONDING_MS >= 1000 && VORQI_MIN_RESPONDING_MS <= 2000);
});

test('generálás alatt a responding jelzés nem engedhető el', () => {
  assert.equal(vorqiRespondingReleaseDelayMs(1000, 1100, true), null);
  assert.equal(vorqiRespondingReleaseDelayMs(1000, 999999, true), null);
});

test('azonnali válasznál a responding a minimum időig él', () => {
  // A küldés pillanatában a teljes minimum hátra van.
  assert.equal(vorqiRespondingReleaseDelayMs(1000, 1000, false), VORQI_MIN_RESPONDING_MS);
  // Félidőnél a maradék a minimum fele.
  assert.equal(
    vorqiRespondingReleaseDelayMs(1000, 1000 + VORQI_MIN_RESPONDING_MS / 2, false),
    VORQI_MIN_RESPONDING_MS / 2,
  );
  // A minimum letelte után azonnal elengedhető.
  assert.equal(vorqiRespondingReleaseDelayMs(1000, 1000 + VORQI_MIN_RESPONDING_MS, false), 0);
  assert.equal(vorqiRespondingReleaseDelayMs(1000, 1000 + VORQI_MIN_RESPONDING_MS + 5000, false), 0);
});

// --- Szerkezeti rögzítések a bekötéshez (Ákos hibajelzései, 2027-01-01)

test('avatár: az áttűnés csak a readyToPlay állapot után indul (nincs fekete villanás)', () => {
  const avatar = read('./components/VorqiReactionAvatar.tsx');
  // A hátsó lejátszó kész állapota a kapu az áttűnés előtt.
  assert.match(avatar, /status === 'readyToPlay'/);
  assert.match(avatar, /backPlayer\.status === 'readyToPlay'/);
  // A ready-kapu a keresztáttűnés indítása ELŐTT szerepel a kódban.
  const readyGateAt = avatar.indexOf("status === 'readyToPlay'");
  const fadeAt = avatar.indexOf('Animated.parallel');
  assert.ok(readyGateAt > -1 && fadeAt > readyGateAt, 'a readyToPlay kapu megelőzi az áttűnést');
});

test('avatár: a klipek a helyi gyorsítótárból játszódnak, távoli tartalékkal', () => {
  const avatar = read('./components/VorqiReactionAvatar.tsx');
  assert.match(avatar, /ensureVorqiReactionClipsCached\(\)/);
  assert.match(avatar, /resolveVorqiReactionClipSource\(reaction\)/);
  const cache = read('./components/VorqiReactionClipCache.ts');
  // Csak hiányzó/üres fájl töltődik újra, a fájlnév a távoli névből jön.
  assert.match(cache, /downloadAsync/);
  assert.match(cache, /\(info\?\.size \?\? 0\) > 0/);
  assert.match(cache, /remoteUrl\.split\('\/'\)\.pop\(\)/);
  // Hiba esetén a távoli URL a forrás (a resolve a regiszterre esik vissza).
  assert.match(cache, /cachedUris\.get\(state\) \?\? VORQI_REACTION_CLIPS\[state\]/);
});

// --- Könyvet lapozgató klip az üresjárati rotációban (Ákos, 2027-01-01)
// A 'reading' állapot az ásítás mellé kerül: felváltva jönnek, a gépelés
// az olvasást is azonnal megszakítja, a küldés/gépelés szabálya érintetlen.

test('olvasás: gépelés indulásakor azonnal megszakad, mint az ásítás', () => {
  assert.equal(nextVorqiReaction(S.READING, E.TYPING_START), S.LISTENING);
});

test('olvasás: válasz indulásakor gépelő reakció jön (nem kerül a küldés és a gépelés közé)', () => {
  assert.equal(nextVorqiReaction(S.READING, E.RESPONSE_START), S.RESPONDING);
});

test('olvasás: a klip végén vissza alapállásba, az időzítő olvasás közben nem hat', () => {
  assert.equal(nextVorqiReaction(S.READING, E.CLIP_ENDED), S.IDLE);
  assert.equal(nextVorqiReaction(S.READING, E.IDLE_TIMEOUT), S.READING);
  assert.equal(nextVorqiReaction(S.READING, E.TYPING_STOP), S.READING);
});

test('olvasás: egyszer játszott klip, nem hurkolt állapot', () => {
  assert.equal(isLoopingReaction(S.READING), false);
});

test('üresjárati rotáció: az ásítás és az olvasás ciklusonként váltja egymást', () => {
  // Az első ciklus a korábbi viselkedés szerint az ásítás.
  assert.equal(nextVorqiReaction(S.IDLE, E.IDLE_TIMEOUT, 0), S.YAWN);
  assert.equal(nextVorqiReaction(S.IDLE, E.IDLE_TIMEOUT, 1), S.READING);
  assert.equal(nextVorqiReaction(S.IDLE, E.IDLE_TIMEOUT, 2), S.YAWN);
  assert.equal(nextVorqiReaction(S.IDLE, E.IDLE_TIMEOUT, 3), S.READING);
  // Paraméter nélkül is az ásítás az alapértelmezett első viselkedés.
  assert.equal(nextVorqiReaction(S.IDLE, E.IDLE_TIMEOUT), S.YAWN);
});

test('gép: rotációs forgatókönyv — ásítás-lánc után olvasás jön, gépelés megszakítja', () => {
  const m = createVorqiReactionMachine(() => {});
  assert.equal(m.state, S.ENTER);
  m.dispatch(E.CLIP_ENDED);
  assert.equal(m.state, S.IDLE);
  m.dispatch(E.IDLE_TIMEOUT); // 1. ciklus: ásítás
  assert.equal(m.state, S.YAWN);
  m.dispatch(E.CLIP_ENDED);
  assert.equal(m.state, S.PINGPONG);
  m.dispatch(E.CLIP_ENDED);
  assert.equal(m.state, S.IDLE);
  m.dispatch(E.IDLE_TIMEOUT); // 2. ciklus: olvasás
  assert.equal(m.state, S.READING);
  m.dispatch(E.TYPING_START); // gépelés: azonnal figyel
  assert.equal(m.state, S.LISTENING);
  m.dispatch(E.TYPING_STOP);
  assert.equal(m.state, S.IDLE);
  m.dispatch(E.IDLE_TIMEOUT); // 3. ciklus: újra ásítás
  assert.equal(m.state, S.YAWN);
});

test('könyves klip bekötése: asset-forrás a regiszterben, feloldás a cache-ben', () => {
  const clips = read('./components/VorqiReactionClips.ts');
  assert.match(clips, /VORQI_BOOK_CLIP_STATE = 'reading'/);
  assert.match(clips, /VORQI_BOOK_CLIP_ASSET: number = require\('\.\.\/assets\/vorqi\/vorqi-konyv-lapozas\.mp4'\)/);
  const cache = read('./components/VorqiReactionClipCache.ts');
  assert.match(cache, /if \(state === VORQI_BOOK_CLIP_STATE\) return VORQI_BOOK_CLIP_ASSET;/);
  // A könyves klip nem kerül a Storage-letöltési körbe.
  assert.doesNotMatch(clips, /reading: `\$\{VORQI_REACTION_STORAGE_BASE\}/);
});

test('Felfedezés-kártya: a könyves animált avatár van a kártyán, readyToPlay kapuval', () => {
  const explore = read('./explore.tsx');
  assert.match(explore, /<VorqiBookAvatar size=\{128\} \/>/);
  const book = read('./components/VorqiBookAvatar.tsx');
  // A videó csak readyToPlay után tűnik át az álló képre (nincs fekete villanás).
  assert.match(book, /status === 'readyToPlay'/);
  const readyAt = book.indexOf("status === 'readyToPlay'");
  const fadeAt = book.indexOf('Animated.timing(opacity');
  assert.ok(readyAt > -1 && fadeAt > readyAt, 'a readyToPlay kapu megelőzi az áttűnést');
  assert.match(book, /p\.muted = true/);
  assert.match(book, /p\.loop = true/);
});

test('vorqi.tsx: a responding kiváltója a felhasználói művelet, nem a generating jelző', () => {
  const screen = read('./vorqi.tsx');
  // A vezérlés a minimum-idős segédfüggvényre épül.
  assert.match(screen, /vorqiRespondingReleaseDelayMs\(respondingSinceRef\.current, Date\.now\(\), generating\)/);
  assert.match(screen, /const avatarResponding = generating \|\| respondingHold;/);
  assert.match(screen, /responding=\{avatarResponding\}/);
  // Küldésnél és a gyors opcióknál a művelet pillanatában indul.
  assert.match(screen, /\/\/ A gépelő animáció a küldés pillanatában indul[\s\S]*?beginResponding\(\)/);
  assert.match(screen, /function chooseLocalOption[\s\S]*?beginResponding\(\)/);
  assert.match(screen, /vorqi\.selectOption\(option\.id\)/);
  // A régi, csak generating-alapú bekötés nem térhet vissza.
  assert.doesNotMatch(screen, /responding=\{generating\}/);
});
