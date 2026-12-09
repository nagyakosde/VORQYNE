import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, FlatList, Keyboard, ActivityIndicator, Alert, Animated, StatusBar, Dimensions } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { C } from '@/lib/theme';
import { supabase } from './supabase';
import { GiftArtwork } from '@/components/GiftArtwork';
import { LiveKitRoom, VideoTrack, useTracks } from '@livekit/react-native';
import { Track } from 'livekit-client';

type ChatMessage = { id: string; user_id: string; body: string; created_at: string; username?: string };
type LiveSession = { id: string; host_id: string; title: string; status: string; stream_url: string | null; current_viewers: number; likes_total: number };
type Gift = { id: string; name: string; emoji: string; coin_cost: number; rarity?: string };
type LiveKitConnection = { token: string; serverUrl: string; roomName: string; sessionId: string; canPublish: boolean };

function RemoteLiveVideo(){
  const tracks = useTracks([Track.Source.Camera]);
  const remote = tracks.find(track => !track.participant.isLocal);
  return <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#080B16'}}>
    {remote ? <VideoTrack trackRef={remote} style={{width:'100%',height:'100%'}}/> : <View style={{flex:1,alignItems:'center',justifyContent:'center'}}><Ionicons name="radio" size={54} color={C.live}/><Text style={{color:'white',marginTop:12,fontWeight:'800'}}>Kapcsolódás az élő videóhoz…</Text></View>}
  </View>;
}

