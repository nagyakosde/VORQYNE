import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  PATCHER_STEPS,
  PATCHER_CONNECTION_TIMEOUT_MS,
  PATCHER_RETRY_DELAYS_MS,
  PATCHER_UNKNOWN_DOWNLOAD_CAP,
  PATCHER_NO_UPDATE_GLIDE_MS,
  PATCHER_COMPLETE_FADE_MS,
  PATCHER_MIN_DURATION_MS,
  PATCHER_INTRO_BASE_VOLUME,
  PATCHER_BAR_HEAD_SEC,
  PATCHER_BAR_FINALE_SEC,
  PATCHER_BAR_VIDEO_DURATION_SEC,
  patcherBarTimeForPercent,
  patcherStepDetail,
  patcherStepRange,
  patcherKnownDownloadPercent,
  patcherUnknownDownloadPercent,
  patcherDownloadPercent,
  patcherMonotonic,
  patcherCreep,
  patcherFadeVolume,
  patcherWithTimeout,
  runPatcher,
} from './lib/patcher.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// VORQYNE PATCHER ELŐKÉSZÍTÉS (Ákos kérése + Gemini-terv, 2027-01-01;
// feature/native-share ág): az induláskor a VORQI-intróvideó fut
// HANGGAL, alatta a sáv a valós frissítési folyamatot követi
// 0→100%-ig. Ezek a tesztek a tiszta logikát (lib/patcher.js) és a
// bekötés szerkezetét rögzítik.


// Léptető óra: az első hívás (a futás indulása) 0, utána már
// „eltelt" az idő — így a minimum-idő kivárása nem ad hozzá.
const pastClock = () => {
  let first = true;
  return () => {
    if (first) { first = false; return 0; }
    return 999999;
  };
};

const instantDeps = (overrides = {}) => {
  const delays = [];
  const deps = {
    ping: async () => {},
    checkUpdate: async () => ({ isAvailable: false }),
    downloadUpdate: async () => ({ isNew: false }),
    hasLocalSession: async () => false,
    warmUp: async () => ({ hasSession: false }),
    delay: async (ms) => { delays.push(ms); },
    now: () => 0,
    ...overrides,
  };
  return { deps, delays };
};

test('patcher: a 4 lépés tartománya folytonos 0-tól 100-ig', () => {
  assert.deepEqual(PATCHER_STEPS.map((s) => s.key), ['connection', 'version', 'download', 'launch']);
  assert.equal(PATCHER_STEPS[0].from, 0);
  for (let i = 1; i < PATCHER_STEPS.length; i += 1) {
    assert.equal(PATCHER_STEPS[i].from, PATCHER_STEPS[i - 1].to);
  }
  assert.equal(PATCHER_STEPS[PATCHER_STEPS.length - 1].to, 100);
  assert.equal(patcherStepRange('download').from, 40);
  assert.equal(patcherStepRange('download').to, 90);
  assert.equal(patcherStepRange('nincs-ilyen'), null);
});

test('patcher: a rögzített terv állandói', () => {
  assert.equal(PATCHER_CONNECTION_TIMEOUT_MS, 3000);
  assert.deepEqual(PATCHER_RETRY_DELAYS_MS, [800, 1600]);
  assert.equal(PATCHER_UNKNOWN_DOWNLOAD_CAP, 85);
  assert.ok(PATCHER_NO_UPDATE_GLIDE_MS >= 250 && PATCHER_NO_UPDATE_GLIDE_MS <= 400);
  assert.equal(PATCHER_COMPLETE_FADE_MS, 320);
  // Az intró egy teljes lejátszása a minimum futásidő.
  assert.equal(PATCHER_MIN_DURATION_MS, 10000);
  // Gemini hang-sáv: az alaphangerő 0,7–0,85 között.
  assert.ok(PATCHER_INTRO_BASE_VOLUME >= 0.7 && PATCHER_INTRO_BASE_VOLUME <= 0.85);
});

test('patcher: ismert méretnél a letöltési arány lineárisan képeződik 40–90%-ra', () => {
  assert.equal(patcherKnownDownloadPercent(0), 40);
  assert.equal(patcherKnownDownloadPercent(0.5), 65);
  assert.equal(patcherKnownDownloadPercent(1), 90);
  assert.equal(patcherKnownDownloadPercent(1.4), 90); // túllövés vágva
  assert.equal(patcherKnownDownloadPercent(-0.2), 40);
  assert.equal(patcherDownloadPercent(5, 10), 65);
  assert.equal(patcherDownloadPercent(10, 10), 90);
});

