import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, FlatList, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { supabase } from './supabase';

type Comment = { id: string; body: string; created_at: string; user_id: string };
export default function Comments() {
  const { postId } = useLocalSearchParams<{ postId?: string }>();
  const [items, setItems] = useState<Comment[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  async function load() {
    if (!postId) { setLoading(false); return; }
    const { data, error } = await supabase.from('comments').select('id,body,created_at,user_id').eq('post_id', postId).order('created_at', { ascending: true });
    if (error) Alert.alert('Kommentek', error.message);
    else setItems((data ?? []) as Comment[]);
    setLoading(false);
  }
  useEffect(() => { load(); }, [postId]);

  async function send() {
    const text = body.trim();
    if (!postId) { Alert.alert('Nincs bejegyzés', 'A kommenteléshez előbb egy közzétett videót kell megnyitni.'); return; }
    if (!text) return;
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { Alert.alert('Bejelentkezés szükséges', 'Kommenteléshez jelentkezz be.'); return; }
    setSending(true);
    const { error } = await supabase.from('comments').insert({ post_id: postId, user_id: auth.user.id, body: text });
    setSending(false);
    if (error) Alert.alert('Nem sikerült elküldeni', error.message);
    else { setBody(''); await load(); }
  }

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderColor: C.line }}>
      <TouchableOpacity onPress={() => router.back()}><Ionicons name="chevron-back" size={26} color={C.white}/></TouchableOpacity>
      <Text style={{ color: C.white, fontSize: 19, fontWeight: '900', marginLeft: 12 }}>Kommentek</Text>
      <Text style={{ color: C.muted, marginLeft: 8 }}>{items.length}</Text>
    </View>
    {!postId ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}><Ionicons name="chatbubble-ellipses-outline" size={42} color={C.purple}/><Text style={{ color: C.white, fontWeight: '800', marginTop: 14 }}>Válassz egy közzétett videót</Text><Text style={{ color: C.muted, textAlign: 'center', marginTop: 7 }}>A kommentek az adott videóhoz kapcsolódnak.</Text></View> :
      loading ? <ActivityIndicator color={C.purple} style={{ flex: 1 }} /> :
      <FlatList data={items} keyExtractor={item => item.id} contentContainerStyle={{ padding: 16, flexGrow: 1 }} ListEmptyComponent={<Text style={{ color: C.muted, textAlign: 'center', marginTop: 32 }}>Még nincs hozzászólás. Légy te az első!</Text>} renderItem={({ item }) => <View style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }}><Text style={{ color: C.cyan, fontWeight: '800', fontSize: 12 }}>VORQYNE-tag</Text><Text style={{ color: C.white, marginTop: 4, lineHeight: 20 }}>{item.body}</Text></View>} />}
    {postId && <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}><View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderTopWidth: 1, borderColor: C.line }}><TextInput value={body} onChangeText={setBody} placeholder="Írj hozzászólást..." placeholderTextColor={C.muted} multiline style={{ flex: 1, color: C.white, backgroundColor: C.panel, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, maxHeight: 100 }}/><TouchableOpacity onPress={send} disabled={sending || !body.trim()} style={{ padding: 12 }}><Ionicons name="send" size={22} color={body.trim() ? C.purple : C.muted}/></TouchableOpacity></View></KeyboardAvoidingView>}
  </SafeAreaView>;
}
