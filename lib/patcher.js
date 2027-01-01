// VORQYNE patcher — valós idejű frissítő-töltőképernyő logikája
// (előkészítő ág: feature/native-share; Ákos kérése és a Geminivel
// közösen rögzített terv, 2027-01-01).
//
// A patcher az app indulásakor fut: felül a VORQI-intróvideó loopol
// HANGGAL (Ákos kifejezett javítása — nem némítva), alatta a sáv a
// TÉNYLEGES folyamatot követi 0%-tól 100%-ig, nem ál-töltés:
//
//   connection  0–20%   backend health ping (3 mp időkorlát)
//   version    20–40%   expo-updates verzióellenőrzés
//   download   40–90%   a frissítés valós letöltési folyamata
//   launch     90–100%  session/cache előkészítés, majd navigálás
//
// Ez a modul a tiszta, React-mentes mag: százalék-számítás, monoton
// garancia, újrapróbálkozási politika és maga a futtató (runPatcher)
// befecskendezett függőségekkel, hogy node-tesztben is ellenőrizhető
// legyen. A képernyő és a hook a components/ alatt él.

export const PATCHER_STEPS = [
  { key: 'connection', label: 'Kapcsolat ellenőrzése', from: 0, to: 20 },
  { key: 'version', label: 'Legújabb verzió keresése', from: 20, to: 40 },
  { key: 'download', label: 'Frissítés letöltése (ha szükséges)', from: 40, to: 90 },
  { key: 'launch', label: 'Alkalmazás indítása', from: 90, to: 100 },
];

export const PATCHER_CONNECTION_TIMEOUT_MS = 3000;

// Kapcsolódási / verzióhiba esetén 2 automatikus újrapróbálkozás,
// rövid, növekvő várakozással (0,8 mp, majd 1,6 mp).
export const PATCHER_RETRY_DELAYS_MS = [800, 1600];

// Ismeretlen letöltési méretnél a sáv letöltés közben legfeljebb
// eddig kúszik; a 90%-ot csak a sikeres lezárás adja meg.
export const PATCHER_UNKNOWN_DOWNLOAD_CAP = 85;

// „Nincs frissítés" esetén a 40→90% tartomány gyors, egyenletes
// átmenete (a terv 250–400 ms sávjának közepe) — nincs látható ugrás.
export const PATCHER_NO_UPDATE_GLIDE_MS = 320;

// 100%-nál a képernyő (és a hangerő) ennyi idő alatt halványul ki.
export const PATCHER_COMPLETE_FADE_MS = 320;

// Az intró egy teljes lejátszása: a patcher legalább eddig látszik,
// hogy a 10 mp-es VORQI-intró ne vágódjon el akkor sem, ha a hálózat
// gyors (Ákos szabálya: az app felülete csak az indulási animáció
// után jelenik meg teljesen; a korábbi boot is 10 mp minimumot tartott).
export const PATCHER_MIN_DURATION_MS = 10000;

// Gemini hang-finimítás: az intró alaphangerője 0,7–0,85 között.
// A kilépő fade ezt az alapot szorozza (1,0→0,0 faktor) 0-ra.
export const PATCHER_INTRO_BASE_VOLUME = 0.8;

// A várakozó lépések „kúszási" üteme a sáv simításához.
export const PATCHER_TICK_MS = 90;

export function patcherStepRange(key) {
  return PATCHER_STEPS.find((s) => s.key === key) || null;
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));

// Ismert méretű letöltés: lineáris leképezés a 40–90% sávra.
export function patcherKnownDownloadPercent(ratio) {
  return 40 + clamp01(ratio) * 50;
}

// Ismeretlen méretű letöltés: exponenciálisan lassuló közelítés,
// letöltés közben legfeljebb PATCHER_UNKNOWN_DOWNLOAD_CAP-ig.
export function patcherUnknownDownloadPercent(downloadedMB) {
  const mb = Math.max(0, downloadedMB || 0);
  const pct = 40 + (1 - Math.exp(-mb / 16)) * 45;
  return Math.min(PATCHER_UNKNOWN_DOWNLOAD_CAP, pct);
}

