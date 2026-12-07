import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, FlatList, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { supabase } from './supabase';

type Post = { id: string; caption: string; media_type: string; media_url: string; created_at: string };
export default function MyVideos() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { if (active) { setLoading(false); Alert.alert('Bejelentkezés szükséges', 'A saját videóid megtekintéséhez jelentkezz be.'); } return; }
      const { data, error } = await supabase.from('posts').select('id,caption,media_type,media_url,created_at').eq('user_id', auth.user.id).order('created_at', { ascending: false });
      if (!active) return;
      if (error) Alert.alert('Videók', error.message);
      setPosts((data ?? []) as Post[]);
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderColor: C.line }}>
      <TouchableOpacity onPress={() => router.back()}><Ionicons name="chevron-back" size={26} color={C.white}/></TouchableOpacity>
      <Text style={{ color: C.white, fontSize: 19, fontWeight: '900', marginLeft: 12 }}>Videóim</Text>
    </View>
    {loading ? <ActivityIndicator color={C.purple} style={{ flex: 1 }} /> :
      <FlatList data={posts} numColumns={2} keyExtractor={item => item.id} contentContainerStyle={{ padding: 12, flexGrow: 1 }} ListEmptyComponent={<View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}><Ionicons name="videocam-outline" size={44} color={C.purple}/><Text style={{ color: C.white, fontWeight: '800', marginTop: 14 }}>Még nincs közzétett videód</Text><Text style={{ color: C.muted, textAlign: 'center', marginTop: 7 }}>A saját videóid itt, a profilod alatt jelennek meg.</Text></View>} renderItem={({ item }) => <TouchableOpacity onPress={() => router.push({ pathname: '/comments', params: { postId: item.id } })} style={{ width: '48%', margin: '1%', minHeight: 150, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel, padding: 14, justifyContent: 'space-between' }}><Ionicons name={item.media_type === 'video' ? 'videocam' : 'image'} size={28} color={C.purple}/><Text numberOfLines={3} style={{ color: C.white, fontWeight: '700' }}>{item.caption || 'VORQYNE-tartalom'}</Text><Text style={{ color: C.muted, fontSize: 10 }}>Kommentek megnyitása</Text></TouchableOpacity>} />}
  </SafeAreaView>;
}
