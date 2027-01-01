import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  buildProfileLink,
  getQrMatrix,
  qrModulesToPath,
  qrGridSize,
  QR_QUIET_ZONE,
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
  // modulként: a KOMPLETT sablon vágás nélkül (1080×1440), csak a
  // helykitöltő névfelirat kitisztítva.
  assert.ok(existsSync(new URL('./components/QrTemplateImage.ts', import.meta.url)));
  const tpl = read('./components/QrTemplateImage.ts');
  assert.match(tpl, /data:image\/jpeg;base64,/);
  assert.match(card, /PROFILE_QR_CARD_WIDTH = 1080/);
  assert.match(card, /PROFILE_QR_CARD_HEIGHT = 1440/);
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
  assert.match(screen, /toDataURL/);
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
  // az ikonsor hat ikonja, MEGOSZTÁS és LINK MÁSOLÁSA.
  assert.match(card, /export const QR_TOUCH_ZONES/);
  const zones = [
    ['back', 'back'],
    ['messenger', 'share'],
    ['facebook', 'share'],
    ['instagram', 'share'],
    ['tiktok', 'share'],
    ['whatsapp', 'share'],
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
  // A LINK MÁSOLÁSA a profil deep linkjét másolja vágólapra (védett hívásokkal).
  assert.match(screen, /expo-clipboard/);
  assert.match(screen, /Clipboard\.setString\(link\)/);
  // Az export a komplett sablon méretében készül.
  assert.match(screen, /height: PROFILE_QR_CARD_HEIGHT/);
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
  // A felirat mérete és helye Ákos mintájáról (13660) pixelre mérve:
  // kisebb, visszafogott betű (36, 700), a logótól tisztán elkülönülve
  // (a minta 1536×2048-as doboza x 62–257 / y 61–109, a logó csúcsa
  // x≈283 / y≈165 → kártyában a felirat jobb széle ≈181, a logóé
  // (199, 116); átfedés nincs).
  assert.match(card, /BACK_LABEL = \{ chevronX: 44, textX: 82, baseline: 77, fontSize: 36 \}/);
  assert.match(card, /fontWeight="700"/);
  // A 'back' érintési zóna a felirat fölött van és lefedi azt.
  assert.match(card, /key: 'back', label: 'Vissza', action: 'back', x: 0, y: 0, w: 235, h: 100/);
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
