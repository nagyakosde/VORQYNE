import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  buildProfileLink,
  profileWebShareUrl,
  getQrMatrix,
  qrModulesToPath,
  qrGridSize,
  QR_QUIET_ZONE,
  CARD_EXPORT_TIMEOUT_MS,
  exportCardPngWithTimeout,
} from './lib/profileQr.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Ákos kérése (2026-12-31): minden felhasználónak legyen egyedi QR-kódja
// a SAJÁT profiljához. A QR egy VORQYNE témájú kép, alatta a @névvel,
// külső appokba is megosztható képként; beolvasva az adott profil nyílik
// meg. Pontosítás: a kód kifejezetten az adott felhasználó saját
// profil-deep-linkjét ossza meg, nem az app általános linkjét.

const fakeCreateUrl = (path, options) =>
  `vorqyne://${path}?userId=${encodeURIComponent(options.queryParams.userId)}`;

test('a profil-deep-link az adott felhasználó creator-profile útvonala, userId-val', () => {
  const link = buildProfileLink(fakeCreateUrl, 'abc-123-def');
  assert.equal(link, 'vorqyne://creator-profile?userId=abc-123-def');
  assert.match(link, /creator-profile\?userId=abc-123-def/);
  assert.doesNotMatch(link, /vorqyne:\/\/home|vorqyne:\/\/index|vorqyne:\/\/$/);
});

test('userId nélkül nincs link (nincs általános app-link tartalék)', () => {
  assert.equal(buildProfileLink(fakeCreateUrl, ''), '');
  assert.equal(buildProfileLink(fakeCreateUrl, null), '');
  assert.equal(getQrMatrix(''), null);
});

// WEBES PROFILLINK (Ákos jóváhagyása, 2027-01-01): a külső
// megosztások (Messenger, Facebook, WhatsApp) és a LINK MÁSOLÁSA a
// nyilvános webes profiloldal címét viszik, mert a Messenger és a
// Facebook megosztója csak http(s) linket fogad el. Az oldal
// (GitHub Pages, vorqyne-link) a nevet kiírja, a gombja deep
// linkkel nyitja a profilt az appban. A QR-kód tartalma továbbra
// is a deep link.

test('a webes profillink a GitHub Pages profiloldalra mutat, u és n paraméterrel', () => {
  assert.equal(
    profileWebShareUrl('72503b92-115b-4491-bd15-08f3aaa40ea5', 'VORQYNE'),
    'https://nagyakosde.github.io/vorqyne-link/?u=72503b92-115b-4491-bd15-08f3aaa40ea5&n=VORQYNE',
  );
});

test('a webes profillink a @ jelet leveszi a név elejéről, és kódolja a paramétereket', () => {
  assert.equal(
    profileWebShareUrl('a b&c', '@Nagy Ákos'),
    'https://nagyakosde.github.io/vorqyne-link/?u=a%20b%26c&n=Nagy%20%C3%81kos',
  );
  // @ nélküli név változatlanul kerül be.
  assert.equal(
    profileWebShareUrl('abc-123', 'akos'),
    'https://nagyakosde.github.io/vorqyne-link/?u=abc-123&n=akos',
  );
});

test('userId nélkül nincs webes profillink sem', () => {
  assert.equal(profileWebShareUrl('', 'VORQYNE'), '');
  assert.equal(profileWebShareUrl(null, 'VORQYNE'), '');
});

test('a QR-mátrix a deep linkből készül, érvényes szerkezettel', () => {
  const link = buildProfileLink(fakeCreateUrl, '9f2c1a44-0000-4aaa-bbbb-1234567890ab');
  const m = getQrMatrix(link);
  assert.ok(m, 'a mátrix elkészül');
  assert.ok(m.size >= 21, 'legalább 1-es verziójú QR');
  assert.equal(m.data.length, m.size * m.size);
  // Keresőminták (finder pattern) sarkai: sötét modulok a várt helyeken.
  const at = (x, y) => m.data[y * m.size + x];
  assert.equal(at(0, 0), 1);
  assert.equal(at(6, 0), 1);
  assert.equal(at(0, 6), 1);
  assert.equal(at(m.size - 1, 0), 1);
  assert.equal(at(m.size - 7, 0), 1);
  assert.equal(at(0, m.size - 1), 1);
  // Időzítőminta a 6. sorban/oszlopban váltakozik.
  assert.equal(at(8, 6), 1);
});

