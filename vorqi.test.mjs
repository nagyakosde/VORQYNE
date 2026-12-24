import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const lib = read('./lib/vorqi.ts');
const screen = read('./vorqi.tsx');
const floating = read('./components/VorqiFloatingIcon.tsx');
const avatar = read('./components/VorqiAvatar.tsx');
const explore = read('./explore.tsx');
const engine = read('./modules/vorqi/android/src/main/java/com/vorqyne/vorqi/VorqiEngine.kt');
const llm = read('./modules/vorqi/android/src/main/java/com/vorqyne/vorqi/LlmChat.kt');
const downloader = read('./modules/vorqi/android/src/main/java/com/vorqyne/vorqi/ModelDownloader.kt');
const moduleGradle = read('./modules/vorqi/android/build.gradle');
const proguard = read('./modules/vorqi/android/proguard-rules.pro');
const largeHeapPlugin = read('./plugins/withVorqiLargeHeap.js');
const appJson = read('./app.json');

test('natív szerződés: modul, esemény és minden függvény a wrapperben van', () => {
  assert.match(lib, /requireNativeModule\('Vorqi'\)/);
  assert.match(lib, /addListener\('onVorqiEvent'/);
  for (const fn of [
    'getState', 'initialize', 'downloadModel', 'sendMessage', 'selectOption',
    'confirmDeleteConversation', 'newChat', 'openConversation', 'deleteConversation',
    'deleteAllChats', 'deleteMemories', 'setLanguage', 'setWikipedia',
    'startDictation', 'startLive', 'stopVoice', 'liveAction', 'setInputActive',
  ]) {
    assert.match(lib, new RegExp(`${fn}:`), fn);
    assert.match(lib, new RegExp(`m\\.${fn}\\(`), fn);
  }
  assert.match(lib, /isVorqiAvailable/);
  assert.match(lib, /catch \{/); // régi build: elegáns visszaesés
});

test('Snapshot mezők és állapotértékek a szerződés szerint', () => {
  for (const field of [
    'modelState', 'backend', 'generating', 'status', 'language', 'wikipediaEnabled',
    'avatarState', 'voiceMode', 'voicePhase', 'voiceTranscript', 'downloadPercent',
    'downloadedMb', 'modelSizeMb', 'metered', 'partialDownloadMb', 'messages',
    'options', 'optionsPrompt', 'conversations', 'greeting', 'ui', 'languages',
    'starterChips', 'confirmDelete',
  ]) {
    assert.match(lib, new RegExp(`${field}[?:]`), field);
  }
  for (const state of ['no_model', 'downloading', 'loading', 'ready', 'error']) {
    assert.match(lib, new RegExp(`'${state}'`), state);
  }
  for (const state of ['idle', 'listening', 'typing', 'speaking', 'done']) {
    assert.match(lib, new RegExp(`'${state}'`), state);
  }
});

test('beállítás-kulcsok és esemény a koordinátor bekötéséhez', () => {
  assert.match(lib, /VORQI_ENABLED_KEY = '@vorqyne\/vorqi-enabled'/);
  assert.match(lib, /VORQI_FLOATING_KEY = '@vorqyne\/vorqi-floating-icon'/);
  assert.match(lib, /VORQI_POSITION_KEY = '@vorqyne\/vorqi-icon-position'/);
  assert.match(lib, /VORQI_HINT_SEEN_KEY = '@vorqyne\/vorqi-hint-seen'/);
  assert.match(lib, /loadVorqiSettings/);
  assert.match(lib, /saveVorqiSetting/);
  assert.match(lib, /DeviceEventEmitter\.emit\(VORQI_SETTINGS_EVENT/);
  assert.match(lib, /'vorqi-settings-changed'/);
  // alapból mindkettő bekapcsolva: csak a kifejezett 'false' kapcsol ki
  assert.match(lib, /!== 'false'/);
});

test('avatar képelemként, natív nézet nincs az indulási útban', () => {
  // 0.4.0: natív nézet mountolása natív összeomlást okozott S23-on
  assert.doesNotMatch(avatar, /requireNativeViewManager/);
  assert.match(avatar, /vorqiAvatarArtwork/);
  assert.match(avatar, /<Image/);
  assert.doesNotMatch(avatar, /BrandMark/);
});

test('Felfedezés VORQI banner keret nélkül, AI jelvénnyel és avatarral', () => {
  const banner = explore.slice(explore.indexOf('{vorqiEnabled && ('), explore.indexOf('{query.trim()'));
  assert.match(banner, />AI</);
  assert.match(banner, /VORQI AI segéd/);
  assert.match(banner, /Beszélgetés indítása/);
  assert.match(banner, /VorqiAvatarView/);
  assert.doesNotMatch(banner, /borderWidth|borderColor/);
});

test('lebegő ikon: clamp védi a felső sávot, alsó navigációt és jobb műveletsort', () => {
  assert.match(floating, /export function clampVorqiPosition/);
  assert.match(floating, /export function snapVorqiPosition/);
  assert.match(floating, /TOP_PROTECTED = 104/);
  assert.match(floating, /BOTTOM_PROTECTED = 116/);
  assert.match(floating, /RIGHT_RAIL = 80/);
  // billentyűzet fölé emelkedik
  assert.match(floating, /keyboardHeight \+ 16/);
  assert.match(floating, /useKeyboardHeight\(\)/);
  // szélhez simulás a képernyő közepe alapján
  assert.match(floating, /screen\.width \/ 2/);
});

test('lebegő ikon: húzás, pozíciómentés, X csak munkamenetre, hint egyszer', () => {
  assert.match(floating, /PanResponder\.create/);
  assert.match(floating, /AsyncStorage\.setItem\(VORQI_POSITION_KEY/);
  assert.match(floating, /dismissedForSession/);
  assert.match(floating, /Koppints, vagy húzz arrébb/);
  assert.match(floating, /VORQI_HINT_SEEN_KEY/);
  assert.match(floating, /router\.push\('\/vorqi'/);
  assert.match(floating, /DeviceEventEmitter\.addListener\(VORQI_SETTINGS_EVENT/);
});

test('lebegő ikon: csak bejelentkezve, rejtve VORQI/login/register/LIVE képernyőn', () => {
  assert.match(floating, /supabase\.auth\.getSession/);
  assert.match(floating, /onAuthStateChange/);
  assert.match(floating, /pathname === '\/vorqi'/);
  assert.match(floating, /pathname === '\/login'/);
  assert.match(floating, /pathname === '\/register'/);
  assert.match(floating, /includes\('live'\)/);
  assert.match(floating, /!settings\.enabled \|\| !settings\.floating/);
});

test('VORQI képernyő: billentyűzet feletti bevitel, vissza gomb, panelek, élő mód', () => {
  assert.match(screen, /KeyboardSafeView/);
  assert.match(screen, /useKeyboardHeight\(\)/);
  assert.match(screen, /BackHandler\.addEventListener\('hardwareBackPress'/);
  assert.match(screen, /PermissionsAndroid\.PERMISSIONS\.RECORD_AUDIO/);
  assert.match(screen, /confirmDeleteConversation/);
  assert.match(screen, /voiceMode === 'live'/);
  assert.match(screen, /starterChips/);
  assert.match(screen, /selectOption/);
  // generálás alatt a bevitel letiltva
  assert.match(screen, /editable=\{!generating\}/);
  // app/vorqi.tsx csak re-export
  assert.equal(read('./app/vorqi.tsx').trim(), "export { default } from '../vorqi';");
});

test('natív nézet hibája nem omlasztja az appot (hibahatár)', () => {
  assert.match(avatar, /VorqiErrorBoundary/);
  assert.match(avatar, /getDerivedStateFromError/);
  assert.match(floating, /VorqiErrorBoundary fallback=\{null\}/);
});

test('modellbetöltés: összeomlás-jelző, nincs automatikus újrapróbálás', () => {
  assert.match(engine, /KEY_MODEL_LOAD_IN_PROGRESS/);
  assert.match(engine, /loadCrashedPreviously/);
  assert.match(engine, /putBoolean\(KEY_MODEL_LOAD_IN_PROGRESS, true\)\.commit\(\)/);
  assert.match(engine, /clearLoadInProgressMarker/);
  // hibás GPU motor bezárása és cache filesDir-ben, nem rendszer-cache-ben
  assert.match(llm, /engine = newEngine\n\s+newEngine\.initialize\(\)/);
  assert.match(llm, /File\(context\.filesDir, "vorqi-cache"\)/);
  assert.doesNotMatch(llm, /context\.cacheDir/);
});

test('alsó sáv és lebegő ikon a Samsung gombsor felett (safe-area)', () => {
  assert.match(screen, /useSafeAreaInsets/);
  assert.match(screen, /Math\.max\(14, insets\.bottom \+ 10\)/);
  assert.match(floating, /useSafeAreaInsets/);
  assert.match(floating, /BOTTOM_PROTECTED \+ bottomInset/);
});

test('R8 keep: LiteRT-LM és VORQI osztályok eredeti néven maradnak', () => {
  // A litertlm AAR nem hoz consumer szabályokat; obfuszkálva a natív
  // kód név szerinti osztálykeresése (LiteRtLmJniException) összeomlást
  // okoz betöltési hibánál, CPU tartalék helyett.
  assert.match(moduleGradle, /consumerProguardFiles 'proguard-rules\.pro'/);
  assert.match(proguard, /-keep class com\.google\.ai\.edge\.litertlm\.\*\* \{ \*; \}/);
  assert.match(proguard, /-keep class com\.vorqyne\.vorqi\.\*\* \{ \*; \}/);
});

test('modell integritás: betöltés előtt méret és SHA-256 ellenőrzés', () => {
  assert.match(downloader, /fun verifyIntegrity\(\)/);
  assert.match(downloader, /sha256\(modelFile\)\.equals\(expectedSha256/);
  assert.match(engine, /downloader\.verifyIntegrity\(\)/);
  assert.match(engine, /downloader\.deleteModel\(\)/);
  assert.match(engine, /A letöltött modell sérült volt/);
});

test('largeHeap: modellbetöltés memóriája a nagy app mellett is elég', () => {
  assert.match(largeHeapPlugin, /android:largeHeap/);
  assert.match(appJson, /\.\/plugins\/withVorqiLargeHeap/);
});

test('VORQI helyi válaszok: köszönés és szleng visszakérdezés nélkül', async () => {
  const source = read('./lib/vorqiAnswers.ts')
    .replace(/: string\[\]/g, '')
    .replace(/: string \| null/g, '')
    .replace(/: (string|number|boolean)/g, '');
  const { vorqiLocalAnswer } = await import(
    `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
  );
  for (const greeting of ['Mizu?', 'mizujs', 'Szia', 'helló', 'jó reggelt', 'Hogy vagy?']) {
    const answer = vorqiLocalAnswer(greeting);
    assert.ok(answer, greeting);
    assert.doesNotMatch(answer, /pontosíts|melyikre gondoltál/i, greeting);
  }
  assert.match(vorqiLocalAnswer('Mizu?'), /Szia/);
  // ismert kérdés: ellenőrzött, tömör magyar válasz
  assert.match(vorqiLocalAnswer('Hogy tudok publikálni?'), /\+ gombbal tudsz feltölteni/);
  assert.match(vorqiLocalAnswer('hogy tudok publikalni'), /\+ gombbal/);
  assert.match(vorqiLocalAnswer('Mennyibe kerül a NEXUS ajándék?'), /NEXUS 9000 COIN/);
  assert.match(vorqiLocalAnswer('Hogyan rendelhetek a webshopból?'), /éles rendelés és fizetés még nem érhető el/);
  assert.match(vorqiLocalAnswer('Hogy működik a GEMSTORM?'), /fix 10 VORQYNE COIN/);
  assert.match(vorqiLocalAnswer('hány nyelven beszélsz?'), /32 európai nyelven/);
  assert.match(vorqiLocalAnswer('unatkozom'), /beszélgessünk/);
  // ismeretlen kérdés a modellhez megy, nem helyi sablonválasz
  assert.equal(vorqiLocalAnswer('Ki volt Petőfi Sándor?'), null);
  assert.equal(vorqiLocalAnswer('asdf qwer'), null);
  // bekötés a képernyőbe, csak magyar nyelven
  assert.match(screen, /vorqiLocalAnswer\(value\)/);
  assert.match(screen, /language\.startsWith\('hu'\)/);
});

test('VORQI hang egyedileg beállítható: nem, magasság, sebesség, minta', () => {
  const engine = read('./modules/vorqi/android/src/main/java/com/vorqyne/vorqi/VorqiEngine.kt');
  const moduleKt = read('./modules/vorqi/android/src/main/java/com/vorqyne/vorqi/VorqiModule.kt');
  const bridge = read('./lib/vorqi.ts');
  // natív mentés és alkalmazás felolvasáskor
  assert.match(engine, /fun setVoiceSettings/);
  assert.match(engine, /putString\("voice_gender"/);
  assert.match(engine, /putFloat\("voice_pitch"/);
  assert.match(engine, /putFloat\("voice_rate"/);
  assert.match(engine, /tts\.setPitch/);
  assert.match(engine, /tts\.setSpeechRate/);
  assert.match(engine, /fun previewVoice/);
  assert.match(engine, /applyVoiceSettings\(\)\n        val spoken/);
  assert.match(moduleKt, /AsyncFunction\("setVoiceSettings"\)/);
  assert.match(moduleKt, /AsyncFunction\("previewVoice"\)/);
  assert.match(bridge, /setVoiceSettings/);
  // felület: választó, csúszkák alapértékkel, hangminta
  assert.match(screen, /VORQI hangja/);
  assert.match(screen, /label: 'Férfi'/);
  assert.match(screen, /label: 'Női'/);
  assert.match(screen, /label="Hangmagasság"/);
  assert.match(screen, /label="Beszédsebesség"/);
  assert.match(screen, /alapérték/);
  assert.match(screen, /Hangminta lejátszása/);
});
