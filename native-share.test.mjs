import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  INSTAGRAM_PACKAGE,
  TIKTOK_PACKAGES,
  nativeShareRoute,
  buildInstagramShareOptions,
  shareCardNatively,
} from './lib/nativeShare.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// NATÍV MEGOSZTÓ ELŐKÉSZÍTÉS (Ákos kérése, 2027-01-01;
// feature/native-share ág): az Instagram és a TikTok ikonja az új,
// natív modulokat tartalmazó buildben közvetlenül a célalkalmazásnak
// adja át a QR-kártya képét — Instagramnál a react-native-share
// shareSingle útján, TikToknál a saját VorqyneTargetedShare natív
// modullal (a react-native-share a TikTokot nem támogatja). Ahol a
// natív modul nincs a buildben (OTA-only környezet), a JS-oldal
// védetten a rendszer-megosztóra esik vissza.

test('natív megosztás: a csomagazonosítók a valódi alkalmazásoké', () => {
  assert.equal(INSTAGRAM_PACKAGE, 'com.instagram.android');
  // A globális TikTok az első próbálkozás, a régiós változat a második.
  assert.deepEqual(TIKTOK_PACKAGES, ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill']);
});

test('natív megosztás: a döntési tábla a kép és a natív képesség alapján választ utat', () => {
  const full = { rnShare: true, targeted: true, hasImage: true };
  assert.equal(nativeShareRoute('instagram', full), 'instagram-single');
  assert.equal(nativeShareRoute('tiktok', full), 'tiktok-targeted');
  // Natív modul nélkül mindkét ikon a rendszer-megosztóra esik.
  assert.equal(nativeShareRoute('instagram', { ...full, rnShare: false }), 'system');
  assert.equal(nativeShareRoute('tiktok', { ...full, targeted: false }), 'system');
  // Kép nélkül (sikertelen kártyaexport) sosem indul natív út.
  assert.equal(nativeShareRoute('instagram', { ...full, hasImage: false }), 'system');
  assert.equal(nativeShareRoute('tiktok', { ...full, hasImage: false }), 'system');
  // Más ikonfajta és hiányzó képességlista is a tartalék út.
  assert.equal(nativeShareRoute('whatsapp', full), 'system');
  assert.equal(nativeShareRoute('instagram', null), 'system');
  assert.equal(nativeShareRoute('instagram', undefined), 'system');
});

test('natív megosztás: az Instagram-beállítások a kártya PNG-jét adják data URI-ként', () => {
  const opts = buildInstagramShareOptions('QUJD');
  assert.equal(opts.social, 'instagram');
  assert.equal(opts.url, 'data:image/png;base64,QUJD');
  assert.equal(opts.type, 'image/png');
});

test('natív megosztás: natív modul nélküli környezetben a hívás hamissal tér vissza, sosem dob', async () => {
  // A tesztkörnyezetben (node) nincs React Native natív oldal: a
  // védett betöltés null-t ad, így a célzott átadás hamis — a hívó
  // képernyő ilyenkor a rendszer-megosztóra esik vissza. Ugyanez a
  // viselkedés védi az OTA-only buildet is az összeomlástól.
  assert.equal(await shareCardNatively('instagram', 'QUJD'), false);
  assert.equal(await shareCardNatively('tiktok', 'QUJD'), false);
  assert.equal(await shareCardNatively('instagram', ''), false);
  assert.equal(await shareCardNatively('tiktok', null), false);
  assert.equal(await shareCardNatively('whatsapp', 'QUJD'), false);
});

test('natív megosztás: a react-native-share sosem töltődik be modul-szinten', () => {
  const lib = read('./lib/nativeShare.js');
  // Nincs top-level import a natív csomagokból: a react-native-share
  // importáláskor natív modult kényszerít ki (getEnforcing), ami
  // OTA-only buildben dobna. A betöltés csak függvényen belül,
  // try/catch védelemmel történhet.
  assert.doesNotMatch(lib, /^import .*react-native-share/m);
  assert.doesNotMatch(lib, /^import .*expo-modules-core/m);
  assert.match(lib, /try \{\s*\n\s*if \(typeof require !== 'function'\) return null;\s*\n\s*const mod = require\('react-native-share'\)/);
  assert.match(lib, /requireOptionalNativeModule\('VorqyneTargetedShare'\)/);
});

test('natív megosztás: a függőségek és az Expo config plugin a helyükön vannak', () => {
  const pkg = JSON.parse(read('./package.json'));
  assert.match(pkg.dependencies['react-native-share'], /12\./);
  // A config plugin az expo-build-properties segédjét használja,
  // annak is függőségnek kell lennie, különben a prebuild elszáll.
  assert.ok(pkg.dependencies['expo-build-properties'], 'expo-build-properties függőség kell a pluginhoz');
  const app = JSON.parse(read('./app.json'));
  const entry = app.expo.plugins.find(
    (p) => Array.isArray(p) && p[0] === 'react-native-share',
  );
  assert.ok(entry, 'a react-native-share plugin szerepel az app.json-ban');
  const opts = entry[1];
  // Android csomagláthatóság: Instagram + a TikTok két csomagneve.
  assert.ok(opts.android.includes('com.instagram.android'));
  assert.ok(opts.android.includes('com.zhiliaoapp.musically'));
  assert.ok(opts.android.includes('com.ss.android.ugc.trill'));
  assert.ok(opts.ios.includes('instagram'));
});

test('natív megosztás: a saját TikTok-modul fájljai és bekötése rendben vannak', () => {
  const base = './modules/vorqyne-targeted-share';
  assert.ok(existsSync(new URL(`${base}/package.json`, import.meta.url)));
  const cfg = JSON.parse(read(`${base}/expo-module.config.json`));
  assert.deepEqual(cfg.android.modules, ['com.vorqyne.targetedshare.VorqyneTargetedShareModule']);
  const manifest = read(`${base}/android/src/main/AndroidManifest.xml`);
  // A képátadás FileProvideren át megy, saját authority-val.
  assert.match(manifest, /androidx\.core\.content\.FileProvider/);
  assert.match(manifest, /\$\{applicationId\}\.vorqynetargetedshare\.provider/);
  assert.match(manifest, /android:grantUriPermissions="true"/);
  // A manifeszt a célcsomagok láthatóságát is deklarálja.
  for (const pkgName of ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill', 'com.instagram.android']) {
    assert.ok(manifest.includes(`android:name="${pkgName}"`), 'hiányzó queries csomag: ' + pkgName);
  }
  const kt = read(`${base}/android/src/main/java/com/vorqyne/targetedshare/VorqyneTargetedShareModule.kt`);
  assert.match(kt, /Name\("VorqyneTargetedShare"\)/);
  assert.match(kt, /AsyncFunction\("shareImageToPackage"\)/);
  assert.match(kt, /Intent\.ACTION_SEND/);
  assert.match(kt, /setPackage\(packageName\)/);
  assert.match(kt, /FileProvider\.getUriForFile/);
  assert.match(kt, /FLAG_GRANT_READ_URI_PERMISSION/);
  // A FileProvider csak a saját gyorsítótár-alkönyvtárat osztja meg.
  const paths = read(`${base}/android/src/main/res/xml/vorqyne_targeted_share_paths.xml`);
  assert.match(paths, /cache-path name="vorqyne_targeted_share" path="vorqyne-targeted-share\/"/);
});

test('natív megosztás: a QR-profil képernyő az Instagram/TikTok ikont a natív útra köti, tartalékkal', () => {
  const screen = read('./profile-qr.tsx');
  assert.match(screen, /import \{ shareCardNatively \} from '@\/lib\/nativeShare'/);
  assert.match(screen, /async function shareNativeImage\(kind: 'instagram' \| 'tiktok'\): Promise<boolean>/);
  // A natív út a meglévő időkorlátos exportot használja, és a
  // sikertelen exportot a munkamenetre megjegyzi, mint a
  // rendszer-megosztó útja.
  const nativeFn = screen.slice(screen.indexOf('async function shareNativeImage'));
  assert.match(nativeFn, /exportCardPng\(\)/);
  assert.match(nativeFn, /cardExportBrokenRef\.current = true/);
  assert.match(nativeFn, /shareCardNatively\(kind, base64\)/);
  assert.match(nativeFn, /finally \{\s*setBusy\(false\)/);
  // Az openAppShare az Instagram/TikTok ágnál előbb a natív utat
  // próbálja, és csak utána esik a rendszer-megosztóra.
  const openFn = screen.slice(screen.indexOf('async function openAppShare'));
  assert.match(openFn, /kind === 'instagram' \|\| kind === 'tiktok'/);
  assert.match(openFn, /await shareNativeImage\(kind\)/);
  assert.match(openFn, /void shareImage\(\)/);
  // A többi ikon viselkedése a web-linkes változat szerinti: a
  // WhatsApp deep linkje él, a Messenger és a Facebook közvetlen
  // megosztója pedig a WEBES profillinkből épül (094d9fb).
  assert.match(screen, /whatsapp:\/\/send\?text=/);
  assert.match(screen, /fb-messenger:\/\/share\?link=\$\{encodeURIComponent\(webLink\)\}/);
  assert.match(screen, /facebook\.com\/sharer\/sharer\.php\?u=\$\{encodeURIComponent\(webLink\)\}/);
});
