import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import * as ImagePicker from 'expo-image-picker';
import { C } from '@/lib/theme';
import { supabase } from './supabase';
import { loadOwnerVideoStates, ownerVideoByIndex, type OwnerVideoVisibility } from '@/lib/ownerVideos';
import { vorqynePosters } from '@/components/VorqynePosters';
import { PullRefreshScrollView } from '@/components/PullRefresh';

const visibilityOptions: { key: OwnerVideoVisibility; label: string; icon: any; hint: string }[] = [
  { key: 'public', label: 'Nyilvános', icon: 'earth-outline', hint: 'Mindenki láthatja' },
  { key: 'followers', label: 'Követők', icon: 'people-outline', hint: 'Csak a követőid' },
  { key: 'private', label: 'Privát', icon: 'lock-closed-outline', hint: 'Csak te láthatod' },
];

export default function VideoEdit() {
  const params = useLocalSearchParams<{ postId?: string; movieIndex?: string }>();
  const movieIndex = params.movieIndex === undefined ? null : Math.min(3, Math.max(0, Number(params.movieIndex) || 0));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [postId, setPostId] = useState<string | null>(params.postId || null);
  const [caption, setCaption] = useState('');
  const [visibility, setVisibility] = useState<OwnerVideoVisibility>('public');
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [thumbnailUri, setThumbnailUri] = useState<string | null>(null);
  const [backendReady, setBackendReady] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [author, setAuthor] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data: auth } = await supabase.auth.getUser();
        const uid = auth.user?.id ?? null;
        if (!alive) return;
        setUserId(uid);
        if (!uid) return;
        if (movieIndex !== null) {
          const state = await loadOwnerVideoStates(supabase, uid);
          const video = state.videos[movieIndex];
          if (!alive) return;
          setBackendReady(state.backendReady);
          setAllowed(video.canEdit);
          setPostId(video.postId);
          setCaption(video.title);
          setVisibility(video.visibility);
          setThumbnailUrl(video.thumbnailUrl);
          setAuthor(video.author);
          return;
        }
        if (!params.postId) return;
        const { data: post, error } = await supabase.from('posts').select('*').eq('id', params.postId).maybeSingle();
        if (error) throw error;
        if (!alive || !post) return;
        setAllowed(post.user_id === uid);
        setCaption(post.caption || '');
        setVisibility((post.visibility || 'public') as OwnerVideoVisibility);
        setThumbnailUrl(post.thumbnail_url || null);
        setBackendReady(true);
      } catch (error) {
        if (alive) Alert.alert('Videó módosítása', error instanceof Error ? error.message : 'Nem sikerült betölteni a videót.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [movieIndex, params.postId]);

  async function chooseThumbnail() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Engedély szükséges', 'A borítókép kiválasztásához engedélyezd a galéria elérését.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [3, 4], quality: 0.9 });
    if (!result.canceled && result.assets[0]) setThumbnailUri(result.assets[0].uri);
  }

  async function uploadThumbnail() {
    if (!thumbnailUri || !userId) return thumbnailUrl;
    const response = await fetch(thumbnailUri);
    if (!response.ok) throw new Error('A kiválasztott borítókép nem olvasható.');
    const blob = await response.blob();
    const extension = thumbnailUri.toLowerCase().endsWith('.png') ? 'png' : 'jpg';
    const path = `${userId}/thumbnail-${Date.now()}.${extension}`;
    const { error } = await supabase.storage.from('post-media').upload(path, blob, {
      contentType: extension === 'png' ? 'image/png' : 'image/jpeg',
      cacheControl: '3600',
      upsert: false,
    });
    if (error) throw error;
    return supabase.storage.from('post-media').getPublicUrl(path).data.publicUrl;
  }

  async function save() {
    if (!allowed || !postId || !userId || saving) return;
    if (!backendReady) {
      Alert.alert('Backend aktiválás szükséges', 'A módosítás tartós mentéséhez előbb futtatni kell a 202612260001_owner_video_edits.sql migrációt a Supabase SQL Editorban.');
      return;
    }
    if (!caption.trim()) {
      Alert.alert('Hiányzó cím', 'Adj címet vagy leírást a videónak.');
      return;
    }
    setSaving(true);
    try {
      const nextThumbnail = await uploadThumbnail();
      const { data, error } = await supabase.from('posts')
        .update({ caption: caption.trim(), visibility, thumbnail_url: nextThumbnail, status: 'published' })
        .eq('id', postId)
        .eq('user_id', userId)
        .select('id,caption,visibility,thumbnail_url,status')
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('Nincs módosítási jogod ehhez a videóhoz.');
      Alert.alert('Mentve', 'A videó módosítása mindenhol frissül.', [{ text: 'Rendben', onPress: () => router.back() }]);
    } catch (error) {
      Alert.alert('Mentés sikertelen', error instanceof Error ? error.message : 'Ismeretlen hiba történt.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    if (!allowed || !postId || !userId) return;
    Alert.alert('Videó törlése', 'Biztosan törlöd ezt a videót? Ezután mások számára nem jelenik meg.', [
      { text: 'Mégsem', style: 'cancel' },
      {
        text: 'Törlés', style: 'destructive', onPress: async () => {
          setSaving(true);
          try {
            const { data, error } = await supabase.from('posts')
              .update({ status: 'removed' })
              .eq('id', postId)
              .eq('user_id', userId)
              .select('id,status')
              .maybeSingle();
            if (error) throw error;
            if (!data) throw new Error('Nincs törlési jogod ehhez a videóhoz.');
            Alert.alert('Törölve', 'A videó már nem jelenik meg.', [{ text: 'Rendben', onPress: () => router.replace('/profile') }]);
          } catch (error) {
            Alert.alert('Törlés sikertelen', error instanceof Error ? error.message : 'Ismeretlen hiba történt.');
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  }

  const poster = thumbnailUri ? { uri: thumbnailUri } : thumbnailUrl ? { uri: thumbnailUrl } : movieIndex !== null ? vorqynePosters[movieIndex] : null;

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line }}>
        <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Vissza"><Ionicons name="chevron-back" size={27} color={C.white} /></TouchableOpacity>
        <Text style={{ color: C.white, fontSize: 19, fontWeight: '900', marginLeft: 12 }}>Videó módosítása</Text>
      </View>
      {loading ? <ActivityIndicator color={C.purple} size="large" style={{ flex: 1 }} /> : !userId ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}><Text style={{ color: C.white, fontWeight: '900', fontSize: 17 }}>Bejelentkezés szükséges</Text></View>
      ) : !allowed ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Ionicons name="lock-closed-outline" size={38} color={C.purple} />
          <Text style={{ color: C.white, fontWeight: '900', fontSize: 17, marginTop: 12, textAlign: 'center' }}>Ehhez a videóhoz nincs módosítási jogod</Text>
          <Text style={{ color: C.muted, textAlign: 'center', marginTop: 7, lineHeight: 19 }}>Csak a videó tulajdonosa módosíthatja vagy törölheti.</Text>
        </View>
      ) : (
        <PullRefreshScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {!backendReady && <View style={{ padding: 14, borderRadius: 16, backgroundColor: '#382E17', borderWidth: 1, borderColor: '#C6932C66', marginBottom: 16 }}>
            <Text style={{ color: 'white', fontWeight: '900' }}>Backend aktiválás szükséges</Text>
            <Text style={{ color: '#FAFCFE', marginTop: 5, lineHeight: 18 }}>A tartós mentéshez futtatni kell a 202612260001_owner_video_edits.sql migrációt. Addig nem mentünk félmegoldást.</Text>
          </View>}
          {!!poster && <TouchableOpacity onPress={chooseThumbnail} activeOpacity={0.9} accessibilityRole="button" accessibilityLabel="Borítókép cseréje" style={{ alignSelf: 'center', width: 180, height: 240, borderRadius: 20, overflow: 'hidden', marginBottom: 12, backgroundColor: C.panel }}>
            <Image source={poster as any} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 10, backgroundColor: '#020406CC', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
              <Ionicons name="image-outline" size={18} color="white" /><Text style={{ color: 'white', fontWeight: '900', fontSize: 12 }}>Borítókép cseréje</Text>
            </View>
          </TouchableOpacity>}
          {!poster && <TouchableOpacity onPress={chooseThumbnail} style={{ padding: 16, borderRadius: 16, backgroundColor: C.panel, alignItems: 'center', marginBottom: 16 }}><Text style={{ color: C.white, fontWeight: '900' }}>Borítókép kiválasztása</Text></TouchableOpacity>}
          <Text style={{ color: C.white, fontWeight: '800', marginBottom: 8 }}>Cím / leírás</Text>
          <TextInput value={caption} onChangeText={setCaption} multiline maxLength={2200} placeholder="Videó címe vagy leírása" placeholderTextColor={C.muted} textAlignVertical="top" style={{ minHeight: 96, padding: 15, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel, color: C.white, fontSize: 15 }} />
          <Text style={{ color: C.white, fontWeight: '800', marginTop: 18, marginBottom: 10 }}>Láthatóság</Text>
          {visibilityOptions.map(option => <TouchableOpacity key={option.key} onPress={() => setVisibility(option.key)} activeOpacity={0.8} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 15, borderWidth: 1, borderColor: visibility === option.key ? C.purple : C.line, backgroundColor: visibility === option.key ? '#3F85C222' : C.panel, marginBottom: 9 }}>
            <Ionicons name={option.icon} size={22} color={visibility === option.key ? C.purple : C.muted} />
            <View style={{ flex: 1, marginLeft: 12 }}><Text style={{ color: C.white, fontWeight: '800' }}>{option.label}</Text><Text style={{ color: C.muted, fontSize: 12, marginTop: 3 }}>{option.hint}</Text></View>
            <Ionicons name={visibility === option.key ? 'radio-button-on' : 'radio-button-off'} size={21} color={visibility === option.key ? C.purple : C.muted} />
          </TouchableOpacity>)}
          <TouchableOpacity onPress={save} disabled={saving || !backendReady} style={{ marginTop: 18, height: 54, borderRadius: 17, backgroundColor: saving || !backendReady ? '#51436B' : '#23272F', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: 'white', fontWeight: '900', fontSize: 15 }}>{saving ? 'Mentés…' : 'MÓDOSÍTÁS MENTÉSE'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={confirmDelete} disabled={saving || !backendReady} style={{ marginTop: 12, height: 50, borderRadius: 17, backgroundColor: '#352B15', borderWidth: 1, borderColor: '#F43F5E66', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
            <Ionicons name="trash-outline" size={19} color="#FB7185" /><Text style={{ color: '#FB7185', fontWeight: '900' }}>Videó törlése</Text>
          </TouchableOpacity>
          {movieIndex !== null && <Text style={{ color: C.muted, fontSize: 11, textAlign: 'center', marginTop: 14 }}>{author || 'Owner'} feltöltése</Text>}
        </PullRefreshScrollView>
      )}
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
