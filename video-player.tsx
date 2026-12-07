import React from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, Share, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';

export default function VideoPlayerScreen() {
  const { url, caption } = useLocalSearchParams<{ url?: string; caption?: string }>();
  const player = useVideoPlayer(url || '', instance => { if (url) instance.play(); });
  if (!url) return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.white }}>A videó nem található.</Text><TouchableOpacity onPress={() => router.back()} style={{ padding: 14 }}><Text style={{ color: C.cyan }}>Vissza</Text></TouchableOpacity></SafeAreaView>;
  return <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: C.bg }}>
      <TouchableOpacity onPress={() => router.back()}><Ionicons name="chevron-back" size={27} color={C.white}/></TouchableOpacity>
      <Text style={{ color: C.white, fontWeight: '900', marginLeft: 12 }}>VORQYNE videó</Text>
      <TouchableOpacity onPress={() => Share.share({ message: caption || 'Nézd meg ezt a VORQYNE-videót!' }).catch(() => Alert.alert('Megosztás', 'A megosztás most nem sikerült.'))} style={{ marginLeft: 'auto' }}><Ionicons name="share-social-outline" size={23} color={C.white}/></TouchableOpacity>
    </View>
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <VideoView player={player} style={{ width: '100%', aspectRatio: 9 / 16 }} nativeControls contentFit="contain" allowsFullscreen allowsPictureInPicture />
    </View>
    {!!caption && <Text style={{ color: C.white, padding: 16 }}>{caption}</Text>}
  </SafeAreaView>;
}