test('az SVG path minden sötét modult tartalmaz, csendes zónával', () => {
  const m = getQrMatrix('vorqyne://creator-profile?userId=abc-123-def');
  const dark = Array.from(m.data).reduce((a, b) => a + (b ? 1 : 0), 0);
  const path = qrModulesToPath(m.size, m.data);
  const segments = path.split('h1v1h-1z').length - 1;
  assert.equal(segments, dark);
  // A (0,0) modul sötét, a csendes zóna eltolásával jelenik meg.
  assert.ok(path.startsWith(`M${QR_QUIET_ZONE} ${QR_QUIET_ZONE}h1v1h-1z`));
  assert.equal(qrGridSize(m.size), m.size + QR_QUIET_ZONE * 2);
});

test('a QR-profil képernyő létezik és route-ként elérhető', () => {
  assert.ok(existsSync(new URL('./profile-qr.tsx', import.meta.url)));
  assert.ok(existsSync(new URL('./app/profile-qr.tsx', import.meta.url)));
  const route = read('./app/profile-qr.tsx');
  assert.match(route, /from '\.\.\/profile-qr'/);
  const screen = read('./profile-qr.tsx');
  assert.match(screen, /Vissza/);
  assert.match(screen, /useLocalSearchParams/);
  assert.match(screen, /ProfileQrCard/);
});

test('a képernyő a saját profil deep linkjét építi Linking.createURL-lel', () => {
  const screen = read('./profile-qr.tsx');
  assert.match(screen, /buildProfileLink\(Linking\.createURL, userId\)/);
  const card = read('./components/ProfileQrCard.tsx');
  assert.match(card, /buildProfileLink\(Linking\.createURL, userId\)/);
  assert.match(card, /getQrMatrix\(link\)/);
});

test('a kártya Ákos sablonja: az artwork a háttér, rárenderelve a valódi profilkép, @név és QR', () => {
  const card = read('./components/ProfileQrCard.tsx');
  // A háttér maga Ákos javított sablonjának artworkje, előkészített
  // modulként: a KOMPLETT sablon vágás nélkül, MAGAS telefonarányban
  // (1080×2340), csak a helykitöltő névfelirat kitisztítva és a
  // fejhallgató-ikon törölve.
  assert.ok(existsSync(new URL('./components/QrTemplateImage.ts', import.meta.url)));
  const tpl = read('./components/QrTemplateImage.ts');
  assert.match(tpl, /data:image\/jpeg;base64,/);
  assert.match(card, /PROFILE_QR_CARD_WIDTH = 1080/);
  assert.match(card, /PROFILE_QR_CARD_HEIGHT = 2340/);
  assert.match(card, /import \{ qrTemplateImage \} from '\.\/QrTemplateImage'/);
  assert.match(card, /href=\{qrTemplateImage\.uri\}/);
  // A valódi profilkép körbe vágva a sablon körébe, a valódi @név a
  // sávba, a valódi QR fehér panelen a középső neon keretbe.
  assert.match(card, /ClipPath/);
  assert.match(card, /href=\{avatarUrl\}/);
  assert.match(card, /\{username\}/);
  assert.match(card, /qrModulesToPath/);
  // Sorrend a forrásban: artwork → profilkép → @név → QR.
  const bg = card.indexOf('qrTemplateImage.uri');
  const av = card.indexOf('href={avatarUrl}');
  const nm = card.indexOf('{username}');
  const qr = card.indexOf('transform={`translate(${qrX} ${qrY})');
  assert.ok(bg > -1 && av > bg && nm > av && qr > nm, 'az elemek sorrendje: artwork, profilkép, név, QR');
  // Owner-nél a változatlan szárnyas V logó kerül a körbe.
  assert.match(card, /href=\{productLogo\.uri\}/);
});

test('a képernyő átadja a profilképet a kártyának és előtölti az exporthoz', () => {
  const screen = read('./profile-qr.tsx');
  assert.match(screen, /avatarUrl=\{avatarUrl\}/);
  assert.match(screen, /isOwner=\{isOwner\}/);
  assert.match(screen, /Image\.prefetch\(avatarUrl\)/);
});

