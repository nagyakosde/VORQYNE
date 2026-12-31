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

test('a kártya VORQYNE témájú: eredeti logó, QR, alatta a @név', () => {
  const card = read('./components/ProfileQrCard.tsx');
  // Az eredeti szárnyas V a változatlan productLogo fájlból jön.
  assert.match(card, /import \{ productLogo \} from '\.\/ProductLogo'/);
  assert.match(card, /href=\{productLogo\.uri\}/);
  assert.match(card, /VORQYNE/);
  assert.match(card, /YOUR WORLD\. YOUR STAGE\./);
  // A @név a QR-panel UTÁN (alatta) szerepel a kártyán.
  const qrIdx = card.indexOf('QR_PANEL.y');
  const nameIdx = card.indexOf('{username}');
  assert.ok(qrIdx > -1 && nameIdx > qrIdx, 'a @név a QR alatt van');
});

test('megosztás: képként (PNG export + rendszer-megosztás) és linkként is', () => {
  const screen = read('./profile-qr.tsx');
  assert.match(screen, /toDataURL/);
  assert.match(screen, /Kép megosztása/);
  assert.match(screen, /Link megosztása/);
  assert.match(screen, /Share\.share/);
  assert.match(screen, /expo-file-system\/legacy/);
});

test('a saját profil felületén jól látható QR-profilom gomb van', () => {
  const profile = read('./profile.tsx');
  assert.match(profile, /pathname: '\/profile-qr', params: \{ userId, username \}/);
  assert.match(profile, /qr-code-outline/);
  assert.match(profile, /tr\('QR-profilom'\)/);
});

test('a qrcode csomag a függőségek között van (tisztán JS, OTA-képes)', () => {
  const pkg = JSON.parse(read('./package.json'));
  assert.ok(pkg.dependencies.qrcode, 'a qrcode függőség szerepel');
  assert.match(pkg.dependencies.qrcode, /1\.5/);
});