// Egységes belépő a letöltési callbackhez: ha a teljes méret ismert
// (total > 0), arányt számolunk; ha nem, a letöltött MB-ból becsülünk.
export function patcherDownloadPercent(downloaded, total) {
  if (total && total > 0) return patcherKnownDownloadPercent(downloaded / total);
  return patcherUnknownDownloadPercent(downloaded);
}

// A százalék sosem lép vissza (pl. 42%-ról 38%-ra).
export function patcherMonotonic(previous, next) {
  return Math.max(previous || 0, next || 0);
}

// Várakozó lépés közben a sáv a lépés plafonja felé kúszik,
// exponenciálisan lassulva, de azt sosem éri el magától.
export function patcherCreep(current, cap) {
  if (current >= cap) return current;
  return current + (cap - current) * 0.15;
}

// A kilépő fade hangerő-rampe: az alaphangerő a fade haladtával
// lineárisan 0-ra csökken (a kép fade-jével együtt, 320 ms).
export function patcherFadeVolume(baseVolume, fadeProgress) {
  return Math.max(0, (baseVolume || 0) * (1 - clamp01(fadeProgress)));
}

// A sávanimáció assetje Ákos saját vágása a Gemini-klipből
// (assets/intro/vorqyne-patcher-bar.mp4; 1140×230, a sáv keretére
// vágva, hangsáv nélkül, sűrű kulcskockákkal a pontos
// kereséshez). A klip eredeti idővonala maradt meg, ezért a
// leképezés állandói ehhez a változathoz vannak kimérve
// (képkockánkénti számlálóolvasás, 2027-01-01):
//   - az égetett számláló ~1,0 mp-ig 0%-on áll (fej),
//   - utána közel egyenletesen fut 100%-ig,
//   - a 100%-ot ~8,9 mp-nél éri el, onnan a záróeffekt fut
//     (villanás, szikrák, elektromos gyűrű) a fájl végéig.
// A valós százalék ezért a [HEAD, duration − FINALE] töltési
// szakaszra képeződik le (lásd patcherBarTimeForPercent), így az
// égetett számláló végig a valós haladást mutatja (ellenőrzött
// pontok: valós 50% → a klip ~52%-ot, valós 11% → ~10%-ot mutat);
// 100%-nál a komponens a záróeffektet játssza le a töltési
// szakasz végétől.
export const PATCHER_BAR_HEAD_SEC = 1.0;
export const PATCHER_BAR_FINALE_SEC = 1.1;

// A sávvideó tényleges hossza (a mellékelt asseté). Csak addig
// tartalék, amíg a lejátszó a saját valós duration értékét nem
// jelenti; a leképezés mindig a rendelkezésre álló hosszból számol.
export const PATCHER_BAR_VIDEO_DURATION_SEC = 10.03;

// A sávréteg célpozíciója (mp) a valós százalékból: lineáris
// leképezés a töltési szakaszra [HEAD, duration − FINALE].
// 100%-nál a záróeffekt kezdőpozícióját adja. A százalék sosem
// lép vissza, és a leképezés monoton, ezért a pozíció sem ugrik
// vissza.
export function patcherBarTimeForPercent(percent, durationSec) {
  const duration = Math.max(0, durationSec || 0);
  if (duration <= 0) return 0;
  const fillEnd = Math.max(0, duration - PATCHER_BAR_FINALE_SEC);
  const span = Math.max(0, fillEnd - PATCHER_BAR_HEAD_SEC);
  const p = Math.min(100, Math.max(0, percent || 0));
  return Math.min(fillEnd, PATCHER_BAR_HEAD_SEC + (p / 100) * span);
}

