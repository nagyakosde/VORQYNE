import React, { useState } from 'react';
import { SafeAreaView, View, Text, Alert, TouchableOpacity, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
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

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <Screen>
      <View style={{ paddingTop: 12, paddingBottom: 18 }}>
        <Text style={{ color: C.cyan, fontSize: 10, fontWeight: '900', letterSpacing: 3.5 }}>V O R Q Y N E  /  C R E A T E</Text>
        <Text style={{ color: C.white, fontSize: 31, fontWeight: '900', letterSpacing: -1, marginTop: 9 }}>{t('createContent')}</Text>
        <Text style={{ color: C.muted, fontSize: 14, lineHeight: 21, marginTop: 6 }}>{tr("A következő pillanatod itt kezdődik.")}</Text>
      </View>

      <TouchableOpacity onPress={() => open('live')} activeOpacity={0.88} disabled={busy} style={{ marginBottom: 18, borderRadius: 23, overflow: 'hidden' }}>
        <LinearGradient colors={['#3D83C1', '#306899', '#20204A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 19, minHeight: 126, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={{ color: '#F9F0DA', fontSize: 10, fontWeight: '900', letterSpacing: 1.6 }}>VORQYNE LIVE</Text>
            <Text style={{ color: '#FFFFFF', fontSize: 23, fontWeight: '900', marginTop: 7 }}>{t('startLive')}</Text>
            <Text style={{ color: '#D7E6F3', fontSize: 12, marginTop: 5 }}>{tr("Kapcsolódj a közösségedhez valós időben.")}</Text>
          </View>
          <View style={{ width: 58, height: 58, borderRadius: 20, backgroundColor: '#FFFFFF24', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFFFFF55' }}>
            <Ionicons name="radio" size={29} color="white" />
          </View>
        </LinearGradient>
      </TouchableOpacity>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 }}>
        <Text style={{ color: C.white, fontSize: 18, fontWeight: '900' }}>{t('createContent')}</Text>
        <Text style={{ color: C.muted, fontSize: 10, fontWeight: '800' }}>{tr("VÁLASSZ FORMÁTUMOT")}</Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {items.filter(item => item.action !== 'live').map((item, index) => (
          <TouchableOpacity key={item.action} activeOpacity={0.84} onPress={() => open(item.action)} disabled={busy}
            accessibilityRole="button" accessibilityLabel={t(item.titleKey as TKey)}
            style={{ width: '48.2%', minHeight: 145, marginBottom: 11, padding: 15, borderRadius: 21, backgroundColor: '#111528', borderWidth: 1, borderColor: '#51416F', justifyContent: 'space-between' }}>
            <View style={{ width: 47, height: 47, borderRadius: 16, backgroundColor: index === 0 ? '#CA972122' : '#C9A24B22', borderWidth: 1, borderColor: index === 0 ? '#CA972177' : '#C9A24B66', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={item.icon as any} size={23} color={index === 0 ? '#EED394' : '#A8C7E3'} />
            </View>
            <View>
              <Text style={{ color: '#FAFCFE', fontWeight: '900', fontSize: 14 }}>{t(item.titleKey as TKey)}</Text>
              <Text style={{ color: '#B9C2DC', fontSize: 10, lineHeight: 15, marginTop: 4 }}>{item.subtitle}</Text>
            </View>
            {busy && index < 3 ? <ActivityIndicator color="#E3B95C" style={{ position: 'absolute', top: 24, right: 20 }} /> : <Ionicons name="arrow-up-right-box" size={17} color="#8BACC8" style={{ position: 'absolute', top: 19, right: 17 }} />}
          </TouchableOpacity>
        ))}
      </View>
      <Text style={{ color: C.muted, fontSize: 10, textAlign: 'center', marginTop: 5, marginBottom: 15 }}>{tr("A feltöltött tartalmak közzététele előtt még szerkesztheted a leírást és a láthatóságot.")}</Text>
    </Screen>
    <PrimaryNav />
  </SafeAreaView>;
}
