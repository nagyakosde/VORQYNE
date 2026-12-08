import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, FlatList, Keyboard, ActivityIndicator, Alert, Animated, Platform, StatusBar } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { C } from '@/lib/theme';
import { supabase } from './supabase';

type ChatMessage = { id: string; user_id: string; body: string; created_at: string; username?: string };
type LiveSession = { id: string; host_id: string; title: string; stream_url: string | null; current_viewers: number };

export default function LiveViewer() {
  const params = useLocalSearchParams<{ sessionId?: string }>();
  const sessionId = typeof params.sessionId === 'string' ? params.sessionId : '';
  const [session, setSession] = useState<LiveSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [inputOpen, setInputOpen] = useState(false);
  const [myId, setMyId] = useState<string | null>(null);
  const slide = useRef(new Animated.Value(-72)).current;
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const player = useVideoPlayer('', p => { p.loop = true; });

  const showComposer = useCallback(() => {
    setInputOpen(true);
    Animated.spring(slide, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 180 }).start();
  }, [slide]);

  const hideComposer = useCallback(() => {
    Keyboard.dismiss();
    Animated.timing(slide, { toValue: -72, duration: 180, useNativeDriver: true }).start(() => setInputOpen(false));
  }, [slide]);

  const load = useCallback(async () => {
    if (!sessionId) { setLoading(false); return; }
    const [{ data: live, error: liveError }, { data: chat, error: chatError }, { data: auth }] = await Promise.all([
      supabase.from('live_sessions').select('id,host_id,title,stream_url,current_viewers').eq('id', sessionId).maybeSingle(),
      supabase.from('live_chat_messages').select('id,user_id,body,created_at').eq('live_session_id', sessionId).order('created_at', { ascending: false }).limit(80),
      supabase.auth.getUser(),
    ]);
    if (liveError) throw liveError;
    if (chatError) throw chatError;
    setSession(live as LiveSession | null);
    setMessages((chat ?? []).reverse() as ChatMessage[]);
    setMyId(auth.user?.id ?? null);
    setLoading(false);
  }, [sessionId]);

  useEffect(() => {
    load().catch(error => { setLoading(false); Alert.alert('LIVE', error instanceof Error ? error.message : 'Nem sikerült betölteni az élő adást.'); });
  }, [load]);

  useEffect(() => {
    if (session?.stream_url) { player.replace(session.stream_url); player.play(); }
    else player.pause();
    return () => { player.pause(); };
  }, [session?.stream_url, session?.id]);

  useEffect(() => {
    if (!sessionId) return;
    const channel = supabase.channel('live-chat-' + sessionId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'live_chat_messages', filter: 'live_session_id=eq.' + sessionId }, payload => {
        const row = payload.new as ChatMessage;
        setMessages(current => [...current.slice(-79), row]);
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [sessionId]);

  async function send() {
    const body = draft.trim();
    if (!body || sending) return;
    if (!myId) { Alert.alert('Bejelentkezés szükséges', 'A LIVE-chat használatához jelentkezz be.'); return; }
    if (!sessionId) { Alert.alert('Még nincs LIVE-kapcsolat', 'Ez a bemutató képernyő. Valós chathez aktív élő adás szükséges.'); return; }
    setSending(true);
    const { error } = await supabase.from('live_chat_messages').insert({ live_session_id: sessionId, user_id: myId, body });
    setSending(false);
    if (error) Alert.alert('Nem sikerült elküldeni', error.message);
    else { setDraft(''); hideComposer(); }
  }

  return <SafeAreaView style={{ flex:  1, backgroundColor: '#050711' }}>
    <StatusBar hidden />
    <View style={{ flex: 1, backgroundColor: '#080B16' }}>
      {session?.stream_url ? <VideoView player={player} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" nativeControls={false} /> :
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          {loading ? <ActivityIndicator color={C.purple} size="large" /> : <><Ionicons name="radio" size={58} color={C.live}/><Text style={{ color: C.white, fontWeight: '900', fontSize: 21, marginTop: 16 }}>VORQYNE LIVE</Text><Text style={{ color: C.muted, textAlign: 'center', marginTop: 8 }}>Az élő videó streamje itt jelenik meg, amikor a közvetítő csatlakozik.</Text></>}
        </View>}
      <View style={{ position: 'absolute', top: 10, left: 14, right: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 9, borderRadius: 30, backgroundColor: '#0008' }}><Ionicons name="chevron-back" size={24} color="white"/></TouchableOpacity>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#0009', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 }}>
          <View style={{ width: 7, height: 7, borderRadius: 5, backgroundColor: '#FF315A' }}/><Text style={{ color: 'white', fontWeight: '900', fontSize: 11 }}>LIVE</Text><Ionicons name="eye-outline" size={14} color="white"/><Text style={{ color: 'white', fontSize: 11 }}>{session?.current_viewers ?? 0}</Text>
        </View>
      </View>
      <View style={{ position: 'absolute', left: 12, right: 76, bottom: 92, maxHeight: 220 }}>
        <FlatList ref={listRef} data={messages} keyExtractor={item => item.id} inverted contentContainerStyle={{ paddingTop: 8 }} showsVerticalScrollIndicator={false} renderItem={({ item }) =>
          <View style={{ alignSelf: 'flex-start', maxWidth: '100%', backgroundColor: '#101522A8', borderRadius: 13, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 5 }}>
            <Text numberOfLines={2} style={{ color: '#D9C6FF', fontSize: 11, fontWeight: '900' }}>{item.username || 'VORQYNE-tag'} <Text style={{ color: 'white', fontWeight: '500' }}>{item.body}</Text></Text>
          </View>} />
      </View>
      <View style={{ position: 'absolute', right: 12, bottom: 100, alignItems: 'center', gap: 19 }}>
        <TouchableOpacity onPress={() => router.push('/live')}><Ionicons name="trophy-outline" size={27} color="white"/><Text style={{ color: 'white', fontSize: 9 }}>TOP</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => router.push('/gifts')}><Ionicons name="gift" size={30} color={C.purple}/><Text style={{ color: 'white', fontSize: 9 }}>Ajándék</Text></TouchableOpacity>
      </View>
      <View style={{ position: 'absolute', left: 12, right: 76, bottom: 22, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TouchableOpacity onPress={showComposer} activeOpacity={0.85} style={{ flex: 1, height: 43, borderRadius: 22, backgroundColor: '#111827B8', borderWidth: 1, borderColor: '#FFFFFF33', justifyContent: 'center', paddingHorizontal: 15 }}>
          <Text style={{ color: '#FFFFFFCC', fontSize: 13 }}>Írj egy kommentet…</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push('/gifts')} style={{ width: 43, height: 43, borderRadius: 22, backgroundColor: '#5B21B6CC', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="gift-outline" size={21} color="white"/></TouchableOpacity>
      </View>
      {inputOpen && <Animated.View style={{ position: 'absolute', top: 58, left: 12, right: 12, transform: [{ translateY: slide }], backgroundColor: '#111827E8', borderWidth: 1, borderColor: '#FFFFFF30', borderRadius: 18, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput autoFocus value={draft} onChangeText={setDraft} placeholder="Üzenet a LIVE-chatbe…" placeholderTextColor="#A6A1B3" multiline maxLength={300} returnKeyType="send" onSubmitEditing={send} style={{ flex: 1, color: 'white', maxHeight: 72, minHeight: 38, paddingHorizontal: 8, paddingVertical: 7, fontSize: 14 }} />
        <TouchableOpacity onPress={send} disabled={sending || !draft.trim()} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#7139C7', alignItems: 'center', justifyContent: 'center' }}>{sending ? <ActivityIndicator color="white"/> : <Ionicons name="send" size={18} color="white"/>}</TouchableOpacity>
        <TouchableOpacity onPress={hideComposer} style={{ padding: 5 }}><Ionicons name="close" size={20} color="#C4B5FD"/></TouchableOpacity>
      </Animated.View>}
    </View>
  </SafeAreaView>;
}