export default function LiveViewer() {
  const params = useLocalSearchParams<{ sessionId?: string }>();
  const sessionId = typeof params.sessionId === 'string' ? params.sessionId : '';
  const [session, setSession] = useState<LiveSession | null>(null);
  const [liveKitConnection, setLiveKitConnection] = useState<LiveKitConnection | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [inputOpen, setInputOpen] = useState(false);
  const [myId, setMyId] = useState<string | null>(null);
  const [giftOpen, setGiftOpen] = useState(false);
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [selectedGift, setSelectedGift] = useState<Gift | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [giftSending, setGiftSending] = useState(false);
  const [heartVisible, setHeartVisible] = useState(false);
  const slide = useRef(new Animated.Value(-72)).current;
  const heartScale = useRef(new Animated.Value(0.3)).current;
  const lastTap = useRef(0);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const player = useVideoPlayer('', p => { p.loop = true; });
  const screen = Dimensions.get('window');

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
      supabase.from('live_sessions').select('id,host_id,title,status,stream_url,current_viewers,likes_total').eq('id', sessionId).maybeSingle(),
      supabase.from('live_chat_messages').select('id,user_id,body,created_at').eq('live_session_id', sessionId).order('created_at', { ascending: false }).limit(80),
      supabase.auth.getUser(),
    ]);
    if (liveError) throw liveError;
    if (chatError) throw chatError;
    setSession(live as LiveSession | null);
    if (live?.status === 'live' && auth.user) {
      const { data: liveKit, error: tokenError } = await supabase.functions.invoke('livekit-token', { body: { action: 'join', sessionId } });
      if (!tokenError && liveKit?.token && liveKit?.serverUrl) setLiveKitConnection(liveKit as LiveKitConnection);
      else if (tokenError) console.warn('LiveKit viewer token:', tokenError.message);
    }
    setMessages((chat ?? []) as ChatMessage[]);
    setMyId(auth.user?.id ?? null);
    if (auth.user) {
      const [{ data: wallet }, { data: catalogue }] = await Promise.all([
        supabase.from('coin_wallets').select('balance').eq('user_id', auth.user.id).maybeSingle(),
        supabase.from('gifts').select('id,name,emoji,coin_cost,rarity').eq('active', true).order('sort_order'),
      ]);
      setBalance(wallet ? Number(wallet.balance) : 0);
      if (catalogue?.length) setGifts(catalogue as Gift[]);
    }
    setLoading(false);
  }, [sessionId]);

  useEffect(() => { load().catch(error => { setLoading(false); Alert.alert('LIVE', error instanceof Error ? error.message : 'Nem sikerült betölteni az élő adást.'); }); }, [load]);
  useEffect(() => {
    if (session?.stream_url) { player.replace(session.stream_url); player.play(); } else player.pause();
    return () => { player.pause(); };
  }, [session?.stream_url, session?.id]);
  useEffect(() => {
    if (!sessionId) return;
    const channel = supabase.channel('live-chat-' + sessionId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'live_chat_messages', filter: 'live_session_id=eq.' + sessionId }, payload => {
        const row = payload.new as ChatMessage;
        setMessages(current => [row, ...current.slice(0, 79)]);
      }).subscribe();
    const statsChannel = supabase.channel('live-stats-' + sessionId)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'live_sessions', filter: 'id=eq.' + sessionId }, payload => {
        const row = payload.new as Partial<LiveSession>;
        setSession(current => current ? { ...current, current_viewers: row.current_viewers ?? current.current_viewers, likes_total: row.likes_total ?? current.likes_total } : current);
      }).subscribe();
    return () => { void supabase.removeChannel(channel); void supabase.removeChannel(statsChannel); };
  }, [sessionId]);

  async function send() {
    const body = draft.trim();
    if (!body || sending) return;
    if (!myId) { Alert.alert('Bejelentkezés szükséges', 'A LIVE-chat használatához jelentkezz be.'); return; }
    if (!sessionId) { Alert.alert('Még nincs LIVE-kapcsolat', 'Aktív élő adás szükséges.'); return; }
    setSending(true);
    const { error } = await supabase.from('live_chat_messages').insert({ live_session_id: sessionId, user_id: myId, body });
    setSending(false);
    if (error) Alert.alert('Nem sikerült elküldeni', error.message);
    else { setDraft(''); hideComposer(); }
  }

  async function sendGift() {
    if (!myId || !session || !selectedGift || giftSending) return;
    if (session.host_id === myId) { Alert.alert('Ajándék', 'Saját magadnak nem küldhetsz ajándékot.'); return; }
    if (balance === null || balance < selectedGift.coin_cost) { Alert.alert('Kevés COIN', 'Nincs elegendő COIN az ajándék elküldéséhez.'); return; }
    setGiftSending(true);
    const { error } = await supabase.rpc('send_gift', { p_receiver_id: session.host_id, p_gift_id: selectedGift.id, p_quantity: 1, p_live_session_id: session.id });
    if (error) Alert.alert('Ajándékküldés', error.message);
    else {
      setBalance(value => Math.max(0, (value ?? 0) - selectedGift.coin_cost));
      Alert.alert('Sikeres küldés', selectedGift.name + ' ajándék elküldve!');
      setGiftOpen(false);
    }
    setGiftSending(false);
  }

  function handleVideoTap(event: any) {
    const { locationX, locationY } = event.nativeEvent;
    const { width, height } = screen;
    // Leave the top bar, right-side action rail, chat/composer and bottom controls to their own buttons.
    if (locationY < 70 || locationX > width - 78 || locationY > height - 86 || (locationX < width - 78 && locationY > height - 340)) return;
    if (giftOpen || inputOpen) return;
    const now = Date.now();
    if (now - lastTap.current < 330) {
      lastTap.current = 0;
      setHeartVisible(true);
      if (myId && sessionId) void supabase.rpc('send_live_heart', { p_live_session_id: sessionId }).then(({ error }) => { if (error) console.warn('LIVE heart:', error.message); });
      heartScale.setValue(0.35);
      Animated.sequence([
        Animated.spring(heartScale, { toValue: 1.18, useNativeDriver: true, speed: 18 }),
        Animated.timing(heartScale, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.delay(420),
        Animated.timing(heartScale, { toValue: 0, duration: 220, useNativeDriver: true }),
      ]).start(() => setHeartVisible(false));
    } else lastTap.current = now;
  }

  const openGifts = () => { setGiftOpen(true); if (myId) void supabase.from('coin_wallets').select('balance').eq('user_id', myId).maybeSingle().then(({data}) => setBalance(data ? Number(data.balance) : 0)); };

  return <SafeAreaView style={{ flex: 1, backgroundColor: '#050711' }}>
    <StatusBar hidden />
    <View style={{ flex: 1, backgroundColor: '#080B16' }} onTouchEnd={handleVideoTap}>
      {liveKitConnection ? <LiveKitRoom serverUrl={liveKitConnection.serverUrl} token={liveKitConnection.token} connect={true} audio={false} video={false} options={{adaptiveStream:true,dynacast:true}}><RemoteLiveVideo /></LiveKitRoom> : session?.stream_url ? <VideoView player={player} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" nativeControls={false} /> :
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          {loading ? <ActivityIndicator color={C.purple} size="large" /> : <><Ionicons name="radio" size={58} color={C.live}/><Text style={{ color: C.white, fontWeight: '900', fontSize: 21, marginTop: 16 }}>VORQYNE LIVE</Text><Text style={{ color: C.muted, textAlign: 'center', marginTop: 8 }}>Az élő videó streamje itt jelenik meg, amikor a közvetítő csatlakozik.</Text></>}
        </View>}
      {heartVisible && <Animated.View pointerEvents="none" style={{ position: 'absolute', left: '35%', top: '38%', transform: [{ scale: heartScale }] }}><Ionicons name="heart" size={112} color="#C084FC" /></Animated.View>}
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
        <TouchableOpacity onPress={openGifts}><Ionicons name="gift" size={30} color={C.purple}/><Text style={{ color: 'white', fontSize: 9 }}>Ajándék</Text></TouchableOpacity>
      </View>
      <View style={{ position: 'absolute', left: 12, right: 76, bottom: 22, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TouchableOpacity onPress={showComposer} activeOpacity={0.85} style={{ flex: 1, height: 43, borderRadius: 22, backgroundColor: '#111827B8', borderWidth: 1, borderColor: '#FFFFFF33', justifyContent: 'center', paddingHorizontal: 15 }}>
          <Text style={{ color: '#FFFFFFCC', fontSize: 13 }}>Írj egy kommentet…</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={openGifts} style={{ width: 43, height: 43, borderRadius: 22, backgroundColor: '#5B21B6CC', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="gift-outline" size={21} color="white"/></TouchableOpacity>
      </View>
      {inputOpen && <Animated.View style={{ position: 'absolute', top: 58, left: 12, right: 12, transform: [{ translateY: slide }], backgroundColor: '#111827E8', borderWidth: 1, borderColor: '#FFFFFF30', borderRadius: 18, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput autoFocus value={draft} onChangeText={setDraft} placeholder="Üzenet a LIVE-chatbe…" placeholderTextColor="#A6A1B3" multiline maxLength={300} returnKeyType="send" onSubmitEditing={send} style={{ flex: 1, color: 'white', maxHeight: 72, minHeight: 38, paddingHorizontal: 8, paddingVertical: 7, fontSize: 14 }} />
        <TouchableOpacity onPress={send} disabled={sending || !draft.trim()} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#7139C7', alignItems: 'center', justifyContent: 'center' }}>{sending ? <ActivityIndicator color="white"/> : <Ionicons name="send" size={18} color="white"/>}</TouchableOpacity>
        <TouchableOpacity onPress={hideComposer} style={{ padding: 5 }}><Ionicons name="close" size={20} color="#C4B5FD"/></TouchableOpacity>
      </Animated.View>}
      {giftOpen && <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '25%', minHeight: 180, maxHeight: 235, backgroundColor: '#111827F2', borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, borderColor: '#9B72D866', paddingHorizontal: 12, paddingTop: 9, paddingBottom: 7 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View><Text style={{ color: 'white', fontWeight: '900', fontSize: 14 }}>VORQYNE AJÁNDÉKOK</Text><Text style={{ color: '#D7C2FF', fontSize: 11, marginTop: 3 }}>Rendelkezésre áll: {balance === null ? '—' : balance.toLocaleString('hu-HU')} COIN</Text></View>
          <TouchableOpacity onPress={() => setGiftOpen(false)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF18', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={22} color="white"/></TouchableOpacity>
        </View>
        <FlatList horizontal data={gifts} keyExtractor={item => item.id} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingVertical: 9 }} renderItem={({item}) =>
          <TouchableOpacity onPress={() => setSelectedGift(item)} style={{ width: 88, borderRadius: 13, borderWidth: 1, borderColor: selectedGift?.id === item.id ? '#D8B4FE' : '#FFFFFF26', backgroundColor: selectedGift?.id === item.id ? '#6536A866' : '#FFFFFF0C', alignItems: 'center', justifyContent: 'center', padding: 7 }}>
            <GiftArtwork id={item.id} size={48} /><Text numberOfLines={1} style={{ color: 'white', fontWeight: '900', fontSize: 10, marginTop: 5 }}>{item.name}</Text><Text style={{ color: '#F6D77A', fontSize: 10, marginTop: 2 }}>{item.coin_cost.toLocaleString('hu-HU')} COIN</Text>
          </TouchableOpacity>} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <TouchableOpacity onPress={() => router.push('/wallet')} style={{ flex: 1, borderRadius: 12, borderWidth: 1, borderColor: '#A78BFA88', paddingVertical: 10, alignItems: 'center' }}><Text style={{ color: '#D8B4FE', fontWeight: '800', fontSize: 11 }}>COIN feltöltése</Text></TouchableOpacity>
          <TouchableOpacity onPress={sendGift} disabled={!selectedGift || giftSending} style={{ flex: 1.2, borderRadius: 12, backgroundColor: selectedGift && !giftSending ? '#7139C7' : '#49415A', paddingVertical: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 }}>{giftSending ? <ActivityIndicator color="white"/> : <Ionicons name="gift" size={15} color="white"/>}<Text style={{ color: 'white', fontWeight: '900', fontSize: 11 }}>Küldés</Text></TouchableOpacity>
        </View>
      </View>}
    </View>
  </SafeAreaView>;
}
