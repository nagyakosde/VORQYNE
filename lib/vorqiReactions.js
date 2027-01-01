/**
 * VORQI reakció-animáció állapotgép (tiszta logika, React-független).
 *
 * A VORQI chat fejléc-avatárját vezérli külön klipfájlokkal állapotonként.
 * Minden klip ugyanabból az alapállásból indul és ugyanoda érkezik, ezért
 * az állapotváltás képtörés nélkül, rövid keresztáttűnéssel illeszthető.
 *
 * Állapotok:
 *  - enter:     chat megnyitásakor egyszer, integetés + izgés-mozgás
 *  - idle:      nyugalmi alapállás, hurkolva (enyhe lebegés/légzés)
 *  - listening: a felhasználó gépel a mezőbe -> figyelmes bólogatás, hurkolva
 *  - responding: VORQI válaszol -> robotkaros gépelés, hurkolva
 *  - yawn:      tétlenség után ásítás (kéz a száj elé), egyszer
 *  - pingpong:  további tétlenségnél pingpongütős pattogtatás, egyszer,
 *               utána vissza idle-ba
 *  - reading:   könyvet lapozgató klip, egyszer; az üresjárati
 *               viselkedések közé tartozik, az ásítással ROTÁLVA:
 *               az egymást követő tétlenségi ciklusokban felváltva
 *               jön az ásítás-lánc és az olvasás (az első ciklus
 *               változatlanul az ásítás, ahogy eddig).
 *
 * Szabályok (Ákos specifikációja, 2027-01-01):
 *  - Gépelés indulásakor az ásítás/pingpong/olvasás AZONNAL megszakad.
 *  - Válaszgenerálás alatt a gépelés-figyelés nem írja felül a gépelést.
 *  - Tétlenségi lánc: idle -(5 mp)-> yawn -> pingpong -> idle, a
 *    következő ciklusban idle -(5 mp)-> reading -> idle, és így tovább
 *    felváltva. A küldés gombbal induló gépelés-animáció szabálya
 *    változatlan: a könyves klip sosem kerül a küldés és a gépelő
 *    reakció közé (a RESPONSE_START minden állapotból responding).
 */

export const VorqiReactionState = Object.freeze({
  ENTER: 'enter',
  IDLE: 'idle',
  LISTENING: 'listening',
  RESPONDING: 'responding',
  YAWN: 'yawn',
  PINGPONG: 'pingpong',
  READING: 'reading',
});

export const VorqiReactionEvent = Object.freeze({
  MOUNT: 'MOUNT',
  CLIP_ENDED: 'CLIP_ENDED',
  IDLE_TIMEOUT: 'IDLE_TIMEOUT',
  TYPING_START: 'TYPING_START',
  TYPING_STOP: 'TYPING_STOP',
  RESPONSE_START: 'RESPONSE_START',
  RESPONSE_DONE: 'RESPONSE_DONE',
});

/** Ennyi tétlenség után jön az ásítás (a specifikáció "pár másodperc" kérése). */
export const VORQI_IDLE_TO_YAWN_MS = 5000;

/**
 * A gépelő (responding) reakció minimum megjelenési ideje, ms.
 * A kiváltó maga a felhasználói művelet (küldés gomb, gyors parancs,
 * gyors opció), nem a natív generálási jelző: az azonnali (helyi,
 * sablon- vagy tudásbázis-) válaszoknál a jelző fel sem villan, ezért
 * a gépelő animációnak vezérlési szinten kell legalább ennyi ideig
 * látszania, különben a felhasználó sosem látja (Ákos, 2027-01-01).
 */
export const VORQI_MIN_RESPONDING_MS = 1200;

/**
 * Hány ms múlva engedhető el a gépelő reakció jelzése.
 *  - Amíg a natív generálás fut (generating=true): null — nem engedjük
 *    el, a jelzés a generálást követi a válasz teljes megjelenéséig.
 *  - Ha a minimum idő már letelt: 0 (azonnal elengedhető).
 *  - Különben a minimumból hátralévő ms.
 * Tiszta függvény, a képernyő időzítője erre épül.
 */
export function vorqiRespondingReleaseDelayMs(startedAtMs, nowMs, generating) {
  if (generating) return null;
  const remaining = VORQI_MIN_RESPONDING_MS - (nowMs - startedAtMs);
  return remaining > 0 ? remaining : 0;
}

