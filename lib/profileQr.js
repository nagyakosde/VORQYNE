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

// A profil nyilvános WEBES megosztólinkje (Ákos jóváhagyása,
// 2027-01-01): a Messenger és a Facebook megosztója csak http(s)
// linket fogad el — az app-sémás deep linkkel a Messenger „Hiba
// történt" üzenetet adott, a Facebook pedig nyers szövegként tette
// egy bejegyzés szerkesztőjébe (Ákos képernyővideója, 2027-01-01).
// A megosztások ezért ezt a webes címet viszik: a GitHub Pages-en
// futó, sötét VORQYNE profiloldal (vorqyne-link repó), amely a
// nevet kiírja, és a gombja a fenti deep linkkel nyitja meg a
// profilt az appban. A cím a felhasználó saját, sosem változó
// fiókazonosítóját (u) és a @ nélküli felhasználónevét (n) viszi.
// A QR-kód tartalma továbbra is a deep link marad (az az appban
// olvasható be), ez a link a KÜLSŐ megosztásoké és a másolásé.
export function profileWebShareUrl(userId, username) {
  if (!userId) return '';
  const name = String(username ?? '').replace(/^@/, '');
  return `https://nagyakosde.github.io/vorqyne-link/?u=${encodeURIComponent(String(userId))}&n=${encodeURIComponent(name)}`;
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

// A kártya SVG-exportjának (react-native-svg toDataURL) időkorlátja.
// A natív oldali export visszahívása a készüléken ELAKADHAT: ha a
// callback sosem érkezik meg, a rá épülő Promise sosem oldódna fel,
// és a megosztás „busy" zára örökre bent ragadna — minden további
// koppintás némán eldobódna (Ákos hibajelzése, 2027-01-01: a
// Messenger/Facebook/Instagram/TikTok ikonokra kattintva nem
// történt semmi, csak a közvetlen úton járó WhatsApp és a másolás
// működött). Az időkorlátos segéd ezért timeoutMs után null-lal tér
// vissza: a megosztás a szöveges úton folytatódik, a hívó képernyő
// pedig az exportot az adott munkamenetre hibásnak jelölheti, hogy
// a következő megosztásoknál ne kelljen újra kivárni az időkorlátot.
export const CARD_EXPORT_TIMEOUT_MS = 6000;

// Időkorlátos kártyaexport: a node toDataURL callbackjét Promise-szá
// alakítja, de legkésőbb timeoutMs múlva null-lal oldódik fel.
// Sikeres callback esetén az időzítő törlődik; a későn érkező
// callbackot a settled-zár figyelmen kívül hagyja. Hiányzó node
// vagy toDataURL, kivétel és üres eredmény esetén szintén null a
// visszatérés — a Promise tehát MINDEN úton feloldódik.
export function exportCardPngWithTimeout(node, exportOptions, timeoutMs = CARD_EXPORT_TIMEOUT_MS) {
  return new Promise((resolve) => {
    if (!node || typeof node.toDataURL !== 'function') {
      resolve(null);
      return;
    }
    let settled = false;
    let timer = null;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      if (timer !== null) clearTimeout(timer);
      resolve(value || null);
    };
    timer = setTimeout(() => finish(null), timeoutMs);
    try {
      node.toDataURL((base64) => finish(base64), exportOptions);
    } catch {
      finish(null);
    }
  });
}
