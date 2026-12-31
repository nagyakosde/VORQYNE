import React, { useMemo, useRef, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  useWindowDimensions,
} from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { C } from '@/lib/theme';
import { GlassCard } from '@/components/PremiumUI';
import ProfileQrCard, {
  PROFILE_QR_CARD_WIDTH,
  PROFILE_QR_CARD_HEIGHT,
} from '@/components/ProfileQrCard';
import { buildProfileLink } from '@/lib/profileQr';

// QR-profil képernyő (Ákos kérése, 2026-12-31): a saját profil felületén
// a „QR-profilom" gomb ide visz. A kártyán lévő QR-kód a felhasználó
// SAJÁT profiljának egyedi deep linkjét kódolja
// (vorqyne://creator-profile?userId=...), beolvasva közvetlenül az
// illető profilja nyílik meg — nem az app általános linkje.
//
// Megosztás: a „Kép megosztása" a kártya SVG-jéből PNG-képet készít
// (react-native-svg toDataURL, natív modul nélkül), fájlba írja
// (expo-file-system legacy, a telepített build része) és a rendszer
// megosztólapjára adja képként; ha bármelyik lépés nem elérhető, a
// megosztás szövegként megy a deep linkkel, hogy Androidon is minden
// külső app megkapja legalább a profil linkjét. A „Link megosztása"
// mindig a szöveges utat használja.
export default function ProfileQr() {
  const params = useLocalSearchParams<{ userId?: string; username?: string }>();
  const userId = params.userId ?? '';
  const username = params.username || '@felhasználó';
  const { width: windowWidth } = useWindowDimensions();
  const cardRef = useRef<any>(null);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');

  const link = useMemo(() => buildProfileLink(Linking.createURL, userId), [userId]);
  const shareMessage = `Csatlakozz hozzám a VORQYNE-on: ${username}\n${link}`;
  const cardWidth = Math.min(windowWidth - 36, 340);

  function exportCardPng(): Promise<string | null> {
    return new Promise((resolve) => {
      const node = cardRef.current;
      if (!node || typeof node.toDataURL !== 'function') return resolve(null);
      try {
        node.toDataURL(
          (base64: string) => resolve(base64 || null),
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
    setErrorText('');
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
      setErrorText('A megosztás nem sikerült. Próbáld a link megosztását.');
    } finally {
      setBusy(false);
    }
  }

  async function shareLink() {
    try {
      await Share.share({ title: 'VORQYNE QR-profilom', message: shareMessage });
    } catch {
      setErrorText('A megosztás nem sikerült.');
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18 }}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color="white" />
        </TouchableOpacity>
        <Text style={{ color: C.white, fontSize: 28, fontWeight: '900', marginVertical: 16 }}>
          QR-profilom
        </Text>

        {!userId ? (
          <GlassCard style={{ padding: 16 }}>
            <Text style={{ color: C.white, lineHeight: 21 }}>
              A QR-profilod csak bejelentkezve érhető el.
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/login')}
              style={{
                backgroundColor: '#F59E0B',
                borderRadius: 14,
                paddingVertical: 13,
                alignItems: 'center',
                marginTop: 16,
              }}
            >
              <Text style={{ color: '#121212', fontWeight: '900' }}>Bejelentkezés</Text>
            </TouchableOpacity>
          </GlassCard>
        ) : (
          <>
            <Text style={{ color: C.muted, lineHeight: 21 }}>
              Ez a kód közvetlenül a profilodra visz: aki beolvassa, a te profilodat
              nyitja meg a VORQYNE-ban. Oszd meg a képet bárhol, külső appokban is.
            </Text>

            <View style={{ alignItems: 'center', marginTop: 20 }}>
              <ProfileQrCard ref={cardRef} userId={userId} username={username} width={cardWidth} />
            </View>

            <Text
              selectable
              style={{ color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 14 }}
            >
              {link}
            </Text>

            {!!errorText && (
              <Text style={{ color: '#EFD69B', marginTop: 12, textAlign: 'center' }}>
                {errorText}
              </Text>
            )}

            <TouchableOpacity
              disabled={busy}
              onPress={() => void shareImage()}
              style={{
                backgroundColor: '#F59E0B',
                borderRadius: 16,
                padding: 16,
                alignItems: 'center',
                marginTop: 20,
                opacity: busy ? 0.6 : 1,
              }}
            >
              {busy ? (
                <ActivityIndicator color="#121212" />
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="image-outline" size={20} color="#121212" />
                  <Text style={{ color: '#121212', fontWeight: '900', fontSize: 16 }}>
                    Kép megosztása
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => void shareLink()}
              style={{
                backgroundColor: C.panel,
                borderRadius: 16,
                padding: 16,
                alignItems: 'center',
                marginTop: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="link-outline" size={20} color={C.white} />
                <Text style={{ color: C.white, fontWeight: '900', fontSize: 16 }}>
                  Link megosztása
                </Text>
              </View>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
