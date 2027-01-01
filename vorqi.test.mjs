import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const lib = read('./lib/vorqi.ts');
const screen = read('./vorqi.tsx');
const floating = read('./components/VorqiFloatingIcon.tsx');
const avatar = read('./components/VorqiAvatar.tsx');
const explore = read('./explore.tsx');
const appSettings = read('./settings.tsx');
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

test('Felfedezés VORQI Gemini kártya cián kerettel, AI címmel és avatarral', () => {
  const banner = explore.slice(explore.indexOf('{vorqiEnabled && ('), explore.indexOf('{query.trim()'));
  assert.match(banner, /AI •/);
  assert.match(banner, /VORQI AI segéd/);
  assert.match(banner, /Beszélgetés indítása/);
  // 2027-01-01: a kártyán az álló avatárt a könyvet lapozgató animált
  // avatár váltotta (Ákos jóváhagyott előnézete alapján).
  assert.match(banner, /VorqiBookAvatar/);
  assert.match(banner, /borderColor: 'rgba\(34,211,238,0\.75\)'/);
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

test('lebegő ikon: csak bejelentkezve, rejtve kezdő/welcome/login/register/LIVE képernyőn', () => {
  assert.match(floating, /supabase\.auth\.getSession/);
  assert.match(floating, /onAuthStateChange/);
  assert.match(floating, /export function isVorqiFloatingHiddenRoute/);
  // A kezdőlap útvonala '/welcome' (StartupScreen router.replace('/welcome')),
  // nem '/' — ezért jelent meg korábban az ikon a kezdőlapon.
  for (const route of ['/', '/welcome', '/login', '/register', '/forgot-password', '/vorqi']) {
    assert.match(floating, new RegExp(`route === '${route.replace('/', '\\/')}'`), route);
  }
  assert.match(floating, /includes\('live'\)/);
  assert.match(floating, /isVorqiFloatingHiddenRoute\(pathname\)/);
  assert.match(floating, /!settings\.enabled \|\| !settings\.floating/);
});

test('lebegő VORQI kapcsoló mindkét beállításban, azonos mentett állapottal', () => {
  assert.match(appSettings, /label="Lebegő VORQI"/);
  assert.match(appSettings, /saveVorqiSetting\(VORQI_FLOATING_KEY,value\)/);
  assert.match(appSettings, /DeviceEventEmitter\.addListener\(VORQI_SETTINGS_EVENT/);
  assert.match(screen, /✨ Lebegő VORQI/);
  assert.match(screen, /accessibilityLabel="Lebegő VORQI kapcsoló"/);
  assert.match(screen, /saveVorqiSetting\(VORQI_FLOATING_KEY, next\)/);
  assert.match(screen, /DeviceEventEmitter\.addListener\(VORQI_SETTINGS_EVENT, sync\)/);
  assert.match(screen, /Kezdőképernyőn sosem jelenik meg/);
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
  // A bevitel NINCS a generating jelzőhöz zárva: a zár miatt a
  // billentyűzet néha sosem nyílt meg újra (Ákos, 2027-01-01) — a
  // részletes rögzítés a keyboard-visibility.test.mjs-ben van.
  assert.doesNotMatch(screen, /editable=\{!generating\}/);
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
  assert.match(engine, /putBoolean\(KEY_MODEL_LOAD_IN_PROGRESS, true\)/);
  // 0.4.13: a jelző modell-specifikus, ugyanabban a szinkron commitban
  assert.match(engine, /KEY_MODEL_LOAD_IN_PROGRESS_MODEL,[\s\S]*?if \(strongEnabled\) "strong" else "base"[\s\S]*?\)\.commit\(\)/);
  assert.match(engine, /clearLoadInProgressMarker/);
  // hibás GPU motor bezárása és cache filesDir-ben, nem rendszer-cache-ben
  assert.match(llm, /engine = newEngine\n\s+newEngine\.initialize\(\)/);
  assert.match(llm, /File\(context\.filesDir, "vorqi-cache"\)/);
  assert.doesNotMatch(llm, /context\.cacheDir/);
});

test('alsó sáv és lebegő ikon a Samsung gombsor felett (safe-area)', () => {
  assert.match(screen, /useSafeAreaInsets/);
  assert.match(screen, /keyboardHeight > 0 \? Math\.max\(10, insets\.bottom \+ 6\) : dockClearance\(insets\.bottom\)/);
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

test('VORQI természetes válaszok: beszélgetésre modell, tényre ellenőrzött válasz', async () => {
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
  const { vorqiLocalAnswer, vorqiLocalReply, vorqiOptionReply, vorqiGreetingReplyOptions } = await import(
    `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
  );
  // köszönés/beszélgetés/Muse/segítség: nincs sablonválasz, a modell válaszol
  for (const q of ['szia hogy vagy', 'mizu', 'Mizu?', 'Szia', 'jó reggelt', 'köszönöm', 'viszlát', 'unatkozom', 'mesélj egy viccet', 'ki vagy', 'Tudod mi az a Muse?', 'Miben tudsz nekem segíteni?', 'mit tudsz']) {
    assert.equal(vorqiLocalReply(q), null, q);
  }
  // köszönésnél az opciók megmaradnak a modell válasza alatt
  assert.equal(vorqiGreetingReplyOptions('mizu').length, 6);
  assert.equal(vorqiGreetingReplyOptions('Guten Morgen')[0].label, 'Video hochladen');
  assert.equal(vorqiGreetingReplyOptions('Ki volt Petőfi Sándor?').length, 0);
  // lépcsőzetes opciók tényei változatlanok
  const coins = vorqiOptionReply('hu:coins');
  assert.equal(coins.options.length, 4);
  assert.match(vorqiOptionReply('hu:gift-prices').text, /NEXUS 9000 COIN/);
  assert.match(vorqiOptionReply('hu:upload').text, /\+ gombbal tudsz feltölteni/);
  // ismert ténykérdés: ellenőrzött válasz, ismétlésre más megfogalmazás
  const first = vorqiLocalAnswer('Hogy tudok publikálni?');
  const second = vorqiLocalAnswer('Hogy tudok publikálni?');
  assert.match(first, /\+ gomb/);
  assert.match(second, /\+ gomb/);
  assert.notEqual(first, second);
  assert.match(vorqiLocalAnswer('Mennyibe kerül a NEXUS ajándék?'), /NEXUS 9000 COIN/);
  assert.match(vorqiLocalAnswer('Hogyan rendelhetek a webshopból?'), /éles rendelés és fizetés még nem érhető el/);
  assert.match(vorqiLocalAnswer('Hogy működik a GEMSTORM?'), /fix 10 VORQYNE COIN/);
  // ismeretlen kérdés a modellhez megy
  assert.equal(vorqiLocalReply('Ki volt Petőfi Sándor?'), null);
  assert.equal(vorqiLocalReply('asdf qwer'), null);
  // bekötés a képernyőbe
  assert.match(screen, /vorqiLocalReply\(value\)/);
  assert.match(screen, /vorqiGreetingReplyOptions\(value\)/);
  assert.match(screen, /chooseLocalOption/);
  // natív oldal: Muse/képesség tényseed, nincs sablonválasz
  const retriever = read('./modules/vorqi/android/src/main/java/com/vorqyne/vorqi/KnowledgeRetriever.kt');
  assert.match(retriever, /A Muse a Meta személyes AI asszisztense/);
  assert.match(retriever, /miben tudsz nekem segiteni/);
  assert.doesNotMatch(retriever, /szorosan követve/);
  const policy = read('./modules/vorqi/android/src/main/java/com/vorqyne/vorqi/ResponsePolicy.kt');
  assert.match(policy, /fun directReply\(question: String\): String\? = null/);
});

test('VORQI fejléc ikonjai lejjebb, Wikipédia-kapcsoló elrejtve', () => {
  assert.match(screen, /paddingTop: insets\.top \+ 8/);
  assert.doesNotMatch(screen, /setWikipedia/);
  assert.doesNotMatch(screen, /wikipediaEnabled \? t\('wikipediaOn'\)/);
  assert.match(screen, /t\('infoSourceTitle'\)/);
  assert.match(screen, /t\('infoSourceSubtitle'\)/);
});

test('VORQI hang: csak nyelv és férfi/női, csúszka nélkül, egységes feliratok', () => {
  const engine = read('./modules/vorqi/android/src/main/java/com/vorqyne/vorqi/VorqiEngine.kt');
  const voice = read('./modules/vorqi/android/src/main/java/com/vorqyne/vorqi/Voice.kt');
  const languages = read('./modules/vorqi/android/src/main/java/com/vorqyne/vorqi/Languages.kt');
  const moduleKt = read('./modules/vorqi/android/src/main/java/com/vorqyne/vorqi/VorqiModule.kt');
  const bridge = read('./lib/vorqi.ts');
  // natív: nem mentődik, régi csúszkaértékek törlődnek, sebesség alapérték
  assert.match(engine, /fun setVoiceSettings/);
  assert.match(engine, /putString\("voice_gender"/);
  assert.match(engine, /remove\("voice_pitch"\)/);
  assert.match(engine, /remove\("voice_rate"\)/);
  assert.doesNotMatch(engine, /putFloat\("voice_pitch"/);
  assert.doesNotMatch(engine, /putFloat\("voice_rate"/);
  assert.match(engine, /tts\.setSpeechRate\(1\.0f\)/);
  assert.match(engine, /applyVoiceSettings\(\)\n        val spoken/);
  // hangminta a választott nyelven, nem fix magyarul
  assert.match(engine, /VoiceText\.previewSample/);
  assert.match(voice, /"de" -> "Hallo! Ich bin VORQI/);
  assert.match(voice, /"hu" -> "Szia! VORQI vagyok/);
  // TTS nyelv és nem a választott nyelv hangjai közül
  assert.match(engine, /tts\.language = locale/);
  assert.match(engine, /it\.locale\?\.language == locale\.language/);
  assert.match(engine, /"weiblich"/);
  assert.match(moduleKt, /AsyncFunction\("setVoiceSettings"\)/);
  assert.match(moduleKt, /AsyncFunction\("previewVoice"\)/);
  assert.match(bridge, /setVoiceSettings/);
  // felület: nincs csúszka, feliratok a választott nyelven
  assert.doesNotMatch(screen, /VoiceSlider/);
  assert.doesNotMatch(screen, /Hangmagasság/);
  assert.doesNotMatch(screen, /Beszédsebesség/);
  assert.match(screen, /t\('voiceTitle'\)/);
  assert.match(screen, /t\('voiceMale'\)/);
  assert.match(screen, /t\('voiceFemale'\)/);
  assert.match(screen, /t\('voicePreview'\)/);
  assert.match(screen, /t\('infoSourceTitle'\)/);
  assert.doesNotMatch(screen, />Információforrás</);
  assert.match(languages, /voiceTitle = "🎙️ VORQIs Stimme"/);
  assert.match(languages, /infoSourceTitle = "Informationsquelle"/);
  assert.match(languages, /voiceMale = "Männlich"/);
  // hu/de férfi hang: csak kifejezett nemjelölés találat, laza hint tilos,
  // különben erősebb hangmagasság-eltolás ad férfi/női jelleget
  assert.match(engine, /"#male"/);
  assert.match(engine, /"#female"/);
  assert.doesNotMatch(engine, /"man", "männlich"/);
  assert.doesNotMatch(engine, /"-m-"/);
  assert.doesNotMatch(engine, /"m00"/);
  assert.match(engine, /gender == "female" -> 1\.28f/);
  assert.match(engine, /else -> 0\.72f/);
});