/** Melyik állapothoz melyik klipkulcs tartozik (lásd VorqiReactionClips). */
export const VORQI_REACTION_CLIP_KEYS = Object.freeze({
  enter: 'enter',
  idle: 'idle',
  listening: 'listening',
  responding: 'responding',
  yawn: 'yawn',
  pingpong: 'pingpong',
  reading: 'reading',
});

/** Hurkolt klipek: ezeknél a CLIP_ENDED nem vált állapotot. */
const LOOPING = new Set([
  VorqiReactionState.IDLE,
  VorqiReactionState.LISTENING,
  VorqiReactionState.RESPONDING,
]);

export function isLoopingReaction(state) {
  return LOOPING.has(state);
}

/**
 * Tiszta átmenetfüggvény. Ismeretlen esemény vagy nem értelmezett
 * kombináció esetén az állapot változatlan marad (nincs kivétel).
 *
 * A harmadik paraméter (idleCycle) az addigi tétlenségi ciklusok
 * sorszáma: az IDLE_TIMEOUT célja ezen múlik — páros sorszámnál az
 * ásítás (a korábbi viselkedés), páratlannál az olvasás. Így rotál a
 * két üresjárati viselkedés anélkül, hogy a függvény állapota lenne;
 * a számlálót a gép (createVorqiReactionMachine) vezeti.
 */
export function nextVorqiReaction(state, event, idleCycle = 0) {
  const S = VorqiReactionState;
  const E = VorqiReactionEvent;
  switch (state) {
    case S.ENTER:
      if (event === E.CLIP_ENDED) return S.IDLE;
      if (event === E.TYPING_START) return S.LISTENING;
      if (event === E.RESPONSE_START) return S.RESPONDING;
      return state;
    case S.IDLE:
      if (event === E.IDLE_TIMEOUT) return idleCycle % 2 === 0 ? S.YAWN : S.READING;
      if (event === E.TYPING_START) return S.LISTENING;
      if (event === E.RESPONSE_START) return S.RESPONDING;
      return state;
    case S.LISTENING:
      if (event === E.TYPING_STOP) return S.IDLE;
      if (event === E.RESPONSE_START) return S.RESPONDING;
      return state;
    case S.RESPONDING:
      // Gépelés a válasz alatt nem szakítja meg a gépelő animációt;
      // a válasz végén úgyis idle/listening dönt a mező tartalma alapján.
      if (event === E.RESPONSE_DONE) return S.IDLE;
      return state;
    case S.YAWN:
      if (event === E.CLIP_ENDED) return S.PINGPONG;
      if (event === E.TYPING_START) return S.LISTENING;
      if (event === E.RESPONSE_START) return S.RESPONDING;
      return state;
    case S.PINGPONG:
      if (event === E.CLIP_ENDED) return S.IDLE;
      if (event === E.TYPING_START) return S.LISTENING;
      if (event === E.RESPONSE_START) return S.RESPONDING;
      return state;
    case S.READING:
      // Az olvasás az ásításhoz hasonlóan azonnal megszakad, amint a
      // felhasználó gépelni kezd vagy válasz indul; a klip végén
      // visszaáll az alapállás, ahonnan a rotáció folytatódik.
      if (event === E.CLIP_ENDED) return S.IDLE;
      if (event === E.TYPING_START) return S.LISTENING;
      if (event === E.RESPONSE_START) return S.RESPONDING;
      return state;
    default:
      return S.IDLE;
  }
}

/**
 * Kis vezérlő a komponenshez: tárolja az állapotot, eseményre léptet,
 * és szól, ha változott (a komponens ebből indítja a keresztáttűnést
 * és a tétlenségi időzítőt).
 */
export function createVorqiReactionMachine(onChange) {
  let state = VorqiReactionState.ENTER;
  // Az üresjárati ciklusok sorszáma az ásítás/olvasás rotációhoz:
  // minden IDLE állapotból induló tétlenségi átmenet lépteti.
  let idleCycle = 0;
  return {
    get state() {
      return state;
    },
    dispatch(event) {
      const fromIdleTimeout =
        state === VorqiReactionState.IDLE && event === VorqiReactionEvent.IDLE_TIMEOUT;
      const next = nextVorqiReaction(state, event, idleCycle);
      if (fromIdleTimeout && next !== state) idleCycle += 1;
      if (next !== state) {
        state = next;
        if (typeof onChange === 'function') onChange(state);
      }
      return state;
    },
  };
}
