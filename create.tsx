import React, { useState } from 'react';
import { SafeAreaView, View, Text, Alert, TouchableOpacity, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { C } from '@/lib/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/PremiumUI';
import { PrimaryNav } from '@/components/PrimaryNav';
import { useAppTheme } from '@/lib/appTheme';
import { useT, type TKey, useTr} from '@/lib/i18n/translations';

const items = [
  { icon: 'videocam', titleKey: 'recordVideo', subtitle: 'Kamera', action: 'camera' },
  { icon: 'cloud-upload', titleKey: 'uploadVideo', subtitle: 'Videó kiválasztása a galériából', action: 'video' },
  { icon: 'images', titleKey: 'photoGallery', subtitle: 'Több kép kiválasztása', action: 'photos' },
  { icon: 'radio', titleKey: 'startLive', subtitle: 'Élő közvetítés', action: 'live' },
  { icon: 'film', titleKey: 'videoEditor', subtitle: 'Vágás, effektek, zene', action: 'editor' },
  { icon: 'folder-open', titleKey: 'drafts', subtitle: 'Mentett tartalmak', action: 'drafts' },
] as const;

export default function Create() {
  useAppTheme();
  const t=useT(); const tr=useTr();
  const [busy, setBusy] = useState(false);

  async function pickMedia(action: 'camera' | 'video' | 'photos') {
    if (busy) return;
    setBusy(true);
    try {
      let result: ImagePicker.ImagePickerResult;
      if (action === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Kameraengedély szükséges', tr("A videó rögzítéséhez engedélyezd a kamera használatát."));
          return;
        }
        result = await ImagePicker.launchCameraAsync({ mediaTypes: ['videos'], videoMaxDuration: 180, quality: 1 });
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Galériaengedély szükséges', tr("A tartalom kiválasztásához engedélyezd a galéria elérését."));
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
      Alert.alert('Nem sikerült megnyitni', error instanceof Error ? error.message : tr("Próbáld újra."));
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

  const cards = items.filter(item => item.action !== 'live' && item.action !== 'drafts');
  const drafts = items.find(item => item.action === 'drafts')!;
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 10, marginBottom: 18 }}>
        <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tr('Vissza')} style={{ flexDirection: 'row', alignItems: 'center', width: 86 }}>
          <Ionicons name="chevron-back" size={24} color="#FAFCFE" />
          <Text style={{ color: '#FAFCFE', fontSize: 15 }}>{tr('Vissza')}</Text>
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FAFCFE', fontSize: 20, fontWeight: '900' }}>{t('createContent')}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#B9C2DC', fontSize: 12.5, marginTop: 3 }}>{tr("A következő pillanatod itt kezdődik.")}</Text>
        </View>
        <View style={{ width: 86 }} />
      </View>

      <View style={{ borderRadius: 18, borderWidth: 1, borderColor: 'rgba(157,77,221,0.65)', backgroundColor: 'rgba(13,19,38,0.72)', padding: 16, marginBottom: 20, shadowColor: '#22D3EE', shadowOpacity: 0.35, shadowRadius: 16, elevation: 7 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="radio-outline" size={42} color="#22D3EE" style={{ position: 'absolute', left: -3 }} /><Ionicons name="radio-outline" size={42} color="#EC4899" style={{ position: 'absolute', right: -3, opacity: 0.85 }} /><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#9D4EDD' }} /></View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <LinearGradient colors={['#22D3EE', '#9D4EDD', '#EC4899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4 }}>
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>VORQYNE LIVE</Text>
              </LinearGradient>
              <Text style={{ color: '#FAFCFE', fontSize: 16, fontWeight: '800' }}>• {tr('Indíts élő adást')}</Text>
            </View>
            <Text style={{ color: '#B9C2DC', fontSize: 12.5, marginTop: 6 }}>{tr("Kapcsolódj a közösségedhez valós időben.")}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={() => open('live')} activeOpacity={0.88} disabled={busy} accessibilityRole="button" accessibilityLabel={t('startLive')} style={{ marginTop: 16, borderRadius: 12, overflow: 'hidden', shadowColor: '#F59E0B', shadowOpacity: 0.55, shadowRadius: 16, elevation: 8 }}>
          <LinearGradient colors={['#22D3EE', '#9D4EDD', '#EC4899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ minHeight: 52, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800' }}>{tr('Élő adás indítása')}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <Text style={{ color: '#B9C2DC', fontSize: 12, fontWeight: '800', letterSpacing: 0.6, marginBottom: 12 }}>{tr('TARTALOM LÉTREHOZÁSA • VÁLASSZ FORMÁTUMOT')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {cards.map(item => (
          <TouchableOpacity key={item.action} activeOpacity={0.84} onPress={() => open(item.action)} disabled={busy} accessibilityRole="button" accessibilityLabel={t(item.titleKey as TKey)}
            style={{ width: '48.4%', minHeight: 142, marginBottom: 12, padding: 14, borderRadius: 18, backgroundColor: 'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: item.action === 'video' || item.action === 'editor' ? 'rgba(34,211,238,0.35)' : 'rgba(157,77,221,0.45)', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={(item.icon === 'videocam' ? 'videocam-outline' : item.icon === 'cloud-upload' ? 'cloud-upload-outline' : item.icon === 'images' ? 'image-outline' : 'cut-outline') as any} size={27} color="#FAFCFE" />
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FAFCFE', fontWeight: '800', fontSize: 15, marginTop: 12, textAlign: 'center' }}>{t(item.titleKey as TKey)}</Text>
            <Text style={{ color: '#B9C2DC', fontSize: 11.5, lineHeight: 16, marginTop: 4, textAlign: 'center' }}>{item.action === 'camera' ? tr('Kamera • effektek') : tr(item.subtitle)}</Text>
            {busy && <ActivityIndicator color="#F59E0B" style={{ position: 'absolute', top: 12, right: 12 }} />}
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity onPress={() => open('drafts')} activeOpacity={0.84} accessibilityRole="button" accessibilityLabel={t(drafts.titleKey as TKey)} style={{ minHeight: 76, borderRadius: 18, backgroundColor: 'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: 'rgba(157,77,221,0.4)', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 14, marginBottom: 16 }}>
        <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="document-outline" size={27} color="#FAFCFE" />
        </View>
        <View>
          <Text style={{ color: '#FAFCFE', fontSize: 16, fontWeight: '800' }}>{t(drafts.titleKey as TKey)}</Text>
          <Text style={{ color: '#B9C2DC', fontSize: 12, marginTop: 3 }}>{tr(drafts.subtitle)}</Text>
        </View>
      </TouchableOpacity>
      <Text style={{ color: '#B9C2DC', fontSize: 12, lineHeight: 18, textAlign: 'center', paddingHorizontal: 12 }}>{tr("A feltöltött tartalmak közzététele előtt még szerkesztheted a leírást és a láthatóságot.")}</Text>
    </Screen>
    <PrimaryNav />
  </SafeAreaView>;
}
