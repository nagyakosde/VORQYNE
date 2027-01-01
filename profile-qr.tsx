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
  QR_TOUCH_ZONES,
} from '@/components/ProfileQrCard';
import { buildProfileLink } from '@/lib/profileQr';

// QR-profil képernyő (Ákos kérése és javított sablonja, 2026-12-31):
// a saját profil felületén a „Megosztás" gomb ide visz (a külön
// QR-menügombot Ákos kérésére töröltük, ne legyen dupla).
// Ákos pontosítása (2027-01-01): a sablonkép MINDENT tartalmaz, a
// képernyőn ezért nincs semmilyen külön kezelőelem — se külön Vissza
// gomb, se élő ikonsor vagy gombok a kép alatt. A komplett, kitöltött
// sablonkép tölti ki a felületet, és a kép saját elemeire (bal felső
// Vissza, az ikonsor hat ikonja, MEGOSZTÁS, LINK MÁSOLÁSA) átlátszó
// érintési felületek kerülnek (QR_TOUCH_ZONES a ProfileQrCardból):
//   - Vissza: visszalépés;
//   - ikonok és MEGOSZTÁS: rendszer-megosztás a kész kártyaképpel
//     (a célapp a megosztólapon választható — közvetlen, képet is
//     átvivő app-útvonal ezekhez nincs, ezért a rendszer-megosztó az
//     irányadó);
//   - LINK MÁSOLÁSA: a profil egyedi deep linkje a vágólapra.
// A nyers profillink szövegként SEHOL nem jelenik meg a képernyőn
// (Ákos kérése): csak a QR tartalmaként és a másolás funkcióban él.
// A visszajelzések (másolva, hiba) ToastAndroid üzenetben jönnek,
// nem képernyőelemként.
// A kép exportja a kártya SVG-jéből készül PNG-be (react-native-svg
// toDataURL, natív modul nélkül), fájlba írva (expo-file-system legacy)
// kerül a megosztólapra; ha a képút bármely lépése nem elérhető, a
// megosztás szövegként megy a deep linkkel.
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

  const link = useMemo(() => buildProfileLink(Linking.createURL, userId), [userId]);
  const shareMessage = `Csatlakozz hozzám a VORQYNE-on: ${username}\n${link}`;
  // A komplett sablon (1080×1440) férjen el egészben a felületen.
  const cardWidth = Math.min(
    windowWidth,
    Math.floor((windowHeight * PROFILE_QR_CARD_WIDTH) / PROFILE_QR_CARD_HEIGHT),
  );
  const cardHeight = Math.round((cardWidth * PROFILE_QR_CARD_HEIGHT) / PROFILE_QR_CARD_WIDTH);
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
    return new Promise((resolve) => {
      const node = cardRef.current;
      if (!node || typeof node.toDataURL !== 'function') return resolve(null);
      try {
        node.toDataURL(
          (base64: string) => resolve(base64 || null),
          // Éles export: a komplett sablon arányában, 1080 px szélességgel.
          { width: PROFILE_QR_CARD_WIDTH, height: PROFILE_QR_CARD_HEIGHT },
        );
      } catch {
        resolve(null);
      }
    });
  }

  async function shareImage() {
    if (busy || !userId) return;
    setBusy(true);
    try {
      const base64 = await exportCardPng();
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

  async function copyLink() {
    if (!link) return;
    try {
      // Elsődlegesen az expo-clipboard (ha egy későbbi buildben elérhető),
      // egyébként a React Native magban lévő Clipboard — mindkettő
      // védelemmel, hogy hiányzó natív modulnál se omoljon össze.
      let copied = false;
      try {
        const EC: any = require('expo-clipboard');
        if (EC && typeof EC.setStringAsync === 'function') {
          await EC.setStringAsync(link);
          copied = true;
        }
      } catch {
        copied = false;
      }
      if (!copied) {
        const RN: any = require('react-native');
        if (RN.Clipboard && typeof RN.Clipboard.setString === 'function') {
          RN.Clipboard.setString(link);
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
              disabled={zone.action === 'share' && busy}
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