// Sebesség-vezérelt sávkövetés (2027-01-01 esti javítás, Ákos
// visszajelzése: „Nagyon akad a betöltő sáv"). A korábbi vezérlés
// szüneteltetett lejátszóval, tisztán seek-léptetéssel követte a
// valós %-ot — a keresések késése miatt a mozgás darabos volt.
// Most a lejátszó folyamatosan játszik, és a sebességét
// (playbackRate) ez a szabályozó igazítja a valós haladás és a
// klippozíció eltéréséhez (drift):
//   - a célsebesség a célpozíció simított haladási üteme
//     (előrecsatolás) plusz az eltérés arányos korrekciója;
//   - a sebesség maga is exponenciálisan simítva változik, ezért
//     a mozgás rángatás nélküli, változó tempójú töltésnél is;
//   - ha a klip lemarad, gyorsít (PATCHER_BAR_RATE_MAX-ig); ha
//     előreszalad, lassít — előbb nagyon lassú kúszásra, nagyobb
//     előnyben pedig megállva várja be a valós haladást;
//   - seek csak korrekció: nagy lemaradásnál (fázisugrás,
//     lejátszó-akadás) előre, illetve új futás indulásakor (a cél
//     messze a pozíció mögé ugrik) a célra — a követés közben a
//     pozíció sosem megy visszafelé;
//   - amíg nincs valós haladás (a cél a fej végén áll), a klip a
//     fej statikus szakaszán várakozik, nem szalad előre;
//   - a töltési szakasz végét (a záróeffekt kezdetét) a pozíció
//     100% előtt sosem lépi át: ott megállva várja a záróeffektet.
// A szabályozó tiszta függvény (állapot be, döntés ki), hogy a
// követés szimulált haladási görbékkel node-tesztben is
// ellenőrizhető legyen; a tényleges lejátszó-kezelés a
// komponensben él (components/PatcherBarVideo.tsx).
export const PATCHER_BAR_RATE_MIN = 0.1;
export const PATCHER_BAR_RATE_ULTRA_MIN = 0.02;
export const PATCHER_BAR_RATE_MAX = 2.5;
export const PATCHER_BAR_SEEK_AHEAD_SEC = 0.75;
export const PATCHER_BAR_SEEK_BACK_SEC = 1.5;
export const PATCHER_BAR_AHEAD_HOLD_SEC = 0.45;
export const PATCHER_BAR_CONVERGE_TAU_SEC = 0.8;
export const PATCHER_BAR_RATE_TAU_SEC = 0.18;

export function patcherBarFollowerInit() {
  return { rate: 0, targetVel: 0, lastTargetSec: null };
}

