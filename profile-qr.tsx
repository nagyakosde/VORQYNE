import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  Image,
  ToastAndroid,
  useWindowDimensions,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { C } from '@/lib/theme';
import { supabase } from './supabase';
import { formatProfileHandle } from '@/lib/profileName';
import ProfileQrCard, {
  PROFILE_QR_CARD_WIDTH,
  PROFILE_QR_CARD_HEIGHT,
  PROFILE_QR_EXPORT_WIDTH,
  PROFILE_QR_EXPORT_HEIGHT,
  QR_TOUCH_ZONES,
} from '@/components/ProfileQrCard';
import { buildProfileLink, exportCardPngWithTimeout, profileWebShareUrl } from '@/lib/profileQr';
import { shareCardNatively } from '@/lib/nativeShare';

// Alkalmazásonkénti megosztási útvonalak (Ákos kérése, 2027-01-01):
// az ikonsor minden ikonja az adott alkalmazásban való megosztást
// célozza, ahol az ismerősök közül lehet választani. A WhatsApp az
// előre kitöltött üzenetet viszi (benne a webes profillinkkel).
// A Messenger és a Facebook megosztója csak http(s) linket fogad
// el: az app-sémás profillink a Messengernél „Hiba történt"
// üzenetet adott, a Facebooknál pedig nyers szövegként került egy
// új bejegyzés szerkesztőjébe (Ákos képernyővideóval bizonyította,
// 2027-01-01). A nyilvános webes profiloldal elkészültével (Ákos
// jóváhagyta, 2027-01-01: GitHub Pages, vorqyne-link — az oldal a
// nevet kiírja, a gombja deep linkkel nyitja a profilt az appban)
// a két app közvetlen megosztása visszakapcsolva: a Messenger a
// fb-messenger://share, a Facebook a sharer felületét nyitja,
// mindkettő a WEBES profillinkkel. Az Instagram és a TikTok
// továbbra sem ad nyilvános üzenet-deep-linket; azok az ikonok a
// natív célzott megosztást próbálják a kártyaképpel (lásd lent a
// shareNativeImage leírást), és csak annak hiányában esnek a
// rendszer-megosztóra, ahol célként választhatók.
type AppShareKind = 'messenger' | 'facebook' | 'instagram' | 'tiktok' | 'whatsapp';

