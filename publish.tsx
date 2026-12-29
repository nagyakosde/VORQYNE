import {useTr} from '@/lib/i18n/translations';
import React, { useMemo, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, Image, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C } from '@/lib/theme';
import { supabase } from './supabase';
import { PullRefreshScrollView } from '@/components/PullRefresh';

type Visibility = 'public' | 'followers' | 'private';

export default function PublishScreen() { const tr=useTr();
  const params = useLocalSearchParams<{ assetUri?: string; mediaType?: string; assetCount?: string }>();
  const assetUri = typeof params.assetUri === 'string' ? params.assetUri : '';
  const mediaType = params.mediaType === 'image' ? 'image' : 'video';
  const [caption, setCaption] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [publishing, setPublishing] = useState(false);
  const player = useVideoPlayer(mediaType === 'video' ? assetUri : '', p => { p.loop = true; });

  const visibilityOptions = useMemo(() => [
    { key: 'public' as const, label: 'Nyilvános', icon: 'earth-outline' as const, hint: 'Mindenki láthatja' },
    { key: 'followers' as const, label: 'Követők', icon: 'people-outline' as const, hint: 'Csak a követőid' },
    { key: 'private' as const, label: 'Privát', icon: 'lock-closed-outline' as const, hint: 'Csak te láthatod' },
  ], []);

  async function publish() {
    if (!assetUri) {
      Alert.alert('Hiányzó média', tr("Lépj vissza, és válassz ki egy videót vagy képet."));
      return;
    }
    if (caption.trim().length > 2200) {
      Alert.alert('Leírás túl hosszú', tr("A leírás legfeljebb 2200 karakter lehet."));
      return;
    }
    setPublishing(true);
    let uploadedPath: string | null = null;
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error('A közzétételhez előbb jelentkezz be.');
      const response = await fetch(assetUri);
      if (!response.ok) throw new Error('A kiválasztott médiafájl nem olvasható.');
      const blob = await response.blob();
      if (!blob.size) throw new Error('A kiválasztott fájl üres.');
      const extension = mediaType === 'image' ? 'jpg' : 'mp4';
      const contentType = mediaType === 'image' ? (blob.type || 'image/jpeg') : (blob.type || 'video/mp4');
      const fileName = `${authData.user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
      const { error: uploadError } = await supabase.storage.from('post-media').upload(fileName, blob, {
        contentType,
        cacheControl: '3600',
        upsert: false,
      });
      if (uploadError) throw uploadError;
      uploadedPath = fileName;
      const { data: publicData } = supabase.storage.from('post-media').getPublicUrl(fileName);
      const { error: postError } = await supabase.from('posts').insert({
        user_id: authData.user.id,
        media_url: publicData.publicUrl,
        media_type: mediaType,
        caption: caption.trim(),
        visibility,
        status: 'published',
      });
      if (postError) throw postError;
      Alert.alert('Sikeres közzététel', tr("A tartalmad felkerült a VORQYNE-ra."), [
        { text: 'Rendben', onPress: () => router.replace('/profile') },
      ]);
    } catch (error) {
      if (uploadedPath) {
        await supabase.storage.from('post-media').remove([uploadedPath]).catch(() => undefined);
      }
      const message = error instanceof Error ? error.message : tr("Ismeretlen hiba történt.");
      Alert.alert('Nem sikerült közzétenni', message.includes('Bucket not found') || message.includes('bucket') ? tr("A médiafeltöltés tárhelye még nincs aktiválva. Futtasd le a mellékelt adatbázis-migrációt a Supabase SQL Editorban.") : message);
    } finally {
      setPublishing(false);
    }
  }

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line }}>
        <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Vissza"><Ionicons name="chevron-back" size={27} color={C.white} /></TouchableOpacity>
        <Text style={{ color: C.white, fontSize: 19, fontWeight: '900', marginLeft: 12 }}>{tr("Közzététel")}</Text>
        <Text style={{ color: C.muted, marginLeft: 'auto', fontSize: 12 }}>VORQYNE STUDIO</Text>
      </View>
      <PullRefreshScrollView contentContainerStyle={{ padding: 18, paddingBottom: 36 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: C.white, fontSize: 23, fontWeight: '900' }}>Oszd meg a pillanatot.</Text>
        <Text style={{ color: C.muted, marginTop: 6, marginBottom: 18 }}>{tr("Adj hozzá leírást, és válaszd ki, kik láthatják.")}</Text>
        {!!assetUri ? <View style={{ borderRadius: 22, overflow: 'hidden', backgroundColor: '#111827', borderWidth: 1, borderColor: C.line, marginBottom: 18, minHeight: 230, justifyContent: 'center' }}>
          {mediaType === 'image'
            ? <Image source={{ uri: assetUri }} resizeMode="contain" style={{ width: '100%', height: 330 }} />
            : <VideoView player={player} style={{ width: '100%', height: 330 }} nativeControls contentFit="contain" />}
        </View> : <View style={{ padding: 28, borderRadius: 20, backgroundColor: C.panel, alignItems: 'center', marginBottom: 18 }}><Ionicons name="cloud-upload-outline" size={38} color={C.purple}/><Text style={{ color: C.white, marginTop: 10 }}>{tr("Nincs kiválasztott média")}</Text></View>}
        <Text style={{ color: C.white, fontWeight: '800', marginBottom: 8 }}>{tr("Leírás")}</Text>
        <TextInput value={caption} onChangeText={setCaption} multiline maxLength={2200} placeholder={tr("Miről szól a bejegyzésed?")} placeholderTextColor={C.muted} textAlignVertical="top" style={{ minHeight: 112, padding: 15, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel, color: C.white, fontSize: 15 }} />
        <Text style={{ color: C.muted, textAlign: 'right', fontSize: 11, marginTop: 5 }}>{caption.length}/2200</Text>
        <Text style={{ color: C.white, fontWeight: '800', marginTop: 18, marginBottom: 10 }}>{tr("Láthatóság")}</Text>
        {visibilityOptions.map(option => <TouchableOpacity key={option.key} onPress={() => setVisibility(option.key)} activeOpacity={0.8} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 15, borderWidth: 1, borderColor: visibility === option.key ? C.purple : C.line, backgroundColor: visibility === option.key ? '#3F85C222' : C.panel, marginBottom: 9 }}>
          <Ionicons name={option.icon} size={22} color={visibility === option.key ? C.purple : C.muted}/>
          <View style={{ flex: 1, marginLeft: 12 }}><Text style={{ color: C.white, fontWeight: '800' }}>{option.label}</Text><Text style={{ color: C.muted, fontSize: 12, marginTop: 3 }}>{option.hint}</Text></View>
          <Ionicons name={visibility === option.key ? 'radio-button-on' : 'radio-button-off'} size={21} color={visibility === option.key ? C.purple : C.muted}/>
        </TouchableOpacity>)}
        <TouchableOpacity onPress={publish} disabled={publishing || !assetUri} activeOpacity={0.85} style={{ marginTop: 18, height: 54, borderRadius: 17, backgroundColor: publishing || !assetUri ? '#51436B' : '#23272F', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9 }}>
          {publishing ? <ActivityIndicator color="white"/> : <Ionicons name="cloud-upload" size={20} color="white"/>}
          <Text style={{ color: 'white', fontWeight: '900', fontSize: 15 }}>{publishing ? tr("Feltöltés és közzététel…") : tr("KÖZZÉTÉTEL")}</Text>
        </TouchableOpacity>
        <Text style={{ color: C.muted, fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 12 }}>{tr("A feltöltés a VORQYNE médiatárába kerül. A közzététel csak sikeres feltöltés után történik meg.")}</Text>
      </PullRefreshScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