// Egy követési ütem. state: patcherBarFollowerInit() állapota;
// input: { positionSec, targetSec, fillEndSec, dtSec } — a klip
// tényleges pozíciója, a valós %-ból képezett célpozíció, a
// töltési szakasz vége és az előző ütem óta eltelt idő.
// Visszatérés: { rate, seekTo, hold, state } — seekTo csak
// korrekciónál nem null; hold esetén a lejátszó áll (rate 0).
export function patcherBarFollowerStep(state, input) {
  const positionSec = Math.max(0, (input && input.positionSec) || 0);
  const targetSec = Math.max(0, (input && input.targetSec) || 0);
  const fillEndSec = Math.max(0, (input && input.fillEndSec) || 0);
  const dt = Math.min(0.5, Math.max(0.001, (input && input.dtSec) || 0));
  let targetVel = state && typeof state.targetVel === 'number' ? state.targetVel : 0;
  const lastTargetSec = state ? state.lastTargetSec : null;
  const prevRate = state && typeof state.rate === 'number' ? state.rate : 0;

  // A cél haladási ütemének simított becslése (előrecsatolás):
  // a szabályozó így a töltés saját tempóját követi, nem csak
  // az eltérést korrigálja.
  if (typeof lastTargetSec === 'number') {
    const rawVel = Math.min(2, Math.max(0, (targetSec - lastTargetSec) / dt));
    targetVel += (rawVel - targetVel) * 0.35;
  }
  const drift = targetSec - positionSec;
  const nextState = (rate) => ({ rate, targetVel, lastTargetSec: targetSec });

  // Nagy lemaradás (fázisugrás, lejátszó-akadás): egyszeri
  // előresebesítő korrekciós seek a célra — visszafelé sosem.
  // Ha a cél még a fej vége, a seek csak pozicionál: utána a
  // klip a fejen várakozik.
  if (drift > PATCHER_BAR_SEEK_AHEAD_SEC) {
    if (targetSec <= PATCHER_BAR_HEAD_SEC + 1e-6) {
      return { rate: 0, seekTo: targetSec, hold: true, state: nextState(0) };
    }
    // A pozíció a seek után pontosan a célon áll; a sebesség
    // semleges 1,0-ról indul újra, a célsebesség-becslés pedig
    // nullázódik (fázisugrásnál a becslés kiugrana, és a klip
    // a seek után előreszaladna).
    return { rate: 1, seekTo: targetSec, hold: false, state: { rate: 1, targetVel: 0, lastTargetSec: targetSec } };
  }

  // Új futás (újrapróbálkozás): a cél messze a pozíció mögé
  // ugrott — ez az egyetlen visszafelé korrekció, fázisugrásként.
  if (drift < -PATCHER_BAR_SEEK_BACK_SEC) {
    return { rate: 1, seekTo: targetSec, hold: false, state: { rate: 1, targetVel: 0, lastTargetSec: targetSec } };
  }

  // A pozíció elérte a töltési szakasz végét: a záróeffekt
  // szakaszába a követő sosem fut bele — 100% előtt a záróeffekt
  // nem indulhat el korán, 100%-nál pedig a komponens kapuja
  // indítja pontosan a szakasz végétől.
  if (positionSec >= fillEndSec - 0.02 && targetSec <= fillEndSec) {
    return { rate: 0, seekTo: null, hold: true, state: nextState(0) };
  }

  // Fej-tartás: amíg nincs valós haladás, a klip a fej statikus
  // szakaszán várakozik, nem szalad előre.
  if (
    targetSec <= PATCHER_BAR_HEAD_SEC + 1e-6 &&
    Math.abs(drift) <= 0.05 &&
    targetVel <= 0.01
  ) {
    return { rate: 0, seekTo: null, hold: true, state: nextState(0) };
  }

  // Jelentős előny: megállva várja be a valós haladást, hogy az
  // égetett számláló ne szaladjon érezhetően a valóság elé.
  if (drift <= -PATCHER_BAR_AHEAD_HOLD_SEC) {
    return { rate: 0, seekTo: null, hold: true, state: nextState(0) };
  }

  // Normál követés: előrecsatolt célsebesség + arányos
  // korrekció, padlóval — mögötte a sebesség sosem esik a
  // kúszási minimum alá (enyhe előnyben még annál is lassabbra),
  // és exponenciálisan simítva változik.
  const floor = drift < -0.15 ? PATCHER_BAR_RATE_ULTRA_MIN : PATCHER_BAR_RATE_MIN;
  let desired = targetVel + drift / PATCHER_BAR_CONVERGE_TAU_SEC;
  desired = Math.min(PATCHER_BAR_RATE_MAX, Math.max(floor, desired));
  const alpha = 1 - Math.exp(-dt / PATCHER_BAR_RATE_TAU_SEC);
  const rate = Math.min(
    PATCHER_BAR_RATE_MAX,
    Math.max(floor, prevRate + (desired - prevRate) * alpha),
  );
  return { rate, seekTo: null, hold: false, state: nextState(rate) };
}