test('patcher: ismeretlen méretnél exponenciális közelítés, letöltés közben max 85%', () => {
  assert.equal(patcherUnknownDownloadPercent(0), 40);
  const at16 = patcherUnknownDownloadPercent(16);
  assert.ok(Math.abs(at16 - (40 + (1 - Math.exp(-1)) * 45)) < 1e-9);
  assert.ok(patcherUnknownDownloadPercent(4) < at16);
  assert.ok(at16 < patcherUnknownDownloadPercent(64));
  // Sosem éri el a 90%-ot lezárás előtt, bármennyi adat jött is.
  assert.equal(patcherUnknownDownloadPercent(100000), PATCHER_UNKNOWN_DOWNLOAD_CAP);
  assert.equal(patcherDownloadPercent(16, 0), at16);
  assert.equal(patcherDownloadPercent(16, null), at16);
});

test('patcher: a százalék sosem lép vissza', () => {
  assert.equal(patcherMonotonic(42, 38), 42);
  assert.equal(patcherMonotonic(42, 55), 55);
  assert.equal(patcherMonotonic(0, 0), 0);
});

test('patcher: a kúszás a plafon felé tart, de el nem éri', () => {
  let v = 20;
  for (let i = 0; i < 200; i += 1) v = patcherCreep(v, 38);
  assert.ok(v > 37 && v < 38);
  assert.equal(patcherCreep(38, 38), 38);
  assert.equal(patcherCreep(50, 38), 50); // plafon felett nem nyúl hozzá
});

test('patcher: a kilépő fade a hangerőt az alapról 0-ra viszi', () => {
  assert.equal(patcherFadeVolume(0.8, 0), 0.8);
  assert.equal(patcherFadeVolume(0.8, 0.5), 0.4);
  assert.equal(patcherFadeVolume(0.8, 1), 0);
  assert.equal(patcherFadeVolume(0.8, 2), 0);
});

test('patcher: az időkorlát időben jövő eredményt átenged, későt eldob', async () => {
  const fast = await patcherWithTimeout(Promise.resolve('ok'), 3000, async () => new Promise(() => {}));
  assert.equal(fast, 'ok');
  await assert.rejects(
    patcherWithTimeout(new Promise(() => {}), 3000, async () => {}),
    /patcher-timeout/,
  );
});

test('patcher runner: nincs frissítés — végigfut, a 40→90 sáv egyenletes átmenettel telik', async () => {
  const states = [];
  const { deps } = instantDeps();
  const result = await runPatcher(deps, (s) => states.push(s));
  assert.equal(result.outcome, 'done');
  assert.equal(result.updateDownloaded, false);
  const percents = states.map((s) => s.percent);
  // Monoton: sehol nem lép vissza.
  for (let i = 1; i < percents.length; i += 1) assert.ok(percents[i] >= percents[i - 1]);
  assert.equal(percents[percents.length - 1], 100);
  // A glide köztes értékeket ad 40 és 90 között (nem egyetlen ugrás).
  const glide = percents.filter((p) => p > 40 && p < 90);
  assert.ok(glide.length >= 4, `várt köztes glide-értékek, kaptam: ${glide.join(',')}`);
  const last = states[states.length - 1];
  assert.deepEqual(last.statuses, ['done', 'done', 'done', 'done']);
  assert.equal(last.phase, 'done');
});

test('patcher runner: elérhető frissítés — a valós letöltési arány viszi a sávot', async () => {
  const states = [];
  const { deps } = instantDeps({
    checkUpdate: async () => ({ isAvailable: true }),
    downloadUpdate: async (onProgress) => {
      onProgress(0.25, 1);
      onProgress(0.5, 1);
      onProgress(1, 1);
      return { isNew: true };
    },
  });
  const result = await runPatcher(deps, (s) => states.push(s));
  assert.equal(result.outcome, 'done');
  assert.equal(result.updateDownloaded, true);
  const percents = states.map((s) => s.percent);
  assert.ok(percents.includes(52.5)); // 40 + 0,25×50
  assert.ok(percents.includes(65)); // 40 + 0,5×50
  for (let i = 1; i < percents.length; i += 1) assert.ok(percents[i] >= percents[i - 1]);
});