test('megosztás: képként (PNG export + rendszer-megosztás) és linkként is', () => {
  const screen = read('./profile-qr.tsx');
  // A toDataURL hívás maga a lib/profileQr időkorlátos export-
  // segédében él, a képernyő azt hívja (lásd a kártyaexport-teszteket
  // lejjebb).
  const lib = read('./lib/profileQr.js');
  assert.match(lib, /toDataURL/);
  assert.match(screen, /exportCardPngWithTimeout/);
  assert.match(screen, /Share\.share/);
  assert.match(screen, /expo-file-system\/legacy/);
});

test('a képernyő egyetlen komplett kép: a sablon elemeire átlátszó érintési felületek kerülnek', () => {
  const screen = read('./profile-qr.tsx');
  const card = read('./components/ProfileQrCard.tsx');
  // Nincs külön kezelőelem: se külön Vissza gomb, se élő ikonsor, se
  // külön gombok a kép alatt.
  assert.doesNotMatch(screen, /chevron-back/);
  assert.doesNotMatch(screen, /SHARE_APPS/);
  assert.doesNotMatch(screen, /LinearGradient/);
  assert.doesNotMatch(screen, /@expo\/vector-icons/);
  // Az érintési zónák a kártyában, a sablon mért pozícióin: Vissza,
  // az ikonsor hat ikonja, MEGOSZTÁS és LINK MÁSOLÁSA. Ákos kérése
  // (2027-01-01): az ikonsor ikonjai az adott alkalmazásban való
  // megosztást célozzák, ezért mindegyik ikon a saját akciónevét
  // viseli és az openAppShare útra köt (onnan a WhatsApp, a
  // Messenger és a Facebook közvetlen úton megy — a Messenger és
  // a Facebook a webes profillinkkel —, az Instagram és a TikTok
  // a rendszer-megosztóra esik — lásd az appShareUrl tesztet
  // lejjebb); a megosztás-nyíl és a MEGOSZTÁS gomb egyből a
  // rendszer-megosztóra megy.
  assert.match(card, /export const QR_TOUCH_ZONES/);
  const zones = [
    ['back', 'back'],
    ['messenger', 'messenger'],
    ['facebook', 'facebook'],
    ['instagram', 'instagram'],
    ['tiktok', 'tiktok'],
    ['whatsapp', 'whatsapp'],
    ['shareIcon', 'share'],
    ['shareMain', 'share'],
    ['copy', 'copy'],
  ];
  for (const [key, action] of zones) {
    assert.match(
      card,
      new RegExp(`key: '${key}', label: '[^']+', action: '${action}'`),
      'hiányzó érintési zóna: ' + key,
    );
  }
  // A képernyő a zónákat átlátszó, abszolút pozíciójú felületekként
  // teszi a komplett kép fölé, és a műveletekre köti őket.
  assert.match(screen, /QR_TOUCH_ZONES\.map/);
  assert.match(screen, /position: 'absolute'/);
  assert.match(screen, /router\.back\(\)/);
  assert.match(screen, /void shareImage\(\)/);
  assert.match(screen, /void copyLink\(\)/);
  // A LINK MÁSOLÁSA a profil WEBES linkjét másolja vágólapra
  // (védett hívásokkal) — az mindenhol megnyitható; a QR-kód
  // tartalma marad a deep link.
  assert.match(screen, /expo-clipboard/);
  assert.match(screen, /setStringAsync\(webLink\)/);
  assert.match(screen, /Clipboard\.setString\(webLink\)/);
  // Az export a sablon EREDETI felbontásán készül (1536×3328), nem
  // a kártya 1080×2340-es koordinátaméretén — így nem pixeles.
  assert.match(screen, /width: PROFILE_QR_EXPORT_WIDTH, height: PROFILE_QR_EXPORT_HEIGHT/);
  assert.match(card, /PROFILE_QR_EXPORT_WIDTH = 1536/);
  assert.match(card, /PROFILE_QR_EXPORT_HEIGHT = 3328/);
});