// Az aktuális lépés alatti részletező sor szövege (a terv szerinti
// felépítés: kész = zöld pipa, aktuális = magenta gyűrű + részletsor,
// következő = szürke kör). Csak az AKTÍV lépés kap részletsort, és
// csak valós adat szerepelhet benne: a letöltésnél a futtató által
// jelentett valós arány (ctx.downloadRatio, 0..1) százalékként;
// bájtszámot a folyamat sehol nem ismer, ezért MB-érték sosem
// kerül a sorba — ahol az arány sem ismert, a sor a lépés általános
// folyamatban-állapotát mutatja, szám nélkül.
export function patcherStepDetail(stepKey, status, ctx = {}) {
  if (status !== 'active') return null;
  switch (stepKey) {
    case 'connection':
      return 'Kapcsolódás a szerverhez...';
    case 'version':
      return 'Legújabb verzió keresése...';
    case 'download': {
      const ratio = ctx.downloadRatio;
      if (typeof ratio === 'number' && Number.isFinite(ratio)) {
        return `Letöltés folyamatban... ${Math.round(clamp01(ratio) * 100)}%`;
      }
      return 'Letöltés folyamatban...';
    }
    case 'launch':
      return 'Alkalmazás indítása...';
    default:
      return null;
  }
}

const defaultDelay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Időkorlátos ígéret: ha a művelet nem zárul időben, 'timeout'
// hibával bukik. A delay befecskendezhető (teszt).
export function patcherWithTimeout(promise, ms, delay = defaultDelay) {
  return Promise.race([
    Promise.resolve(promise),
    Promise.resolve(delay(ms)).then(() => {
      throw new Error('patcher-timeout');
    }),
  ]);
}