test('patcher runner: kapcsolódási hiba kétszer újrapróbál, a késleltetés 0,8 majd 1,6 mp', async () => {
  let pingCalls = 0;
  const holder = instantDeps({
    ping: async () => {
      pingCalls += 1;
      // Feljegyezzük, mennyi késleltetés telt el az egyes hívásokig.
      holder.pingAtDelaySums.push(holder.delays.reduce((a, b) => a + b, 0));
      if (pingCalls < 3) throw new Error('network down');
    },
    now: pastClock(), // a minimum-idő ne adjon hozzá késleltetést
  });
  holder.pingAtDelaySums = [];
  const result = await runPatcher(holder.deps, () => {});
  assert.equal(result.outcome, 'done');
  assert.equal(pingCalls, 3);
  // A hívások közti szünet: egy kúszási ütem (TICK) + maga az
  // újrapróbálkozási késleltetés — sorrendben 0,8 mp, majd 1,6 mp.
  const [at1, at2, at3] = holder.pingAtDelaySums;
  assert.equal(at2 - at1 - 90, PATCHER_RETRY_DELAYS_MS[0]);
  assert.equal(at3 - at2 - 90, PATCHER_RETRY_DELAYS_MS[1]);
});

test('patcher runner: tartós kapcsolódási hiba — hibakártya, offline belépés csak sessionnel', async () => {
  const failing = { ping: async () => { throw new Error('offline'); }, now: pastClock() };
  const withSession = await runPatcher(
    instantDeps({ ...failing, hasLocalSession: async () => true }).deps,
    () => {},
  );
  assert.equal(withSession.outcome, 'error');
  assert.equal(withSession.step, 'connection');
  assert.equal(withSession.canEnterOffline, true);

  const noSession = await runPatcher(instantDeps({ ...failing }).deps, () => {});
  assert.equal(noSession.outcome, 'error');
  assert.equal(noSession.canEnterOffline, false);
});

test('patcher runner: félbeszakadt letöltésnél nincs offline belépés, még sessionnel sem', async () => {
  const { deps } = instantDeps({
    checkUpdate: async () => ({ isAvailable: true }),
    downloadUpdate: async () => { throw new Error('download aborted'); },
    hasLocalSession: async () => true,
    now: pastClock(),
  });
  const states = [];
  const result = await runPatcher(deps, (s) => states.push(s));
  assert.equal(result.outcome, 'error');
  assert.equal(result.step, 'download');
  assert.equal(result.canEnterOffline, false);
  assert.equal(states[states.length - 1].statuses[2], 'error');
});

test('patcher runner: a launch kivárja a 10 mp-es minimumot, gyors hálónál is', async () => {
  const { deps, delays } = instantDeps(); // now() végig 0 → semmi nem telt el
  const result = await runPatcher(deps, () => {});
  assert.equal(result.outcome, 'done');
  const totalDelay = delays.reduce((a, b) => a + b, 0);
  assert.ok(totalDelay >= PATCHER_MIN_DURATION_MS, `összes késleltetés: ${totalDelay}`);
});

test('patcher runner: ha a folyamat már túlhaladt a minimumon, a launch nem ad hozzá időt', async () => {
  const { deps, delays } = instantDeps({ now: pastClock() });
  const result = await runPatcher(deps, () => {});
  assert.equal(result.outcome, 'done');
  const totalDelay = delays.reduce((a, b) => a + b, 0);
  assert.ok(totalDelay < PATCHER_MIN_DURATION_MS, `összes késleltetés: ${totalDelay}`);
});

test('patcher sávréteg: a valós % a klip töltési szakaszára képeződik, a számláló a valóságot követi', () => {
  // A mellékelt asset Ákos vágása: 10,03 mp; a számláló ~1 mp-ig
  // 0%-on áll (fej), a 100%-ot ~8,9 mp-nél éri el, az utolsó
  // ~1,1 mp a záróeffekt (képkockánként kimérve).
  const D = PATCHER_BAR_VIDEO_DURATION_SEC;
  assert.equal(D, 10.03);
  assert.equal(PATCHER_BAR_HEAD_SEC, 1.0);
  assert.equal(PATCHER_BAR_FINALE_SEC, 1.1);
  // 0% → a fej vége: a számláló itt indul, és 0%-ot mutat.
  assert.equal(patcherBarTimeForPercent(0, D), PATCHER_BAR_HEAD_SEC);
  // 50% → a töltési szakasz fele (a klip égetett számlálója itt ~52%).
  assert.equal(
    patcherBarTimeForPercent(50, D),
    PATCHER_BAR_HEAD_SEC + (D - PATCHER_BAR_FINALE_SEC - PATCHER_BAR_HEAD_SEC) / 2,
  );
  // 100% → a záróeffekt kezdete, nem a fájl vége.
  assert.equal(patcherBarTimeForPercent(100, D), D - PATCHER_BAR_FINALE_SEC);
  // Vágás kívülről jövő értékekre.
  assert.equal(patcherBarTimeForPercent(140, D), D - PATCHER_BAR_FINALE_SEC);
  assert.equal(patcherBarTimeForPercent(-5, D), PATCHER_BAR_HEAD_SEC);
  assert.equal(patcherBarTimeForPercent(50, 0), 0);
  // Monoton: növekvő %-hoz sosem csökkenő pozíció tartozik.
  let prev = -1;
  for (let p = 0; p <= 100; p += 2.5) {
    const t = patcherBarTimeForPercent(p, D);
    assert.ok(t >= prev, `pozíció visszaugrott ${p}%-nál`);
    prev = t;
  }
  // Ismeretlen/rövidebb hossz esetén is a záróeffekt-szakasz marad le.
  assert.equal(patcherBarTimeForPercent(100, 5), 5 - PATCHER_BAR_FINALE_SEC);
});

