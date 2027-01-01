// Natív, célzott megosztás a QR-profil kártyaképéhez (előkészítő ág:
// feature/native-share; Ákos kérése, 2027-01-01 — „Készítsd elő az új
// verziót a natív megosztóval").
//
// Háttér: az Instagram és a TikTok nem ad nyilvános, linket átvivő
// üzenet-deep-linket, ezért a QR-profil ikonsorában ez a két ikon
// eddig a rendszer-megosztóra esett. Más appok a közvetlen küldést
// beépített natív megosztóval oldják meg; ez a modul azt a réteget
// adja a VORQYNE-hoz:
//
//   - Instagram: a react-native-share könyvtár shareSingle hívása
//     (Social.INSTAGRAM). A könyvtár natív oldala célzott
//     ACTION_SEND intentet épít a com.instagram.android csomagra,
//     a kártya PNG-képével (FileProvider content URI + olvasási
//     engedély) — az Instagram saját szerkesztője nyílik meg a
//     képpel. A könyvtár forrásában ellenőrizve (12.3.1,
//     InstagramShare.java).
//   - TikTok: a react-native-share a TikTokot EGYÁLTALÁN nem
//     támogatja (a Social felsorolásban és a natív oldalon sincs
//     TikTok; ismeretlen social értékre a natív oldal kivételt dob).
//     A célzott út ezért a saját, kisméretű helyi natív modulunk
//     (modules/vorqyne-targeted-share, VorqyneTargetedShare), amely
//     ugyanazt a célzott ACTION_SEND intentet indítja a TikTok
//     csomagjára a kártyaképpel. A TikTok a képküldést a saját
//     feltöltési felületével fogadja.
//
// MINDKÉT út csak az új, natív modult is tartalmazó buildben él.
// OTA-only környezetben (Expo Go, vagy a jelenlegi 0.4.15-ös build,
// amelybe a natív modulok még nincsenek belefordítva) a betöltés
// védetten elbukik, és a hívó a rendszer-megosztóra esik vissza —
// a JS-oldal sosem omolhat össze a hiányzó natív modul miatt.
// Ezért a natív csomagok betöltése sosem történhet modul-szinten:
// a react-native-share már importáláskor natív modult kényszerít ki
// (TurboModuleRegistry.getEnforcing), hiányában az import dobna.

export const INSTAGRAM_PACKAGE = 'com.instagram.android';

// A TikTok csomagnevei: a globális TikTok a com.zhiliaoapp.musically,
// egyes régiókban a com.ss.android.ugc.trill. A sorrend a próbálkozási
// sorrend: amelyik telepítve van, az kapja a megosztást.
export const TIKTOK_PACKAGES = ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill'];

// Tiszta döntési segéd (node-tesztben ellenőrizhető): az ikonfajta és
// az elérhető natív képességek alapján megmondja, melyik úton menjen
// a megosztás. Kép nélkül (sikertelen kártyaexport) mindig a
// rendszer-megosztó a válasz, ahol a szöveges tartalom megy át.
export function nativeShareRoute(kind, caps) {
  if (!caps || !caps.hasImage) return 'system';
  if (kind === 'instagram') return caps.rnShare ? 'instagram-single' : 'system';
  if (kind === 'tiktok') return caps.targeted ? 'tiktok-targeted' : 'system';
  return 'system';
}

// A react-native-share Instagram-megosztásának beállításai: a
// kártyaexport nyers base64 PNG-je data URI-ként, pontos MIME-val.
// (A könyvtár natív oldala a data URI-t saját gyorsítótár-fájlba
// írja, és onnan adja át az Instagramnak.)
export function buildInstagramShareOptions(base64) {
  return {
    social: 'instagram',
    url: `data:image/png;base64,${base64}`,
    type: 'image/png',
  };
}

// A react-native-share védett, lusta betöltése. Sikeres require
// esetén a natív RNShare modul is jelen van (a csomag a betöltéskor
// kényszeríti ki, hiányában a require dob — azt itt elkapjuk, és a
// visszatérés null: a natív út nem elérhető).
function loadReactNativeShare() {
  try {
    if (typeof require !== 'function') return null;
    const mod = require('react-native-share');
    const Share = (mod && mod.default) || mod;
    if (!Share || typeof Share.shareSingle !== 'function') return null;
    return Share;
  } catch {
    return null;
  }
}

// A saját VorqyneTargetedShare helyi natív modul védett betöltése
// (expo-modules-core requireOptionalNativeModule: hiányzó modulnál
// null-t ad, nem dob).
function loadTargetedShareModule() {
  try {
    if (typeof require !== 'function') return null;
    const core = require('expo-modules-core');
    if (!core || typeof core.requireOptionalNativeModule !== 'function') return null;
    const m = core.requireOptionalNativeModule('VorqyneTargetedShare');
    if (!m || typeof m.shareImageToPackage !== 'function') return null;
    return m;
  } catch {
    return null;
  }
}

// A kártyakép célzott átadása az Instagramnak vagy a TikToknak.
// Igazzal tér vissza, ha a célalkalmazás átvette a képet; minden más
// esetben (nincs natív modul, nincs telepítve a célapp, natív hiba)
// hamis — a hívó ilyenkor a rendszer-megosztóra esik vissza.
// A függvény sosem dob: a megosztási folyamat nem omolhat össze
// miatta.
export async function shareCardNatively(kind, base64) {
  if (!base64) return false;
  const rnShare = kind === 'instagram' ? loadReactNativeShare() : null;
  const targeted = kind === 'tiktok' ? loadTargetedShareModule() : null;
  const route = nativeShareRoute(kind, {
    rnShare: !!rnShare,
    targeted: !!targeted,
    hasImage: true,
  });
  try {
    if (route === 'instagram-single' && rnShare) {
      await rnShare.shareSingle(buildInstagramShareOptions(base64));
      return true;
    }
    if (route === 'tiktok-targeted' && targeted) {
      // A TikTok-régiók csomagneve eltérhet: sorban próbáljuk,
      // amelyiknél a natív hívás sikerül, azé a megosztás.
      for (const pkg of TIKTOK_PACKAGES) {
        try {
          await targeted.shareImageToPackage(base64, pkg, 'image/png');
          return true;
        } catch {
          // A csomag nincs telepítve vagy nem fogadta az intentet —
          // jöhet a következő csomagnév, végül a tartalék út.
        }
      }
      return false;
    }
  } catch {
    return false;
  }
  return false;
}
