import React, { useState } from 'react';
import { SafeAreaView, View, Text, Alert, TouchableOpacity, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard } from '@/components/PremiumUI';

const items = [
  { icon: 'videocam', title: 'Videó rögzítése', subtitle: 'Kamera', action: 'camera' },
  { icon: 'cloud-upload', title: 'Videó feltöltése', subtitle: 'Videó kiválasztása a galériából', action: 'video' },
  { icon: 'images', title: 'Fotó / Képgaléria', subtitle: 'Több kép kiválasztása', action: 'photos' },
  { icon: 'radio', title: 'LIVE indítása', subtitle: 'Élő közvetítés', action: 'live' },
  { icon: 'film', title: 'Videószerkesztő', subtitle: 'Vágás, effektek, zene', action: 'editor' },
  { icon: 'folder-open', title: 'Piszkozatok', subtitle: 'Mentett tartalmak', action: 'drafts' },
] as const;

export default function Create() {
  const [busy, setBusy] = useState(false);

  async function pickMedia(action: 'camera' | 'video' | 'photos') {
    if (busy) return;
    setBusy(true);
    try {
      let result: ImagePicker.ImagePickerResult;
      if (action === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Kameraengedély szükséges', 'A videó rögzítéséhez engedélyezd a kamera használatát.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({ mediaTypes: ['videos'], videoMaxDuration: 180, quality: 1 });
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Galériaengedély szükséges', 'A tartalom kiválasztásához engedélyezd a galéria elérését.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: action === 'video' ? ['videos'] : ['images'],
          allowsMultipleSelection: action === 'photos',
          quality: 1,
        });
      }
      if (!result.canceled && result.assets?.length) {
        const asset = result.assets[0];
        router.push({ pathname: '/publish', params: { assetUri: asset.uri, mediaType: asset.type || (action === 'photos' ? 'image' : 'video'), assetCount: String(result.assets.length) } });
      }
    } catch (error) {
      Alert.alert('Nem sikerült megnyitni', error instanceof Error ? error.message : 'Próbáld újra.');
    } finally {
      setBusy(false);
    }
  }

  function open(action: typeof items[number]['action']) {
    if (action === 'camera' || action === 'video' || action === 'photos') {
      void pickMedia(action);
      return;
    }
    const routes = { live: '/live', editor: '/video-editor', drafts: '/drafts' } as const;
    router.push(routes[action]);
  }

  return <SafeAreaView style={{ flex:  1, backgroundColor: C.bg }}>
    <Screen>
      <H title="Tartalom létrehozása" sub="Alkosd meg a következő VORQYNE-pillanatot." />
      {items.map((item, index) => (
        <TouchableOpacity key={item.action} activeOpacity={0.82} onPress={() => open(item.action)} disabled={busy} accessibilityRole="button" accessibilityLabel={item.title}>
          <GlassCard style={{ flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 10, borderColor: '#7650A8' }}>
            <View style={{ width: 58, height: 58, borderRadius: 18, backgroundColor: '#322051', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#8D5BE8' }}>
              <Ionicons name={item.icon as any} size={27} color={index === 3 ? C.live : C.purple} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.white, fontWeight: '900', fontSize: 16 }}>{item.title}</Text>
              <Text style={{ color: C.muted, fontSize: 13, marginTop: 5 }}>{item.subtitle}</Text>
            </View>
            {busy && index < 3 ? <ActivityIndicator color={C.purple} /> : <Ionicons name="chevron-forward" color={C.muted} size={22} />}
          </GlassCard>
        </TouchableOpacity>
      ))}
    </Screen>
  </SafeAreaView>;
}