function appShareUrl(kind: AppShareKind, webLink: string, shareMessage: string): string | null {
  switch (kind) {
    case 'whatsapp':
      // A WhatsApp névjegy-/csevegésválasztója, előre kitöltött szöveggel.
      return `whatsapp://send?text=${encodeURIComponent(shareMessage)}`;
    case 'messenger':
      // A Messenger megosztója a webes profillinket veszi át: a
      // címzettválasztó a saját felületén nyílik meg.
      if (!webLink) return null;
      return `fb-messenger://share?link=${encodeURIComponent(webLink)}`;
    case 'facebook':
      // A Facebook megosztófelülete (sharer) a webes profillinkkel.
      if (!webLink) return null;
      return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(webLink)}`;
    default:
      // Instagram, TikTok: nincs olyan nyilvános deep linkjük,
      // amely a profillinket hibátlanul átvenné — a rendszer-
      // megosztó a működő út.
      return null;
  }
}

// QR-profil képernyő (Ákos kérése és javított sablonja, 2026-12-31):
// a saját profil felületén a „Megosztás" gomb ide visz (a külön
// QR-menügombot Ákos kérésére töröltük, ne legyen dupla).
// Ákos pontosítása (2027-01-01): a sablonkép MINDENT tartalmaz, a
// képernyőn ezért nincs semmilyen külön kezelőelem — se külön Vissza
// gomb, se élő ikonsor vagy gombok a kép alatt. A komplett, kitöltött
// sablonkép a felület, és a kép saját elemeire (bal felső Vissza, az
// ikonsor hat ikonja, MEGOSZTÁS, LINK MÁSOLÁSA) átlátszó érintési
// felületek kerülnek (QR_TOUCH_ZONES a ProfileQrCardból).
// TELJES KÉPERNYŐ (Ákos, 2027-01-01): a kártya korábban fekete sávok
// között, középen ült, majd egy körben elmosott artwork-folytatás
// töltötte ki körülötte a felületet — Ákos szerint az sem volt jó
// („valami még mindig nem jó"). A végleges megoldás: maga a sablon
// készült el MAGAS, telefonarányú változatban (1536×3328, 9:19,5 —
// lásd QrTemplateImage): az űr/csíkháló-háttér a kép saját anyagával
// hosszabbodott meg az elemcsoportok között, minden eredeti elem
// változatlanul. A képernyőn ez a magas sablon tölti ki PONTOSAN a
// teljes felületet: nincs fekete sáv, nincs elmosott sáv, semmi nem
// lóg túl felül vagy alul, és a sablon tartalma (feliratok, QR,
// ikonsor, gombok) vágás és torzítás nélkül marad egészben.
// KÜLSŐ APPOK (Ákos, 2027-01-01; javítások ugyanaznap, Ákos
// képernyővideója és jóváhagyása alapján): az ikonsor ikonjai az
// adott alkalmazásban való megosztást célozzák. A megosztott link
// a nyilvános WEBES profillink (lib/profileQr: profileWebShareUrl
// — a GitHub Pages-en futó profiloldal, amely a nevet kiírja, és
// a gombja deep linkkel nyitja a profilt az appban), mert a
// Messenger és a Facebook megosztója csak http(s) linket fogad el:
//   - WhatsApp: whatsapp://send — a WhatsApp névjegyválasztója,
//     előre kitöltött szöveggel és a webes profillinkkel
//     (bizonyítottan működik);
//   - Messenger: fb-messenger://share a webes profillinkkel — a
//     Messenger saját címzettválasztója nyílik meg. (Az app-sémás
//     deep linkkel korábban „Hiba történt" üzenetet adott, ezért
//     megy most a webes linkkel.);
//   - Facebook: a sharer felület a webes profillinkkel — a
//     Facebook saját megosztója nyílik meg. (A deep link korábban
//     nyers szövegként került egy új bejegyzés szerkesztőjébe.);
//   - Instagram és TikTok: ezekhez az appok nem adnak nyilvános,
//     linket/képet átvivő üzenet-deep-linket, ezért az ikon a
//     rendszer-megosztót nyitja a kész kártyaképpel (ott az adott app
//     célként választható) — ez a tartalék út minden appnál él, ha az
//     alkalmazás nincs telepítve vagy a deep link nem nyílik meg.
//     NATÍV MEGOSZTÓ ELŐKÉSZÍTÉS (feature/native-share ág,
//     2027-01-01): az új, natív modulokat is tartalmazó buildben ez
//     a két ikon előbb közvetlenül a célalkalmazásnak adja át a
//     kártyaképet (Instagram: react-native-share shareSingle;
//     TikTok: saját VorqyneTargetedShare modul — lásd
//     lib/nativeShare), és csak a natív út hiányában vagy hibájánál
//     esik vissza a rendszer-megosztóra. A natív modulok nélküli
//     (jelenlegi OTA) buildben a viselkedés változatlan.
//   - a megosztás-nyíl ikon és a MEGOSZTÁS gomb: rendszer-megosztás a
//     kész kártyaképpel;
//   - LINK MÁSOLÁSA: a profil webes linkje a vágólapra (mindenhol
//     használható; a QR-kód tartalma továbbra is a deep link);
//   - Vissza: visszalépés.
// A nyers profillink szövegként SEHOL nem jelenik meg a képernyőn
// (Ákos kérése): a deep link csak a QR tartalmaként él, a webes
// link pedig csak a megosztásokban és a másolás funkcióban.
// A visszajelzések (másolva, hiba) ToastAndroid üzenetben jönnek,
// nem képernyőelemként.
// A kép exportja a kártya SVG-jéből készül PNG-be (react-native-svg
// toDataURL, natív modul nélkül), a sablon EREDETI felbontásán
// (1536×3328 — Ákos kérése: ne legyen pixeles), fájlba írva
// (expo-file-system legacy) kerül a megosztólapra; ha a képút bármely
// lépése nem elérhető, a megosztás szövegként megy a webes linkkel.
// EXPORT-IDŐKORLÁT (javítás, 2027-01-01, Ákos hibajelzése alapján):
// a toDataURL visszahívása a készüléken elakadhat; időkorlát nélkül
// a megosztás busy zára örökre bent ragadt, és a négy app-ikon
// (Messenger, Facebook, Instagram, TikTok) meg a MEGOSZTÁS gomb
// minden további koppintása némán eldobódott — csak a közvetlen
// úton járó WhatsApp és a másolás működött. Az export ezért 6 mp-es
// időkorláttal fut (lib/profileQr: exportCardPngWithTimeout), a
// sikertelen exportot pedig a képernyő a munkamenetre megjegyzi, és
// a további megosztásoknál egyből a szöveges utat használja.
export default function ProfileQr() {
  const params = useLocalSearchParams<{
    userId?: string;
    username?: string;
    avatarUrl?: string;
    owner?: string;
  }>();
  const userId = params.userId ?? '';
  const [fetched, setFetched] = useState<{
    username: string;
    avatarUrl: string | null;
    isOwner: boolean;
  } | null>(null);
  const username = params.username || fetched?.username || '';
  const avatarUrl = params.avatarUrl || fetched?.avatarUrl || null;
  const isOwner = params.owner === '1' || !!fetched?.isOwner;
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const cardRef = useRef<any>(null);
  const [busy, setBusy] = useState(false);
  // Ha a kártyaexport egyszer elakad (időkorlát) vagy hibázik, a
  // képernyő az adott munkamenetben megjegyzi, és a további
  // megosztásoknál kihagyja az exportot — egyből a szöveges
  // megosztás jön, nem kell minden koppintásnál újra kivárni az
  // időkorlátot. A képernyő újranyitásakor (új munkamenet) az
  // export újra megpróbálható.
  const cardExportBrokenRef = useRef(false);

  const link = useMemo(() => buildProfileLink(Linking.createURL, userId), [userId]);
  // A külső megosztások és a másolás linkje a nyilvános webes
  // profillink (a Messenger/Facebook csak http(s) linket fogad el);
  // a QR-kód tartalma továbbra is a fenti deep link.
  const webLink = useMemo(() => profileWebShareUrl(userId, username), [userId, username]);
  const shareMessage = `Csatlakozz hozzám a VORQYNE-on: ${username}\n${webLink}`;
  // A komplett, MAGAS sablon (1080×2340) pontosan töltse ki a teljes
  // felületet: a méretezés a képernyő szélességéhez ÉS magasságához
  // is igazodik (cover) — a telefonarányú sablon az S23 képernyőjén
  // pontosan, túlnyúlás és sávok nélkül fér el.
  const cardScale = Math.max(
    windowWidth / PROFILE_QR_CARD_WIDTH,
    windowHeight / PROFILE_QR_CARD_HEIGHT,
  );
  const cardWidth = Math.ceil(PROFILE_QR_CARD_WIDTH * cardScale);
  const cardHeight = Math.ceil(PROFILE_QR_CARD_HEIGHT * cardScale);
  const zoneScale = cardWidth / PROFILE_QR_CARD_WIDTH;

  // Ha a navigációs paraméterekből hiányzik a valódi @név vagy a
  // profilkép, a profiles táblából töltjük be — a sablon helykitöltő
  // szövege így sosem jelenhet meg.
  useEffect(() => {
    if (!userId || (params.username && params.avatarUrl)) return;
    let alive = true;
    void supabase
      .from('profiles')
      .select('username,display_name,avatar_url,role')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive || !data) return;
        setFetched({
          username: formatProfileHandle(data),
          avatarUrl: data.role === 'owner' ? null : data.avatar_url || null,
          isOwner: data.role === 'owner',
        });
      });
    return () => {
      alive = false;
    };
  }, [userId, params.username, params.avatarUrl]);

  // A profilképet előre betöltjük, hogy a kártya SVG-exportjában (a
  // megosztott PNG-ben) is élesen benne legyen, ne utólag töltődjön.
  useEffect(() => {
    if (avatarUrl) void Image.prefetch(avatarUrl).catch(() => undefined);
  }, [avatarUrl]);

  function toast(message: string, long = false) {
    try {
      ToastAndroid.show(message, long ? ToastAndroid.LONG : ToastAndroid.SHORT);
    } catch {
      // A visszajelzés csak kiegészítő; ha a Toast nem elérhető, a
      // funkció attól még lefutott.
    }
  }

  function exportCardPng(): Promise<string | null> {
    // Időkorlátos export (lib/profileQr, 6 mp): a toDataURL
    // visszahívása a készüléken elakadhat, és időkorlát nélkül a
    // Promise sosem oldódna fel — a busy zár örökre bent ragadna,
    // és minden további megosztás-koppintás némán eldobódna (Ákos
    // hibajelzése, 2027-01-01). Az időkorlát után null a
    // visszatérés, és a megosztás a szöveges úton folytatódik.
    return exportCardPngWithTimeout(cardRef.current, {
      // Éles export: a sablon EREDETI felbontásán (1536×3328),
      // lebutítás nélkül — a kép így nagyban sem pixeles.
      width: PROFILE_QR_EXPORT_WIDTH, height: PROFILE_QR_EXPORT_HEIGHT,
    });
  }

  async function shareImage() {
    if (busy || !userId) return;
    setBusy(true);
    try {
      // Az export időkorlátos, ezért ez a várakozás mindig véget ér,
      // és a finally ágban a busy zár minden úton visszaáll. Ha az
      // export egyszer már megbukott ebben a munkamenetben, ki is
      // hagyjuk: egyből a szöveges megosztás jön.
      let base64: string | null = null;
      if (!cardExportBrokenRef.current) {
        base64 = await exportCardPng();
        if (!base64) cardExportBrokenRef.current = true;
      }
      let fileUri: string | undefined;
      if (base64) {
        try {
          // Az expo-file-system a telepített build része (az
          // expo-image-picker függősége); a legacy felület az átmeneti
          // (cache) könyvtárba írja a PNG-t a képként megosztáshoz.
          const FS: any = require('expo-file-system/legacy');
          const baseDir: string | null = FS.cacheDirectory || FS.documentDirectory;
          if (baseDir) {
            const target = `${baseDir}vorqyne-qr-profil.png`;
            await FS.writeAsStringAsync(target, base64, { encoding: 'base64' });
            fileUri = target;
          }
        } catch {
          fileUri = undefined;
        }
      }
      await Share.share(
        fileUri
          ? { title: 'VORQYNE QR-profilom', message: shareMessage, url: fileUri }
          : { title: 'VORQYNE QR-profilom', message: shareMessage },
      );
    } catch {
      toast('A megosztás nem sikerült. Próbáld újra.', true);
    } finally {
      setBusy(false);
    }
  }

  // Natív célzott megosztás (Ákos kérése, 2027-01-01): az
  // Instagram és a TikTok ikonja a kártya exportált PNG-képét
  // közvetlenül a célalkalmazásnak adja át (lib/nativeShare) —
  // Instagramnál a react-native-share shareSingle hívásával,
  // TikToknál a saját VorqyneTargetedShare natív modullal —, ha a
  // futó build tartalmazza a natív modulokat. A képforrás ugyanaz
  // az időkorlátos SVG-export, mint a rendszer-megosztónál; ha az
  // export nem ad képet, a natív út szóba sem jön (a sikertelen
  // exportot a munkamenet itt is megjegyzi). OTA-only környezetben
  // (natív modulok nélküli buildben) a lib/nativeShare hamissal
  // tér vissza, és a hívó a megszokott rendszer-megosztóra esik —
  // ott a viselkedés változatlan.
  async function shareNativeImage(kind: 'instagram' | 'tiktok'): Promise<boolean> {
    if (cardExportBrokenRef.current) return false;
    setBusy(true);
    try {
      const base64 = await exportCardPng();
      if (!base64) {
        cardExportBrokenRef.current = true;
        return false;
      }
      return await shareCardNatively(kind, base64);
    } catch {
      return false;
    } finally {
      setBusy(false);
    }
  }

  // Az ikonsor alkalmazás-ikonjai közül a WhatsApp, a Messenger és
  // a Facebook közvetlen úton nyílik a saját felületére (a Messenger
  // és a Facebook a WEBES profillinkkel — lásd a KÜLSŐ APPOK
  // leírást a fájl tetején). Az Instagram és a TikTok ikonja előbb a
  // natív célzott megosztást próbálja (shareNativeImage), és csak
  // annak hiányában vagy hibájánál esik a rendszer-megosztóra. Ha
  // egy app nincs telepítve és a közvetlen megnyitás hibát ad,
  // tartalékként szintén a rendszer-megosztó jön.
  async function openAppShare(kind: AppShareKind) {
    if (busy || !userId) return;
    const url = appShareUrl(kind, webLink, shareMessage);
    if (url) {
      try {
        await Linking.openURL(url);
        return;
      } catch {
        // Az app nem érhető el ezen az úton — tartalék megosztás.
      }
    }
    if (kind === 'instagram' || kind === 'tiktok') {
      const handed = await shareNativeImage(kind);
      if (handed) return;
    }
    void shareImage();
  }

  async function copyLink() {
    if (!webLink) return;
    try {
      // Elsődlegesen az expo-clipboard (ha egy későbbi buildben elérhető),
      // egyébként a React Native magban lévő Clipboard — mindkettő
      // védelemmel, hogy hiányzó natív modulnál se omoljon össze.
      // A másolt link a WEBES profillink: mindenhol megnyitható, és
      // az oldal gombja az appban nyitja a profilt. (A QR-kód
      // tartalma ettől függetlenül a deep link marad.)
      let copied = false;
      try {
        const EC: any = require('expo-clipboard');
        if (EC && typeof EC.setStringAsync === 'function') {
          await EC.setStringAsync(webLink);
          copied = true;
        }
      } catch {
        copied = false;
      }
      if (!copied) {
        const RN: any = require('react-native');
        if (RN.Clipboard && typeof RN.Clipboard.setString === 'function') {
          RN.Clipboard.setString(webLink);
          copied = true;
        }
      }
      // A link szövegként nem jelenik meg a képernyőn; a visszajelzés
      // csak Toast üzenet.
      toast(
        copied
          ? 'A profilod linkje a vágólapra másolva.'
          : 'A közvetlen másolás ezen a verzión nem érhető el.',
        !copied,
      );
    } catch {
      toast('A közvetlen másolás ezen a verzión nem érhető el.', true);
    }
  }

  function onZone(action: string) {
    if (action === 'back') {
      router.back();
    } else if (action === 'copy') {
      void copyLink();
    } else if (
      action === 'messenger' ||
      action === 'facebook' ||
      action === 'instagram' ||
      action === 'tiktok' ||
      action === 'whatsapp'
    ) {
      void openAppShare(action);
    } else {
      void shareImage();
    }
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#070B19',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* A felület maga a komplett, magas sablon: külön háttér nincs
          (sem fekete, sem elmosott sáv) — a kártya pontosan kitölti
          a képernyőt. */}
      {!userId ? (
        <TouchableOpacity
          onPress={() => router.push('/login')}
          accessibilityRole="button"
          accessibilityLabel="Bejelentkezés"
          style={{ padding: 24 }}
        >
          <Text style={{ color: C.white, lineHeight: 21, textAlign: 'center' }}>
            A QR-profilod csak bejelentkezve érhető el. Koppints a bejelentkezéshez.
          </Text>
        </TouchableOpacity>
      ) : !username ? (
        <View style={{ alignItems: 'center' }}>
          <ActivityIndicator color="#F59E0B" />
          <Text style={{ color: C.muted, marginTop: 12 }}>A profilod betöltése…</Text>
        </View>
      ) : (
        <View style={{ width: cardWidth, height: cardHeight }}>
          <ProfileQrCard
            ref={cardRef}
            userId={userId}
            username={username}
            avatarUrl={avatarUrl}
            isOwner={isOwner}
            width={cardWidth}
          />
          {/* Átlátszó érintési felületek a sablon saját elemei fölött —
              külön kezelőelem nincs a képernyőn. */}
          {QR_TOUCH_ZONES.map((zone) => (
            <TouchableOpacity
              key={zone.key}
              onPress={() => onZone(zone.action)}
              disabled={busy && zone.action !== 'back' && zone.action !== 'copy'}
              accessibilityRole="button"
              accessibilityLabel={zone.label}
              style={{
                position: 'absolute',
                left: zone.x * zoneScale,
                top: zone.y * zoneScale,
                width: zone.w * zoneScale,
                height: zone.h * zoneScale,
              }}
            />
          ))}
          {busy && (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                right: 14,
                top: 14,
                backgroundColor: 'rgba(7,11,25,0.55)',
                borderRadius: 16,
                padding: 6,
              }}
            >
              <ActivityIndicator color="#FAFCFE" size="small" />
            </View>
          )}
        </View>
      )}
    </View>
  );
}