test('teljes képernyő: maga a magas sablon tölti ki a felületet, sávok nélkül', () => {
  const screen = read('./profile-qr.tsx');
  const card = read('./components/ProfileQrCard.tsx');
  // Nincs külön háttérkép és nincs elmosott folytatás: a korábbi
  // blur-háttér teljesen kikerült (Ákos: „valami még mindig nem jó").
  assert.doesNotMatch(screen, /blurRadius/);
  assert.doesNotMatch(screen, /qrTemplateImage/);
  assert.doesNotMatch(screen, /resizeMode="cover"/);
  // A kártya MAGAS, telefonarányú (1080×2340 = 9:19,5), és a
  // méretezés a képernyő szélességéhez ÉS magasságához is igazodik
  // (cover), így a sablon pontosan kitölti a teljes felületet —
  // fekete sáv és túlnyúlás nélkül, a tartalom vágása/torzítása
  // nélkül (a sablon aránya egyezik a telefonéval).
  assert.match(card, /PROFILE_QR_CARD_WIDTH = 1080/);
  assert.match(card, /PROFILE_QR_CARD_HEIGHT = 2340/);
  assert.match(screen, /Math\.max\(\s*windowWidth \/ PROFILE_QR_CARD_WIDTH,\s*windowHeight \/ PROFILE_QR_CARD_HEIGHT,\s*\)/);
  assert.match(screen, /Math\.ceil\(PROFILE_QR_CARD_WIDTH \* cardScale\)/);
  assert.match(screen, /Math\.ceil\(PROFILE_QR_CARD_HEIGHT \* cardScale\)/);
});

test('a beágyazott sablon az eredeti 1536×3328 felbontású, nem lebutított', () => {
  const tpl = read('./components/QrTemplateImage.ts');
  const b64 = tpl.match(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/);
  assert.ok(b64, 'a sablon JPEG data-URI-ként ágyazódik be');
  const buf = Buffer.from(b64[1], 'base64');
  // JPEG SOF marker kiolvasása: a kép valódi pixelmérete.
  let size = null;
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      size = { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      break;
    }
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  assert.deepEqual(size, { width: 1536, height: 3328 });
});

test('az ikonsor ikonjai: WhatsApp, Messenger és Facebook közvetlen úton a webes profillinkkel, Instagram/TikTok a rendszer-megosztóra', () => {
  const screen = read('./profile-qr.tsx');
  // A képernyő a webes profillinket építi a lib segédjével, és a
  // megosztási üzenet (meghívószöveg + @név) a webes linket viszi
  // a deep link helyett.
  assert.match(screen, /profileWebShareUrl\(userId, username\)/);
  assert.match(screen, /const shareMessage = `Csatlakozz hozzám a VORQYNE-on: \$\{username\}\\n\$\{webLink\}`/);
  // WhatsApp: a névjegyválasztó, előre kitöltött üzenettel (benne
  // a webes profillink).
  assert.match(screen, /whatsapp:\/\/send\?text=/);
  // Messenger és Facebook: közvetlen megosztás, de a WEBES
  // profillinkkel — a megosztójuk csak http(s) linket fogad el, az
  // app-sémás deep linkkel a Messenger „Hiba történt" üzenetet
  // adott, a Facebook pedig nyers szöveges bejegyzést készített
  // (Ákos videója, 2027-01-01). A nyilvános webes profiloldal
  // (GitHub Pages, vorqyne-link) elkészültével a közvetlen útjuk
  // visszakapcsolva.
  assert.match(screen, /fb-messenger:\/\/share\?link=\$\{encodeURIComponent\(webLink\)\}/);
  assert.match(screen, /facebook\.com\/sharer\/sharer\.php\?u=\$\{encodeURIComponent\(webLink\)\}/);
  // Az appShareUrl a webes linket kapja, nem a deep linket.
  assert.match(screen, /appShareUrl\(kind, webLink, shareMessage\)/);
  // A megnyitás Linking.openURL-lel történik, a zónák az openAppShare
  // útra kötnek.
  assert.match(screen, /async function openAppShare/);
  assert.match(screen, /Linking\.openURL\(url\)/);
  assert.match(screen, /void openAppShare\(action\)/);
  // Ha nincs közvetlen út (Instagram, TikTok), vagy az app nem
  // érhető el, a rendszer-megosztó jön a kártyaképpel.
  const openFn = screen.slice(screen.indexOf('async function openAppShare'));
  assert.match(openFn, /void shareImage\(\)/);
});