test('patcher sávréteg bekötés: Gemini-animáció a sáv, nincs külön %-kijelzés, a réteg néma', () => {
  assert.ok(existsSync(new URL('./assets/intro/vorqyne-patcher-bar.mp4', import.meta.url)));
  const screen = read('./components/VorqynePatcherScreen.tsx');
  assert.match(screen, /PatcherBarVideo/);
  // A régi kód-rajzolt sáv és a duplikált nagy %-kijelzés megszűnt:
  // a % csak a videóba égetett számlálóban, a sáv rekeszében látszik.
  assert.doesNotMatch(screen, /displayPercent/);
  assert.doesNotMatch(screen, /shimmerAnim/);
  assert.doesNotMatch(screen, /barAnim/);
  const bar = read('./components/PatcherBarVideo.tsx');
  assert.match(bar, /vorqyne-patcher-bar\.mp4/);
  assert.match(bar, /instance\.muted = true/); // a réteg néma, az intró hangja az egyetlen forrás
  assert.match(bar, /instance\.loop = false/); // nem szabadon futó lejátszás
  assert.match(bar, /patcherBarTimeForPercent/); // a pozíciót a valós % vezérli
  assert.match(bar, /currentTime/); // keresés a célpozícióra
  assert.match(bar, /playToEnd/); // a záróeffekt lejátszása a belépés kapuja
});

