import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  Image,
  useWindowDimensions,
} from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { C } from '@/lib/theme';
import { GlassCard } from '@/components/PremiumUI';
import { supabase } from './supabase';
import { formatProfileHandle } from '@/lib/profileName';
import ProfileQrCard from '@/components/ProfileQrCard';
import { buildProfileLink } from '@/lib/profileQr';

// QR-profil képernyő (Ákos kérése és javított sablonja, 2026-12-31):
// a saját profil felületén a „QR-profilom" gomb ide visz. A képernyő
// felépítése a javított sablon szerinti: felül a sablon-kép (valódi QR,
// valódi @név, valódi profilkép — a sablon helykitöltő felirata sosem
// jelenik meg, a név paraméter hiányában a profiles táblából töltődik),
// alatta működő megosztási lehetőségek:
//   - ikonsor (Messenger, Facebook, Instagram, TikTok, WhatsApp,
//     megosztás-nyíl): minden ikon a rendszer-megosztót nyitja a kész
//     képpel, ahol a felhasználó kiválasztja a célappot (közvetlen,
//     képet is átvivő app-útvonal ezekhez nincs, ezért a rendszer-
//     megosztó az irányadó);
//   - MEGOSZTÁS gomb: rendszer-megosztás a kész képpel;
//   - LINK MÁSOLÁSA gomb: a profil egyedi deep linkjét másolja a
//     vágólapra (vorqyne://creator-profile?userId=... — kifejezetten a
//     saját profilra mutat, nem az app általános linkje).
// A kép exportja a kártya SVG-jéből készül PNG-be (react-native-svg
// toDataURL, natív modul nélkül), fájlba írva (expo-file-system legacy)
// kerül a megosztólapra; ha a képút bármely lépése nem elérhető, a
// megosztás szövegként megy a deep linkkel.
// Az ikonsor a repó saját rétegelt ikonrendszerét használja (a fő
// képernyőkön csak ez engedélyezett): Messenger = send (papírrepülő),
// Facebook = a valódi logo-facebook modul, Instagram = camera,
// TikTok = music, WhatsApp = chatbubble, megosztás = share (a sablon
// görbe nyila). Alattuk felirat teszi egyértelművé, melyik appot jelölik.
const SHARE_APPS: Array<{
  key: string;
  label: string;
  icon: string;
  color: string;
}> = [
  { key: 'messenger', label: 'Messenger', icon: 'send', color: '#22D3EE' },
  { key: 'facebook', label: 'Facebook', icon: 'logo-facebook', color: '#60A5FA' },
  { key: 'instagram', label: 'Instagram', icon: 'camera', color: '#EC4899' },
  { key: 'tiktok', label: 'TikTok', icon: 'music', color: '#FAFCFE' },
  { key: 'whatsapp', label: 'WhatsApp', icon: 'chatbubble', color: '#22C55E' },
  { key: 'share', label: 'Megosztás', icon: 'share', color: '#F59E0B' },
];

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
  const { width: windowWidth } = useWindowDimensions();
  const cardRef = useRef<any>(null);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'manual'>('idle');

  const link = useMemo(() => buildProfileLink(Linking.createURL, userId), [userId]);
  const shareMessage = `Csatlakozz hozzám a VORQYNE-on: ${username}\n${link}`;
  const cardWidth = Math.min(windowWidth - 36, 360);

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

  function exportCardPng(): Promise<string | null> {
    return new Promise((resolve) => {
      const node = cardRef.current;
      if (!node || typeof node.toDataURL !== 'function') return resolve(null);
      try {
        node.toDataURL(
          (base64: string) => resolve(base64 || null),
          // Éles export: a sablon arányában, 1080 px szélességgel.
          { width: 1080, height: 1212 },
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
      setErrorText('A megosztás nem sikerült. Próbáld újra.');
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
      setCopyState(copied ? 'done' : 'manual');
    } catch {
      setCopyState('manual');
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
        ) : !username ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator color="#F59E0B" />
            <Text style={{ color: C.muted, marginTop: 12 }}>A profilod betöltése…</Text>
          </View>
        ) : (
          <>
            <Text style={{ color: C.muted, lineHeight: 21 }}>
              Ez a kód közvetlenül a profilodra visz: aki beolvassa, a te profilodat
              nyitja meg a VORQYNE-ban. Oszd meg a képet bárhol, külső appokban is.
            </Text>

            <View style={{ alignItems: 'center', marginTop: 20 }}>
              <ProfileQrCard
                ref={cardRef}
                userId={userId}
                username={username}
                avatarUrl={avatarUrl}
                isOwner={isOwner}
                width={cardWidth}
              />
            </View>

            {/* Ikonsor a sablon szerint: a célapp a rendszer-megosztóban választható */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginTop: 22,
                paddingHorizontal: 2,
              }}
            >
              {SHARE_APPS.map((app) => (
                <TouchableOpacity
                  key={app.key}
                  onPress={() => void shareImage()}
                  disabled={busy}
                  accessibilityRole="button"
                  accessibilityLabel={`Megosztás: ${app.label}`}
                  style={{ alignItems: 'center', width: 54 }}
                >
                  <View
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 25,
                      backgroundColor: C.panel,
                      borderWidth: 1,
                      borderColor: 'rgba(226,232,240,0.16)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name={app.icon} size={23} color={app.color} />
                  </View>
                  <Text style={{ color: C.muted, fontSize: 9.5, marginTop: 5 }} numberOfLines={1}>
                    {app.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* MEGOSZTÁS / LINK MÁSOLÁSA gombok a sablon szerint */}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                onPress={() => void shareImage()}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel="Megosztás"
                style={{ flex: 1, opacity: busy ? 0.6 : 1 }}
              >
                <LinearGradient
                  colors={['#22D3EE', '#9D4EDD', '#EC4899']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{ borderRadius: 15, padding: 1.6 }}
                >
                  <View
                    style={{
                      backgroundColor: '#0D1326',
                      borderRadius: 13.5,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      paddingVertical: 14,
                    }}
                  >
                    {busy ? (
                      <ActivityIndicator color="#FAFCFE" size="small" />
                    ) : (
                      <Ionicons name="share" size={19} color="#FAFCFE" />
                    )}
                    <Text style={{ color: '#FAFCFE', fontWeight: '900', fontSize: 14 }}>
                      MEGOSZTÁS
                    </Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => void copyLink()}
                accessibilityRole="button"
                accessibilityLabel="Link másolása"
                style={{ flex: 1 }}
              >
                <LinearGradient
                  colors={['#22D3EE', '#9D4EDD', '#EC4899']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{ borderRadius: 15, padding: 1.6 }}
                >
                  <View
                    style={{
                      backgroundColor: '#0D1326',
                      borderRadius: 13.5,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      paddingVertical: 14,
                    }}
                  >
                    <Ionicons
                      name={copyState === 'done' ? 'checkmark' : 'link'}
                      size={19}
                      color="#FAFCFE"
                    />
                    <Text style={{ color: '#FAFCFE', fontWeight: '900', fontSize: 14 }}>
                      LINK MÁSOLÁSA
                    </Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {copyState === 'done' && (
              <Text style={{ color: '#34D399', marginTop: 12, textAlign: 'center', fontSize: 13 }}>
                A profilod linkje a vágólapra másolva.
              </Text>
            )}
            {copyState === 'manual' && (
              <Text style={{ color: '#EFD69B', marginTop: 12, textAlign: 'center', fontSize: 13, lineHeight: 19 }}>
                A közvetlen másolás ezen a verzión nem érhető el — tartsd nyomva az alábbi
                linket, és másold ki kézzel.
              </Text>
            )}
            {!!errorText && (
              <Text style={{ color: '#EFD69B', marginTop: 12, textAlign: 'center' }}>
                {errorText}
              </Text>
            )}

            <Text
              selectable
              style={{ color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 14 }}
            >
              {link}
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