// A futtató magja. deps:
//   ping(): Promise<void>            — backend health, saját 3 mp időkorláttal
//   checkUpdate(): Promise<{isAvailable:boolean}>
//   downloadUpdate(onProgress): Promise<{isNew:boolean}>
//        onProgress(downloaded, total) — total<=0 ismeretlen méretet jelez
//   hasLocalSession(): Promise<boolean>
//   warmUp(): Promise<{hasSession:boolean}>  — launch lépés munkája
//   delay(ms), now()                 — befecskendezhető óra/ütemezés
// emit(state): minden állapotváltozásnál hívódik; a state.percent
// nyers float, monoton növő. A visszatérési érték az eredmény:
//   { outcome:'done', updateDownloaded, hasSession }
//   { outcome:'error', step, canEnterOffline }
export async function runPatcher(deps, emit) {
  const delay = deps.delay || defaultDelay;
  const now = deps.now || (() => Date.now());
  const startedAt = now();

  const statuses = PATCHER_STEPS.map(() => 'pending');
  let percent = 0;
  let stepIndex = 0;
  let phase = 'running';
  // A letöltés valós aránya (0..1), ahogy a downloadUpdate callback
  // jelenti; null, amíg/más lépésnél nincs értelmezhető arány. A
  // képernyő részletsora csak ebből dolgozik — bájtszámot a
  // folyamat nem ismer, ezért MB-érték sosem jelenik meg.
  let downloadRatio = null;

  const snapshot = (extra = {}) => ({
    percent,
    stepIndex,
    stepKey: PATCHER_STEPS[stepIndex].key,
    statuses: [...statuses],
    phase,
    downloadRatio,
    ...extra,
  });
  const push = (extra) => emit(snapshot(extra));
  const setPercent = (next, extra) => {
    percent = patcherMonotonic(percent, next);
    push(extra);
  };

  // Egy ígéret bevárása úgy, hogy közben a sáv a plafonig kúszik.
  async function awaitWithCreep(promise, cap) {
    let settled = false;
    let value;
    let error = null;
    Promise.resolve(promise).then(
      (v) => { settled = true; value = v; },
      (e) => { settled = true; error = e; },
    );
    let guard = 0;
    while (!settled && guard < 2000) {
      guard += 1;
      await delay(PATCHER_TICK_MS);
      if (settled) break;
      setPercent(patcherCreep(percent, cap));
    }
    if (error) throw error;
    return value;
  }

  // Várakozás kúszással (újrapróbálkozások közötti szünethez).
  async function creepWait(ms, cap) {
    let remaining = ms;
    while (remaining > 0) {
      const slice = Math.min(remaining, PATCHER_TICK_MS);
      await delay(slice);
      remaining -= slice;
      setPercent(patcherCreep(percent, cap));
    }
  }

  // Kapcsolódás / verzióellenőrzés: 2 automatikus újrapróbálkozás.
  async function runRetryableStep(stepKey, factory) {
    const range = patcherStepRange(stepKey);
    const cap = range.to - 2;
    let attempt = 0;
    for (;;) {
      try {
        return await awaitWithCreep(factory(), cap);
      } catch (e) {
        if (attempt >= PATCHER_RETRY_DELAYS_MS.length) throw e;
        await creepWait(PATCHER_RETRY_DELAYS_MS[attempt], cap);
        attempt += 1;
      }
    }
  }

  async function fail(stepKey) {
    phase = 'error';
    statuses[stepIndex] = 'error';
    // Offline belépés csak kapcsolódási/verzióhibánál és csak valós
    // helyi munkamenettel; félkész letöltésnél sosem ajánljuk fel.
    let canEnterOffline = false;
    if (stepKey === 'connection' || stepKey === 'version') {
      try { canEnterOffline = !!(await deps.hasLocalSession()); } catch { canEnterOffline = false; }
    }
    push({ errorStep: stepKey, canEnterOffline });
    return { outcome: 'error', step: stepKey, canEnterOffline };
  }

  push();

  // 1) connection 0–20%
  stepIndex = 0; statuses[0] = 'active'; push();
  try {
    await runRetryableStep('connection', () => deps.ping());
  } catch { return fail('connection'); }
  statuses[0] = 'done'; setPercent(patcherStepRange('connection').to);

  // 2) version 20–40%
  stepIndex = 1; statuses[1] = 'active'; push();
  let check;
  try {
    check = await runRetryableStep('version', () => deps.checkUpdate());
  } catch { return fail('version'); }
  statuses[1] = 'done'; setPercent(patcherStepRange('version').to);

  // 3) download 40–90%
  stepIndex = 2; statuses[2] = 'active'; push();
  let updateDownloaded = false;
  if (!check || !check.isAvailable) {
    // Nincs frissítés: a lépés kész, a sáv gyors, egyenletes
    // átmenettel fut végig a tartományon — nincs látható ugrás.
    statuses[2] = 'done';
    const from = percent;
    const to = patcherStepRange('download').to;
    const slices = 8;
    for (let i = 1; i <= slices; i += 1) {
      await delay(PATCHER_NO_UPDATE_GLIDE_MS / slices);
      setPercent(from + (to - from) * (i / slices));
    }
  } else {
    try {
      const fetched = await deps.downloadUpdate((downloaded, total) => {
        downloadRatio = total && total > 0 ? clamp01(downloaded / total) : null;
        setPercent(patcherDownloadPercent(downloaded, total));
      });
      updateDownloaded = !!(fetched && fetched.isNew);
    } catch { return fail('download'); }
    statuses[2] = 'done'; setPercent(patcherStepRange('download').to);
  }

  // 4) launch 90–100%: session/cache előkészítés + az intró
  // minimális idejének kivárása, kúszással 99%-ig.
  stepIndex = 3; statuses[3] = 'active'; push();
  let warm = { hasSession: false };
  try {
    warm = (await awaitWithCreep(deps.warmUp(), 98)) || warm;
  } catch { return fail('launch'); }
  let remaining = PATCHER_MIN_DURATION_MS - (now() - startedAt);
  while (remaining > 0) {
    const slice = Math.min(remaining, 200);
    await delay(slice);
    remaining -= slice;
    setPercent(patcherCreep(percent, 99));
  }
  statuses[3] = 'done';
  phase = 'done';
  setPercent(100);
  return { outcome: 'done', updateDownloaded, hasSession: !!warm.hasSession };
}
