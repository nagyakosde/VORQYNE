// QR-profil megosztás (Ákos kérése, 2026-12-31): minden felhasználónak
// legyen egyedi QR-kódja, ami kifejezetten a SAJÁT profiljára mutat —
// nem az app általános linkjére. A kód tartalma az app meglévő
// profil-útvonalának deep linkje (creator-profile?userId=...), ugyanazzal
// a Linking.createURL mechanizmussal építve, ahogy a LIVE-meghívó link
// is készül (live-studio.tsx). Beolvasva az expo-router közvetlenül az
// illető /creator-profile képernyőjét nyitja meg az adott userId-val.
//
// A QR-mátrixot a `qrcode` csomag (MIT, tisztán JS, natív modul nélkül)
// állítja elő, ezért a funkció OTA-val kimehet. A mátrix helyességét
// OpenCV dekódolással ellenőriztük: a beolvasott tartalom pontosan a
// profil-deep-link.
import QrCode from 'qrcode';

export const QR_ERROR_CORRECTION = 'M';
export const QR_QUIET_ZONE = 4;

// A deep link építése injektált createURL-lel történik, hogy a függvény
// node-tesztben is ellenőrizhető legyen; az appban az expo-linking
// Linking.createURL függvényét kapja.
export function buildProfileLink(createUrl, userId) {
  if (!userId) return '';
  return createUrl('creator-profile', { queryParams: { userId: String(userId) } });
}

// QR-mátrix a megadott szöveghez: { size, data } (data: size*size, 1 = sötét
// modul), hiba esetén null.
export function getQrMatrix(text) {
  if (!text) return null;
  try {
    const qr = QrCode.create(text, { errorCorrectionLevel: QR_ERROR_CORRECTION });
    if (!qr || !qr.modules || !qr.modules.data) return null;
    return { size: qr.modules.size, data: qr.modules.data };
  } catch {
    return null;
  }
}

// A sötét modulokból egyetlen SVG path készül (gyors renderelés és PNG
// export), a csendes zónával (quiet zone) együtt, modul-koordinátákban.
export function qrModulesToPath(size, data, quiet = QR_QUIET_ZONE) {
  let d = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[y * size + x]) d += `M${x + quiet} ${y + quiet}h1v1h-1z`;
    }
  }
  return d;
}

// A teljes rács mérete modulban, a csendes zónával együtt.
export function qrGridSize(size, quiet = QR_QUIET_ZONE) {
  return size + quiet * 2;
}
