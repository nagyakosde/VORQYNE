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
  assert.match(screen, /QR-profilom/);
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

test('a kártya Ákos sablonját követi: logó, cím, profilképes sáv, QR-keret, alsó sáv, lábléc', () => {
  const card = read('./components/ProfileQrCard.tsx');
  // Az eredeti szárnyas V a változatlan productLogo fájlból jön (a sablon
  // AI-logója csak elrendezési referencia).
  assert.match(card, /import \{ productLogo \} from '\.\/ProductLogo'/);
  assert.match(card, /href=\{productLogo\.uri\}/);
  // A javított sablon szövegei sorrendben: fejléc → cím → sáv → QR → alsó sáv.
  const parts = [
    'VORQYNE',
    'CREATE · CONNECT · INSPIRE',
    'OSZD MEG A PROFILOD!',
    'Csatlakozz hozzám a VORQYNE-on!',
    'OLVASD BE A QR-KÓDOT',
    'Nézd a videóimat, kövess és pörgessünk együtt!',
  ];
  let last = -1;
  for (const part of parts) {
    const idx = card.indexOf(part);
    assert.ok(idx > last, `hiányzó vagy rossz sorrendű sablonelem: ${part}`);
    last = idx;
  }
  // A javított sablonban a VIDEOS / LIVE / COMMUNITY lábléc nincs — nem
  // kerülhet vissza a kártyára.
  assert.doesNotMatch(card, /COMMUNITY/);
  assert.doesNotMatch(card, /VIDEOS/);
  // A sávban a valódi profilkép körbe vágva és a valódi @név szerepel.
  assert.match(card, /ClipPath/);
  assert.match(card, /href=\{avatarUrl\}/);
  assert.match(card, /\{username\}/);
  const nameIdx = card.indexOf('{username}');
  const qrIdx = card.indexOf('qrModulesToPath');
  assert.ok(nameIdx > -1 && qrIdx > -1, 'a @név és a QR is a kártyán van');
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

test('a képernyőn a sablon ikonsora és a MEGOSZTÁS / LINK MÁSOLÁSA gombok működnek', () => {
  const screen = read('./profile-qr.tsx');
  // Ikonsor: Messenger, Facebook, Instagram, TikTok, WhatsApp, megosztás —
  // a repó rétegelt ikonrendszeréből (a fő képernyőkön csak ez mehet).
  const pairs = [
    ['messenger', 'send'],
    ['facebook', 'logo-facebook'],
    ['instagram', 'camera'],
    ['tiktok', 'music'],
    ['whatsapp', 'chatbubble'],
    ['share', 'share'],
  ];
  for (const [key, icon] of pairs) {
    assert.match(
      screen,
      new RegExp(`key: '${key}', label: '[^']+', icon: '${icon}'`),
      'hiányzó ikonsor-elem: ' + key,
    );
  }
  assert.doesNotMatch(screen, /@expo\/vector-icons/);
  // A link ikon új modul a rétegelt rendszerben, regisztrálva.
  assert.ok(existsSync(new URL('./components/icons/LinkIcon.tsx', import.meta.url)));
  const registry = read('./components/icons/registry.ts');
  assert.match(registry, /'link': LinkIcon/);
  // Mindkét gomb felirata a sablon szerinti.
  assert.match(screen, /MEGOSZTÁS/);
  assert.match(screen, /LINK MÁSOLÁSA/);
  // A LINK MÁSOLÁSA a profil deep linkjét másolja vágólapra (védett hívásokkal).
  assert.match(screen, /copyLink/);
  assert.match(screen, /expo-clipboard/);
  assert.match(screen, /Clipboard\.setString\(link\)/);
});

test('a helykitöltő @FELHASZNÁLÓNÉV sosem jelenik meg: a név valós forrásból jön', () => {
  const screen = read('./profile-qr.tsx');
  const card = read('./components/ProfileQrCard.tsx');
  assert.doesNotMatch(screen, /FELHASZNÁLÓNÉV/);
  assert.doesNotMatch(card, /FELHASZNÁLÓNÉV/);
  assert.doesNotMatch(screen, /'@felhasználó'/);
  // Paraméter hiányában a profiles táblából töltődik a valódi név.
  assert.match(screen, /supabase[\s\S]*\.from\('profiles'\)/);
  assert.match(screen, /formatProfileHandle\(data\)/);
});

test('a saját profil felületén jól látható QR-profilom gomb van', () => {
  const profile = read('./profile.tsx');
  assert.match(profile, /pathname: '\/profile-qr', params: \{ userId, username, avatarUrl:/);
  assert.match(profile, /owner: role === 'owner' \? '1' : ''/);
  assert.match(profile, /qr-code-outline/);
  assert.match(profile, /tr\('QR-profilom'\)/);
});

test('a qrcode csomag a függőségek között van (tisztán JS, OTA-képes)', () => {
  const pkg = JSON.parse(read('./package.json'));
  assert.ok(pkg.dependencies.qrcode, 'a qrcode függőség szerepel');
  assert.match(pkg.dependencies.qrcode, /1\.5/);
});