test('patcher panel: az alsó szakasz a terv szerinti keretezett panel, háttérlemez nélkül, keskeny biztonsági élhalványítással', () => {
  // A korábbi csillagos háttérlemez megszűnt: a sáv a keretezett
  // panel belső eleme, nem lebegő blokk egy hátteren.
  assert.equal(existsSync(new URL('./components/PatcherBackdropArtwork.ts', import.meta.url)), false);
  const screen = read('./components/VorqynePatcherScreen.tsx');
  assert.doesNotMatch(screen, /PatcherBackdropArtwork/);
  assert.doesNotMatch(screen, /patcherBackdropArtwork/);
  // A panel és a terv rögzített szövegei:
  assert.match(screen, /PatcherPanel/);
  assert.match(screen, /BETÖLTÉS & FRISSÍTÉS/);
  assert.match(screen, /Alkalmazás ellenőrzése és fájlok letöltése\.\.\./);
  assert.match(screen, /Kérjük, várj\.\.\. Frissítések letöltése és ellenőrzése\.\.\./);
  assert.match(screen, /CREATE · CONNECT · INSPIRE/);
  // A lépések a terv állapotaival: kész = zöld pipa, aktuális =
  // magenta gyűrű + részletsor, következő = szürke kör.
  assert.match(screen, /#2FD574/);
  assert.match(screen, /#F044C8/);
  assert.match(screen, /#66738C/);
  assert.match(screen, /patcherStepDetail/);
  // A panelkeret SVG, lecsapott sarkokkal és színátmenetes vonallal.
  const panel = read('./components/PatcherPanel.tsx');
  assert.match(panel, /react-native-svg/);
  assert.match(panel, /patcherPanelStroke/);
  assert.match(panel, /rgba\(10,14,34,0\.88\)/);
  // A sávvideó assetje gépi precíziós vágással pontosan a sáv
  // keretére vágott (1128×222), körülötte nincs klip-háttérsáv.
  // Biztonsági élhalványítás: keskeny, a panel kitöltésének
  // tónusával egyező átmenet a négy élen, csak a hajszálnyi
  // peremre — a keret végig élesen látszik.
  const bar = read('./components/PatcherBarVideo.tsx');
  assert.match(bar, /PATCHER_BAR_ASPECT = 1128 \/ 222/);
  assert.match(bar, /LinearGradient/);
  assert.match(bar, /PATCHER_BAR_EDGE_FADE_VERTICAL = '6%'/);
  assert.match(bar, /PATCHER_BAR_EDGE_FADE_HORIZONTAL = '1.2%'/);
  assert.match(bar, /rgba\(10,14,34,0\.88\)/);
});

test('patcher lépésfeliratok: a terv szövegei, a fázistartományok változatlanok', () => {
  assert.deepEqual(PATCHER_STEPS.map((s) => s.label), [
    'Kapcsolat ellenőrzése',
    'Legújabb verzió keresése',
    'Frissítés letöltése (ha szükséges)',
    'Alkalmazás indítása',
  ]);
});

test('patcher részletsor: csak aktív lépéshez, csak valós adattal, kitalált szám nélkül', () => {
  // Nem aktív lépés sosem kap részletsort.
  assert.equal(patcherStepDetail('download', 'done', { downloadRatio: 0.5 }), null);
  assert.equal(patcherStepDetail('download', 'pending', { downloadRatio: 0.5 }), null);
  assert.equal(patcherStepDetail('connection', 'done', {}), null);
  // Általános folyamatban-szövegek, szám nélkül:
  assert.equal(patcherStepDetail('connection', 'active', {}), 'Kapcsolódás a szerverhez...');
  assert.equal(patcherStepDetail('version', 'active', {}), 'Legújabb verzió keresése...');
  assert.equal(patcherStepDetail('launch', 'active', {}), 'Alkalmazás indítása...');
  assert.equal(patcherStepDetail('download', 'active', {}), 'Letöltés folyamatban...');
  assert.equal(patcherStepDetail('download', 'active', { downloadRatio: null }), 'Letöltés folyamatban...');
  // Valós aránnyal a letöltés sora a valós százalékot mutatja —
  // MB-érték sosem, mert bájtszámot a folyamat nem ismer.
  assert.equal(patcherStepDetail('download', 'active', { downloadRatio: 0.56 }), 'Letöltés folyamatban... 56%');
  assert.equal(patcherStepDetail('download', 'active', { downloadRatio: 1 }), 'Letöltés folyamatban... 100%');
  assert.doesNotMatch(patcherStepDetail('download', 'active', { downloadRatio: 0.56 }), /MB/);
});

test('patcher futtató: a letöltési arány valós callback-értékként jut el az állapotba', async () => {
  const states = [];
  const { deps } = instantDeps({
    checkUpdate: async () => ({ isAvailable: true }),
    downloadUpdate: async (onProgress) => {
      onProgress(0.25, 1);
      onProgress(0.75, 1);
      return { isNew: true };
    },
    now: pastClock(),
  });
  await runPatcher(deps, (s) => states.push(s));
  const ratios = states.map((s) => s.downloadRatio).filter((r) => typeof r === 'number');
  // Az első jelentett arány a callback első értéke, a 0.75 is
  // megjelenik, és sosem szerepel más, kitalált érték.
  assert.equal(ratios[0], 0.25);
  assert.ok(ratios.includes(0.75));
  assert.ok(ratios.every((r) => r === 0.25 || r === 0.75));
});

test('patcher bekötés: az intró asset megvan, a képernyő hanggal és duckOthers fókusszal játszik', () => {
  assert.ok(existsSync(new URL('./assets/intro/vorqi-patcher-intro.mp4', import.meta.url)));
  const screen = read('./components/VorqynePatcherScreen.tsx');
  assert.match(screen, /vorqi-patcher-intro\.mp4/);
  assert.match(screen, /instance\.muted = false/); // Ákos javítása: NEM néma
  assert.match(screen, /instance\.loop = true/);
  assert.match(screen, /audioMixingMode = 'duckOthers'/);
  assert.match(screen, /PATCHER_INTRO_BASE_VOLUME/);
  assert.match(screen, /useSafeAreaInsets/);
  assert.match(screen, /patcherFadeVolume/);
  const startup = read('./StartupScreen.tsx');
  assert.match(startup, /VorqynePatcherScreen/);
  const hook = read('./components/useRealPatcherRunner.ts');
  assert.match(hook, /checkForUpdateAsync/);
  assert.match(hook, /fetchUpdateAsync/);
  assert.match(hook, /downloadProgress/);
});