test('látható „‹ Vissza" felirat a kártya bal felső sarkában, a sablon stílusában — ez a vissza-gomb', () => {
  const card = read('./components/ProfileQrCard.tsx');
  // A felirat a kártya SVG-jének része (így a megosztott PNG-ben is
  // látszik), cián neon fénnyel, ahogy Ákos sablonképén (13660) szerepel.
  assert.match(card, /BACK_LABEL/);
  assert.match(card, /\{'‹'\}/);
  assert.match(card, /\{'Vissza'\}/);
  assert.match(card, /fill="#9FF8FF"/);
  assert.match(card, /filter="url\(#qrBackGlow\)"/);
  assert.match(card, /FeGaussianBlur/);
  // A felirat mérete és helye a JAVÍTOTT sablonról pixelre mérve:
  // kisebb, visszafogott betű (36, 700), a logótól tisztán elkülönülve
  // (a javított sablonban a felirat doboza x 67–270 / y 144–185 →
  // kártyában chevronX 42, textX 76, alapvonal 131; átfedés nincs).
  assert.match(card, /BACK_LABEL = \{ chevronX: 42, textX: 76, baseline: 131, fontSize: 36 \}/);
  assert.match(card, /fontWeight="700"/);
  // A 'back' érintési zóna a felirat fölött van és lefedi azt.
  assert.match(card, /key: 'back', label: 'Vissza', action: 'back', x: 0, y: 78, w: 225, h: 100/);
});

test('a nyers profillink szövegként sehol nem jelenik meg a képernyőn', () => {
  const screen = read('./profile-qr.tsx');
  // Nincs kijelölhető/megjelenített link-szöveg, és a link séma
  // literálként sem szerepel a képernyő forrásában — a link csak a QR
  // tartalma és a másolás funkciója.
  assert.doesNotMatch(screen, /selectable/);
  assert.doesNotMatch(screen, />\s*\{link\}/);
  assert.doesNotMatch(screen, /vorqyne:\/\//);
});

test('a helykitöltő szövegek sosem jelennek meg: a név valós forrásból jön', () => {
  const screen = read('./profile-qr.tsx');
  const card = read('./components/ProfileQrCard.tsx');
  const tpl = read('./components/QrTemplateImage.ts');
  // A sablon helykitöltői (a névfelirat és a QR-hely felirata) sem a
  // kódban, sem az artwork-modulban nem szerepelhetnek.
  assert.doesNotMatch(screen, /FELHASZNÁLÓNÉV/);
  assert.doesNotMatch(card, /FELHASZNÁLÓNÉV/);
  assert.doesNotMatch(tpl, /FELHASZNÁLÓNÉV/);
  assert.doesNotMatch(screen, /IDE KERÜL/);
  assert.doesNotMatch(card, /IDE KERÜL/);
  assert.doesNotMatch(screen, /'@felhasználó'/);
  // Paraméter hiányában a profiles táblából töltődik a valódi név.
  assert.match(screen, /supabase[\s\S]*\.from\('profiles'\)/);
  assert.match(screen, /formatProfileHandle\(data\)/);
});

test('a profil felületen nincs külön QR-menügomb: a Megosztás nyitja a QR-profil képernyőt', () => {
  const profile = read('./profile.tsx');
  // A korábbi külön „QR-profilom" gomb teljesen kikerült (nincs dupla
  // belépési pont), a régi szöveges megosztás is megszűnt.
  assert.doesNotMatch(profile, /QR-profilom/);
  assert.doesNotMatch(profile, /qr-code-outline/);
  assert.doesNotMatch(profile, /shareProfile/);
  // A Megosztás gomb (openQrProfile) a QR-profil képernyőre visz, a
  // profil valódi adataival (userId, @név, profilkép-forrás, owner-jel).
  assert.match(profile, /onPress=\{openQrProfile\}/);
  assert.match(profile, /pathname: '\/profile-qr', params: \{ userId, username, avatarUrl:/);
  assert.match(profile, /owner: role === 'owner' \? '1' : ''/);
  // Pontosan egy navigáció vezet a QR-képernyőre az egész felületről.
  assert.equal(profile.split("pathname: '/profile-qr'").length - 1, 1);
});

test('a qrcode csomag a függőségek között van (tisztán JS, OTA-képes)', () => {
  const pkg = JSON.parse(read('./package.json'));
  assert.ok(pkg.dependencies.qrcode, 'a qrcode függőség szerepel');
  assert.match(pkg.dependencies.qrcode, /1\.5/);
});

// EXPORT-IDŐKORLÁT (javítás, 2027-01-01): Ákos az éles buildről
// jelentette, hogy a Messenger/Facebook/Instagram/TikTok ikonokra
// kattintva nem történik semmi, csak a WhatsApp és a LINK MÁSOLÁSA
// működik. Ok: a négy ikon a shareImage útra esik, amelynek első
// lépése a kártya SVG-exportja (toDataURL) volt időkorlát nélkül —
// ha a natív visszahívás elakadt, a Promise sosem oldódott fel, a
// busy zár örökre bent maradt, és minden további koppintás némán
// eldobódott. Az alábbi tesztek az időkorlátos segéd viselkedését
// rögzítik.

test('kártyaexport: az alapértelmezett időkorlát 6 másodperc', () => {
  assert.equal(CARD_EXPORT_TIMEOUT_MS, 6000);
});

test('kártyaexport: sikeres callback esetén a base64 érkezik meg', async () => {
  const node = { toDataURL: (cb) => setTimeout(() => cb('BASE64DATA'), 5) };
  const out = await exportCardPngWithTimeout(node, { width: 1, height: 1 }, 500);
  assert.equal(out, 'BASE64DATA');
});

test('kártyaexport: elakadt callbacknál az időkorlát null-lal old fel, nem ragad be', async () => {
  // A callback sosem érkezik meg — ez a készüléken tapasztalt hiba.
  const node = { toDataURL: () => {} };
  const started = Date.now();
  const out = await exportCardPngWithTimeout(node, {}, 40);
  assert.equal(out, null);
  assert.ok(Date.now() - started < 1000, 'az időkorlát oldotta fel a várakozást');
});

test('kártyaexport: a későn érkező callback az időkorlát után már nem írja felül az eredményt', async () => {
  let savedCallback;
  const node = {
    toDataURL: (cb) => {
      savedCallback = cb;
    },
  };
  const out = await exportCardPngWithTimeout(node, {}, 30);
  assert.equal(out, null);
  // A késői callback nem dobhat hibát, és az eredmény null marad.
  savedCallback('KESOI_BASE64');
});

test('kártyaexport: hiányzó node/toDataURL, kivétel és üres eredmény esetén is null', async () => {
  assert.equal(await exportCardPngWithTimeout(null, {}, 50), null);
  assert.equal(await exportCardPngWithTimeout(undefined, {}, 50), null);
  assert.equal(await exportCardPngWithTimeout({}, {}, 50), null);
  assert.equal(
    await exportCardPngWithTimeout(
      {
        toDataURL: () => {
          throw new Error('natív hiba');
        },
      },
      {},
      50,
    ),
    null,
  );
  assert.equal(await exportCardPngWithTimeout({ toDataURL: (cb) => cb('') }, {}, 50), null);
});

test('megosztás: a képernyő a sikertelen exportot a munkamenetre megjegyzi, a busy zár mindig visszaáll', () => {
  const screen = read('./profile-qr.tsx');
  // Munkamenet-szintű emlékezet: hibás export után a képernyő
  // kihagyja az exportot, és egyből a szöveges megosztás jön.
  assert.match(screen, /cardExportBrokenRef = useRef\(false\)/);
  assert.match(screen, /if \(!cardExportBrokenRef\.current\)/);
  assert.match(screen, /cardExportBrokenRef\.current = true/);
  // A shareImage a busy zárat a finally ágban minden úton visszaállítja.
  const shareFn = screen.slice(screen.indexOf('async function shareImage'));
  assert.match(shareFn, /finally \{\s*setBusy\(false\)/);
  // A WhatsApp közvetlen útja változatlan szerkezetű, a másolás a
  // webes profillinket viszi (lásd a webes profillink teszteket).
  assert.match(screen, /whatsapp:\/\/send\?text=/);
  assert.match(screen, /void copyLink\(\)/);
});
