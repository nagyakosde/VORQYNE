import React, { useCallback, useEffect, useRef, useState } from 'react';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, FlatList, Keyboard, ActivityIndicator, Alert, Animated, StatusBar, Dimensions, BackHandler, Share, Image } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';
import { supabase } from './supabase';
import { loadAgeBand, canLiveOrPurchase, ADULT_ONLY_MESSAGE } from '@/lib/ageAssurance';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { setMiniLive } from '@/lib/miniLive';
import { GiftAnimationPreloader, GiftArtwork, GiftEffect, LiveTapLikeArtwork, giftAccent, giftRarity, isNormalGift } from '@/components/GiftArtwork';
import { mergeGiftCatalogue } from './lib/normalGifts';
import { appendGiftEffectQueue, canFinishGiftEffect, getGiftEffectDuration, type GiftEffectEvent } from './lib/giftEffectQueue';
import { BrandMark, CoinMark, Wordmark } from './Brand';
import { canAffordGiftCombo, getGiftComboCost } from './giftCombo';
import { OwnerModerationButton, useIsOwner } from '@/components/OwnerControls';
import { LiveKitRoom, VideoTrack, useTracks } from '@livekit/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Track } from 'livekit-client';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Path, Ellipse, Circle } from 'react-native-svg';

type ChatMessage = { id: string; user_id: string; body: string; created_at: string; username?: string; role?: string|null };
type LiveSession = { id: string; host_id: string; title: string; status: string; stream_url: string | null; current_viewers: number; likes_total: number };
type Gift = { id: string; name: string; emoji: string; coin_cost: number; rarity?: string; asset_url?: string | null };
type LiveKitConnection = { token: string; serverUrl: string; roomName: string; sessionId: string; canPublish: boolean };

function RemoteLiveVideo({error}:{error:string|null}){
  const tracks = useTracks([Track.Source.Camera]);
  const remoteTracks = tracks.filter(track => !track.participant.isLocal).slice(0,7); const remote = remoteTracks[0];
  const [waitingTooLong,setWaitingTooLong] = useState(false);
  useEffect(()=>{const timer=setTimeout(()=>setWaitingTooLong(true),15000);return()=>clearTimeout(timer);},[]);
  return <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#080B16'}}>
    {remote ? <View style={{flex:1,flexDirection:'row',flexWrap:'wrap'}}>{remoteTracks.map(t=><View key={t.participant.identity+t.source} style={{width:remoteTracks.length===1?'100%':'50%',height:remoteTracks.length<=2?'100%':remoteTracks.length<=4?'50%':'33.333%',borderWidth:1,borderColor:'#FFFFFF33'}}><VideoTrack trackRef={t} style={{width:'100%',height:'100%'}}/></View>)}</View> : <View style={{flex:1,alignItems:'center',justifyContent:'center',padding:28}}><Ionicons name="radio" size={54} color={C.live}/><Text style={{color:'white',marginTop:12,fontWeight:'800',textAlign:'center'}}>{error ? 'A videókapcsolat nem indítható el' : waitingTooLong ? 'A közvetítő kameraképe még nem érkezett meg' : 'Kapcsolódás az élő videóhoz…'}</Text>{!!error&&<Text style={{color:'#D6E5F2',fontSize:11,textAlign:'center',marginTop:8}}>{error}</Text>}{waitingTooLong&&!error&&<Text style={{color:'#BBAED0',fontSize:11,textAlign:'center',marginTop:8}}>Ellenőrizd, hogy a közvetítő LIVE-ja fut-e, és a kamerája be van-e kapcsolva.</Text>}</View>}
  </View>;
}

export default function LiveViewer() {
  const params = useLocalSearchParams<{ sessionId?: string }>();
  const sessionId = typeof params.sessionId === 'string' ? params.sessionId : '';
  const [session, setSession] = useState<LiveSession | null>(null);
  const [liveKitConnection, setLiveKitConnection] = useState<LiveKitConnection | null>(null);
  const [liveKitError, setLiveKitError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [inputOpen, setInputOpen] = useState(false);
  const [optionsOpen,setOptionsOpen]=useState(false);
  const [chatVisible,setChatVisible]=useState(true);
  const [hostProfile,setHostProfile]=useState<{username:string|null;display_name:string;avatar_url:string|null;role?:string|null}|null>(null);
  const [followingHost,setFollowingHost]=useState(false);
  const [followBusy,setFollowBusy]=useState(false);
  const [myId, setMyId] = useState<string | null>(null);
  const { isOwner } = useIsOwner();
  const [giftOpen, setGiftOpen] = useState(false);
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [selectedGift, setSelectedGift] = useState<Gift | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [unlimitedCoins, setUnlimitedCoins] = useState(false);
  const [giftSending, setGiftSending] = useState(false);
  const [giftQuantity, setGiftQuantity] = useState(1);
  const [giftEffectQueue, setGiftEffectQueue] = useState<GiftEffectEvent[]>([]);
  const [activeGiftEffect, setActiveGiftEffect] = useState<GiftEffectEvent | null>(null);
  const [displayedGiftEffectId, setDisplayedGiftEffectId] = useState<string | null>(null);
  const [preloadedGiftAssets, setPreloadedGiftAssets] = useState<string[]>([]);
  const [preloadTimedOutGiftAssets, setPreloadTimedOutGiftAssets] = useState<string[]>([]);
  const [preloadFailedGiftAssets, setPreloadFailedGiftAssets] = useState<Record<string, string>>({});
  const [preloadAttempts, setPreloadAttempts] = useState<Record<string, number>>({});
  const activeGiftEffectIdRef = useRef<string | null>(null);
  const [likeBursts, setLikeBursts] = useState<Array<{id:number;x:number;y:number;progress:Animated.Value;opacity:Animated.Value}>>([]);
  const burstId = useRef(0);
  const slide = useRef(new Animated.Value(-72)).current;
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const giftListRef = useRef<FlatList<Gift>>(null);
  const screen = Dimensions.get('window');
  const insets = useSafeAreaInsets();
  const seenGiftEventIds = useRef<Set<string>>(new Set());

  const leaveLiveViewer = useCallback(() => {
    setLeaving(true);
    setLiveKitConnection(null);
    setMiniLive({ sessionId, host: hostProfile?.display_name || hostProfile?.username || 'VORQYNE LIVE' });
    setTimeout(() => { if (router.canGoBack()) router.back(); else router.replace('/live'); }, 900);
  }, [sessionId, hostProfile]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      leaveLiveViewer();
      return true;
    });
    return () => subscription.remove();
  }, [leaveLiveViewer]);

  const finishGiftEffect = useCallback((eventId: string) => {
    if (!canFinishGiftEffect(activeGiftEffectIdRef.current, eventId)) return;
    activeGiftEffectIdRef.current = null;
    setActiveGiftEffect(current => current?.id === eventId ? null : current);
    setDisplayedGiftEffectId(null);
  }, []);

  const handleGiftEffectDisplay = useCallback((eventId: string) => {
    if (activeGiftEffectIdRef.current === eventId) setDisplayedGiftEffectId(eventId);
  }, []);

  const handleGiftEffectError = useCallback((eventId: string, message: string) => {
    console.warn('[GiftEffectMetrics] playback failed', eventId, message);
    finishGiftEffect(eventId);
  }, [finishGiftEffect]);

  function showGiftCelebration(gift: Gift, quantity: number, eventId: string) {
    setGiftEffectQueue(current => appendGiftEffectQueue(current, {
      id: eventId,
      giftId: gift.id,
      giftName: gift.name,
      quantity,
      receivedAt: Date.now(),
      assetUrl: gift.asset_url ?? null,
      rarity: gift.rarity,
    }));
  }

  useEffect(() => {
    if (activeGiftEffect || giftEffectQueue.length === 0) return;
    const [next, ...remaining] = giftEffectQueue;
    activeGiftEffectIdRef.current = next.id;
    setActiveGiftEffect(next);
    setDisplayedGiftEffectId(null);
    setGiftEffectQueue(remaining);
  }, [activeGiftEffect, giftEffectQueue]);

  // A display callback starts the exact effect-duration timer. This fallback
  // prevents a failed native image load from leaving the queue blocked forever.
  useEffect(() => {
    if (!activeGiftEffect) return;
    const eventId = activeGiftEffect.id;
    const fallback = setTimeout(() => finishGiftEffect(eventId), getGiftEffectDuration(activeGiftEffect.giftName) + 5000);
    return () => clearTimeout(fallback);
  }, [activeGiftEffect?.id, finishGiftEffect]);

  useEffect(() => {
    if (!activeGiftEffect || displayedGiftEffectId !== activeGiftEffect.id) return;
    const eventId = activeGiftEffect.id;
    const timer = setTimeout(() => finishGiftEffect(eventId), getGiftEffectDuration(activeGiftEffect.giftName));
    return () => clearTimeout(timer);
  }, [activeGiftEffect?.id, displayedGiftEffectId, finishGiftEffect]);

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
    if (live?.host_id) {
      const [{data:host},{data:relation}] = await Promise.all([
        supabase.from('profiles').select('username,display_name,avatar_url,role').eq('id',live.host_id).maybeSingle(),
        auth.user && auth.user.id!==live.host_id ? supabase.from('follows').select('follower_id').eq('follower_id',auth.user.id).eq('following_id',live.host_id).maybeSingle() : Promise.resolve({data:null}),
      ]);
      if (host) setHostProfile(host as any);
      setFollowingHost(!!relation);
    }
    setLiveKitError(null);
    if (live?.status === 'live' && auth.user) {
      const { data: liveKit, error: tokenError } = await supabase.functions.invoke('livekit-token', { body: { action: 'join', sessionId } });
      if (!tokenError && liveKit?.token && liveKit?.serverUrl) setLiveKitConnection(liveKit as LiveKitConnection);
      else {
        const reason = tokenError?.message || liveKit?.error || 'A LiveKit nem adott vissza csatlakozási tokent.';
        setLiveKitError(reason);
        console.warn('LiveKit viewer token:', reason);
      }
    } else if (live?.status === 'live' && !auth.user) {
      setLiveKitError('A LIVE-videó megtekintéséhez be kell jelentkezni.');
    }
    const chatRows=(chat ?? []) as ChatMessage[]; const chatIds=[...new Set(chatRows.map(r=>r.user_id))]; if(chatIds.length){const {data:chatProfiles}=await supabase.from('profiles').select('id,username,display_name,role').in('id',chatIds); const byId=new Map((chatProfiles??[]).map((p:any)=>[p.id,p])); chatRows.forEach(r=>{const p:any=byId.get(r.user_id); r.username=formatProfileHandle(p); r.role=p?.role||null;});} setMessages(chatRows);
    setMyId(auth.user?.id ?? null);
    if (auth.user) {
      const [{ data: wallet }, { data: catalogue }] = await Promise.all([
        supabase.from('coin_wallets').select('*').eq('user_id', auth.user.id).maybeSingle(),
        supabase.from('gifts').select('id,name,emoji,coin_cost,rarity,asset_url').eq('active', true).order('sort_order'),
      ]);
      setBalance(wallet ? Number(wallet.balance) : 0);
      setUnlimitedCoins(!!wallet?.unlimited);
      setGifts(mergeGiftCatalogue((catalogue ?? []) as Gift[]) as Gift[]);
    }
    setLoading(false);
  }, [sessionId]);

  useEffect(() => { load().catch(error => { setLoading(false); Alert.alert('LIVE', error instanceof Error ? error.message : 'Nem sikerült betölteni az élő adást.'); }); }, [load]);
  useEffect(() => {
    if (!sessionId) return;
    const channel = supabase.channel('live-chat-' + sessionId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'live_chat_messages', filter: 'live_session_id=eq.' + sessionId }, payload => {
        const row = payload.new as ChatMessage;
        void supabase.from('profiles').select('username,display_name,role').eq('id',row.user_id).maybeSingle().then(({data:p})=>{row.username=formatProfileHandle(p as any); row.role=(p as any)?.role||null; setMessages(current => [row, ...current.filter(x=>x.id!==row.id).slice(0, 79)]);});
      }).subscribe();
    const statsChannel = supabase.channel('live-stats-' + sessionId)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'live_sessions', filter: 'id=eq.' + sessionId }, payload => {
        const row = payload.new as Partial<LiveSession>;
        setSession(current => current ? { ...current, current_viewers: row.current_viewers ?? current.current_viewers, likes_total: row.likes_total ?? current.likes_total, status: row.status ?? current.status } : current);
      }).subscribe();
    const giftChannel = supabase.channel('live-gifts-' + sessionId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'gift_events', filter: 'live_session_id=eq.' + sessionId }, async payload => {
        const event = payload.new as { id: string; gift_id: string; quantity: number };
        if (!event.id || seenGiftEventIds.current.has(event.id)) return;
        seenGiftEventIds.current.add(event.id);
        const { data: gift } = await supabase.from('gifts')
          .select('id,name,emoji,coin_cost,rarity,asset_url')
          .eq('id', event.gift_id)
          .maybeSingle();
        if (gift) showGiftCelebration(gift as Gift, event.quantity, event.id);
      }).subscribe();
    return () => {
      void supabase.removeChannel(channel);
      void supabase.removeChannel(statsChannel);
      void supabase.removeChannel(giftChannel);
    };
  }, [sessionId]);

  async function toggleFollowHost() {
    if (!session?.host_id || followBusy) return;
    if (!myId) { Alert.alert('Bejelentkezés szükséges','A követéshez jelentkezz be.'); return; }
    if (myId===session.host_id) return;
    const next=!followingHost; setFollowBusy(true); setFollowingHost(next);
    const result=next
      ? await supabase.from('follows').insert({follower_id:myId,following_id:session.host_id})
      : await supabase.from('follows').delete().eq('follower_id',myId).eq('following_id',session.host_id);
    setFollowBusy(false);
    if (result.error) { setFollowingHost(!next); Alert.alert('Követés',result.error.message); }
  }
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
    if (!canLiveOrPurchase(await loadAgeBand())) { Alert.alert('18+ funkció', ADULT_ONLY_MESSAGE); return; }
    if (session.host_id === myId) { Alert.alert('Ajándék', 'Saját magadnak nem küldhetsz ajándékot.'); return; }
    const totalCost = getGiftComboCost(selectedGift.coin_cost, giftQuantity);
    if (!canAffordGiftCombo(balance, selectedGift.coin_cost, giftQuantity, unlimitedCoins)) { Alert.alert('Kevés COIN', 'Ehhez a kombóhoz nincs elegendő COIN az egyenlegeden.'); return; }
    setGiftSending(true);
    const { data: giftEventId, error } = await supabase.rpc('send_gift', { p_receiver_id: session.host_id, p_gift_id: selectedGift.id, p_quantity: giftQuantity, p_live_session_id: session.id });
    if (error) Alert.alert('Ajándékküldés', error.message);
    else {
      if (!unlimitedCoins) setBalance(value => Math.max(0, (value ?? 0) - totalCost));
      setGiftOpen(false);
      // Show the sender's premium effect immediately from the authoritative
      // RPC result instead of depending solely on Realtime delivery. Marking
      // the event as seen prevents the later INSERT echo from replaying it.
      const eventId = typeof giftEventId === 'string' && giftEventId ? giftEventId : `local-${Date.now()}`;
      seenGiftEventIds.current.add(eventId);
      showGiftCelebration(selectedGift, giftQuantity, eventId);
    }
    setGiftSending(false);
  }

  function spawnVLike(x: number, y: number) {
    const id = ++burstId.current;
    const progress = new Animated.Value(0);
    const opacity = new Animated.Value(0);
    setLikeBursts(current => [...current.slice(-23), { id, x, y, progress, opacity }]);
    Animated.parallel([
      Animated.timing(progress, { toValue: 1, duration: 1386, useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 110, useNativeDriver: true }),
        Animated.delay(956),
        Animated.timing(opacity, { toValue: 0, duration: 320, useNativeDriver: true }),
      ]),
    ]).start(() => setLikeBursts(current => current.filter(item => item.id !== id)));
  }

  function handleVideoTap(event: any) {
    const { locationX, locationY } = event.nativeEvent;
    const { width, height } = screen;
    // Leave the header, action rail, bottom chat composer and open sheets to their own controls.
    if (locationY < 70 || (locationX > width - 78 && locationY > height - 220) || locationY > height - 78) return;
    if (giftOpen || inputOpen) return;
    spawnVLike(locationX, locationY);
    if (myId && sessionId) void supabase.rpc('send_live_heart', { p_live_session_id: sessionId }).then(({ error }) => { if (error) console.warn('LIVE like:', error.message); });
  }

  const selectGift = (gift: Gift) => {
    setSelectedGift(gift);
    const giftName = gift.name.toLowerCase();
    if (preloadFailedGiftAssets[giftName]) {
      setPreloadFailedGiftAssets(current => {
        const next = { ...current };
        delete next[giftName];
        return next;
      });
      setPreloadTimedOutGiftAssets(current => current.filter(name => name !== giftName));
      setPreloadAttempts(current => ({ ...current, [giftName]: (current[giftName] ?? 0) + 1 }));
    }
  };

  const openGifts = () => {
    setGiftOpen(true);
    void supabase.from('gifts').select('id,name,emoji,coin_cost,rarity,asset_url').eq('active', true).order('sort_order')
      .then(({ data }) => { if (data) setGifts(mergeGiftCatalogue(data as Gift[]) as Gift[]); });
    if (myId) void supabase.from('coin_wallets').select('*').eq('user_id', myId).maybeSingle().then(({data}) => { setBalance(data ? Number(data.balance) : 0); setUnlimitedCoins(!!data?.unlimited); });
    if (selectedGift) {
      const index = gifts.findIndex(item => item.id === selectedGift.id);
      if (index >= 0) requestAnimationFrame(() => giftListRef.current?.scrollToIndex({ index, animated: false, viewPosition: 0.5 }));
    }
  };

  const selectedGiftKey = selectedGift?.name.toLowerCase() ?? '';
  const selectedGiftPreloadFailed = !!preloadFailedGiftAssets[selectedGiftKey];
  const selectedGiftReadyToSend = !!selectedGift &&
    (preloadedGiftAssets.includes(selectedGiftKey) || preloadTimedOutGiftAssets.includes(selectedGiftKey) || selectedGiftPreloadFailed);

  if (session && session.status !== 'live') return <SafeAreaView style={{flex:1,backgroundColor:'#050711',alignItems:'center',justifyContent:'center',padding:28}}><BrandMark size={76}/>{session.status==='paused'&&<><Text style={{fontSize:64,marginTop:10}}>☕</Text><Text style={{color:'#BCD4E9',marginTop:8}}>♨️ ♨️ ♨️</Text></>}<Text style={{color:'white',fontWeight:'900',fontSize:20,marginTop:16,textAlign:'center'}}>{session.status==='paused'?'Az adás szünetel technikai okok miatt':'Az adás véget ért'}</Text><TouchableOpacity onPress={()=>router.replace('/live')} style={{marginTop:22,paddingHorizontal:22,paddingVertical:13,borderRadius:999,backgroundColor:'#23272F'}}><Text style={{color:'white',fontWeight:'900'}}>Vissza a LIVE közösséghez</Text></TouchableOpacity></SafeAreaView>;
  if (leaving) return <SafeAreaView style={{flex:1,backgroundColor:'#050711',alignItems:'center',justifyContent:'center'}}><ActivityIndicator color={C.purple} size='large'/><Text style={{color:'white',fontWeight:'800',marginTop:14}}>Kilépés a LIVE-ból…</Text></SafeAreaView>;
  return <SafeAreaView style={{ flex: 1, backgroundColor: '#050711' }}>
    <StatusBar hidden />
    <View style={{ flex: 1, backgroundColor: '#080B16' }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} onTouchEnd={handleVideoTap}>
      {liveKitConnection ? <LiveKitRoom serverUrl={liveKitConnection.serverUrl} token={liveKitConnection.token} connect={true} audio={false} video={false} options={{adaptiveStream:true,dynacast:true}}><RemoteLiveVideo error={liveKitError} /></LiveKitRoom> :
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          {loading ? <ActivityIndicator color={C.purple} size="large" /> : <><BrandMark size={76}/><View style={{marginTop:14}}><Wordmark compact/></View><Text style={{color:'#BCD4E9',fontSize:10,fontWeight:'800',letterSpacing:2.5,marginTop:5}}>LIVE</Text><Text style={{ color: C.muted, textAlign: 'center', marginTop: 11 }}>{liveKitError || 'Az élő videó streamje itt jelenik meg, amikor a közvetítő csatlakozik.'}</Text></>}
        </View>}
      </View>
      {['tap-like', ...(selectedGift ? [selectedGift.name.toLowerCase()] : [])].filter((giftName,index,all)=>all.indexOf(giftName)===index).map(giftName => (
        <GiftAnimationPreloader
          key={giftName + '-' + (preloadAttempts[giftName] ?? 0)}
          giftName={giftName}
          onReady={info => {
            if (info.isAnimated || isNormalGift(giftName)) {
              setPreloadedGiftAssets(current => current.includes(giftName) ? current : [...current, giftName]);
              setPreloadTimedOutGiftAssets(current => current.filter(name => name !== giftName));
              setPreloadFailedGiftAssets(current => {
                if (!current[giftName]) return current;
                const next = { ...current };
                delete next[giftName];
                return next;
              });
            } else {
              setPreloadedGiftAssets(current => current.filter(name => name !== giftName));
              setPreloadFailedGiftAssets(current => ({ ...current, [giftName]: 'Az ajándék animációja nem animált WebP.' }));
            }
            console.info('[GiftEffectMetrics] gift preload', JSON.stringify({giftName,...info}));
          }}
          onTimeout={() => {
            setPreloadTimedOutGiftAssets(current => current.includes(giftName) ? current : [...current, giftName]);
            console.warn('[GiftEffectMetrics] gift preload timed out; sending remains available', giftName);
          }}
          onError={message => {
            setPreloadedGiftAssets(current => current.filter(name => name !== giftName));
            setPreloadTimedOutGiftAssets(current => current.filter(name => name !== giftName));
            setPreloadFailedGiftAssets(current => ({ ...current, [giftName]: message }));
            console.warn('[GiftEffectMetrics] gift preload failed', giftName, message);
          }}
        />
      ))}
      {activeGiftEffect && <View pointerEvents="none" style={{position:'absolute',top:activeGiftEffect.giftName.toLowerCase()==='nexus'?'4%':'13%',left:0,right:0,alignItems:'center',zIndex:30}}>
        <GiftEffect
          key={activeGiftEffect.id}
          eventId={activeGiftEffect.id}
          id={activeGiftEffect.giftId}
          name={activeGiftEffect.giftName}
          quantity={activeGiftEffect.quantity}
          assetUrl={activeGiftEffect.assetUrl}
          rarity={activeGiftEffect.rarity}
          onDisplay={() => handleGiftEffectDisplay(activeGiftEffect.id)}
          onError={message => handleGiftEffectError(activeGiftEffect.id, message)}
        />
      </View>}
      {likeBursts.map(burst => <Animated.View key={burst.id} pointerEvents="none" style={{position:'absolute',left:burst.x-58,top:burst.y-58,width:116,height:116,alignItems:'center',justifyContent:'center',opacity:burst.opacity,transform:[{translateY:burst.progress.interpolate({inputRange:[0,1],outputRange:[0,-188]})},{translateX:burst.progress.interpolate({inputRange:[0,1],outputRange:[0,burst.id%2===0?28:-24]})},{scale:burst.progress.interpolate({inputRange:[0,0.16,0.4,1],outputRange:[0.12,1.22,1.04,0.68]})},{rotate:burst.progress.interpolate({inputRange:[0,0.5,1],outputRange:['-17deg','8deg','-7deg']})}]}}>
        <LiveTapLikeArtwork size={116}/>
      </Animated.View>)}
            <View style={{ position: 'absolute', top: 10, left: 14, right: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Visszalépés az előző ablakra" onPress={leaveLiveViewer} style={{ flexDirection:'row', alignItems:'center', gap:4, paddingHorizontal:12, paddingVertical:9, borderRadius:30, backgroundColor:'#0B0D1BE6', borderWidth:1, borderColor:'#FFFFFF55' }}><Ionicons name="chevron-back" size={22} color="white"/><Text style={{color:'white',fontWeight:'900',fontSize:12}}>Minimalizálás</Text></TouchableOpacity>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#0009', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 }}>
          <View style={{flexDirection:'row',alignItems:'center',gap:5}}><View style={{ width: 7, height: 7, borderRadius: 5, backgroundColor: '#FF315A' }}/><Text style={{ color: 'white', fontWeight: '900', fontSize: 11 }}>LIVE</Text></View>
          <View style={{width:1,height:14,backgroundColor:'#FFFFFF35'}}/>
          <View style={{flexDirection:'row',alignItems:'center',gap:4}}><Ionicons name="eye-outline" size={14} color="white"/><Text style={{ color: 'white', fontSize: 11 }}>{session?.current_viewers ?? 0}</Text></View>
          <View style={{flexDirection:'row',alignItems:'center',gap:4}}><Ionicons name="sparkles" size={14} color="#BCD5EA"/><Text style={{ color: '#DFEBF5', fontSize: 11,fontWeight:'900' }}>{(session?.likes_total ?? 0).toLocaleString('hu-HU')}</Text></View>
        </View>
      </View>
      {session?.host_id && <View style={{position:'absolute',top:62,left:14,flexDirection:'row',alignItems:'center',gap:9,backgroundColor:'#0B0D1BD9',borderWidth:1,borderColor:'#A3C5E266',borderRadius:24,padding:5,paddingRight:6}}>
        <TouchableOpacity accessibilityLabel="Élőző profilja" onPress={()=>router.push({pathname:'/creator-profile',params:{userId:session.host_id}})} style={{flexDirection:'row',alignItems:'center',gap:8}}>
          <AvatarWithFrame size={38} uri={hostProfile?.avatar_url} name={hostProfile?.display_name||hostProfile?.username} userId={session.host_id}/>
          <View><Text numberOfLines={1} style={{color:'white',fontWeight:'900',fontSize:12,maxWidth:120}}>{hostProfile?.display_name||'VORQYNE élőző'}</Text><View style={{flexDirection:'row',alignItems:'center',gap:5}}><Text numberOfLines={1} style={{color:'#BCD4E9',fontSize:10,maxWidth:120}}>{formatProfileHandle(hostProfile)}</Text><VerifiedBadge role={hostProfile?.role} height={15}/><LevelBadge level={0} compact role={hostProfile?.role}/><OwnerBadge role={hostProfile?.role} height={15}/></View></View>
        </TouchableOpacity>
        {myId!==session.host_id && <TouchableOpacity accessibilityLabel={followingHost?'Követés leállítása':'Élőző követése'} disabled={followBusy} onPress={toggleFollowHost} style={{backgroundColor:followingHost?'#FFFFFF22':'#CA9721',borderRadius:17,paddingHorizontal:12,paddingVertical:8,opacity:followBusy?.6:1}}><Text style={{color:'white',fontWeight:'900',fontSize:11}}>{followingHost?'Követed':'Követés'}</Text></TouchableOpacity>}
      </View>}
      {chatVisible && <View style={{ position: 'absolute', left: 12, right: 76, bottom: 92 + insets.bottom, maxHeight: 220 }}>
        <FlatList ref={listRef} data={messages} keyExtractor={item => item.id} inverted contentContainerStyle={{ paddingTop: 8 }} showsVerticalScrollIndicator={false} renderItem={({ item }) =>
          <View style={{ alignSelf: 'flex-start', maxWidth: '100%', backgroundColor: '#101522A8', borderRadius: 13, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 5 }}>
            <View style={{flexDirection:'row',alignItems:'center',gap:5,flexWrap:'wrap'}}><Text style={{ color: '#D4E3F1', fontSize: 11, fontWeight: '900' }}>{item.username || 'VORQYNE-tag'}</Text><VerifiedBadge role={item.role} height={14}/><LevelBadge level={0} compact role={item.role}/><OwnerBadge role={item.role} height={14}/><Text style={{ color: 'white', fontSize: 11 }}>{item.body}</Text></View>
          </View>} />
      </View>}
      <View style={{ position: 'absolute', right: 12, bottom: 100 + insets.bottom, alignItems: 'center', gap: 17 }}>
        <TouchableOpacity accessibilityLabel="Közvetítő profilja" onPress={() => session?.host_id && router.push({pathname:'/creator-profile',params:{userId:session.host_id}})} style={{alignItems:'center'}}><Ionicons name="person-circle-outline" size={30} color="white"/><Text style={{ color: 'white', fontSize: 9 }}>Profil</Text></TouchableOpacity>
        <TouchableOpacity accessibilityLabel="LIVE ranglista" onPress={() => router.push('/live')} style={{alignItems:'center'}}><Ionicons name="trophy-outline" size={27} color="white"/><Text style={{ color: 'white', fontSize: 9 }}>TOP</Text></TouchableOpacity>
        <TouchableOpacity accessibilityLabel="Ajándék küldése" onPress={openGifts} style={{alignItems:'center'}}><Ionicons name="gift" size={30} color={C.purple}/><Text style={{ color: 'white', fontSize: 9 }}>Ajándék</Text></TouchableOpacity>
        <TouchableOpacity accessibilityLabel="LIVE lehetőségek" onPress={() => setOptionsOpen(value=>!value)} style={{alignItems:'center'}}><Ionicons name="ellipsis-horizontal-circle-outline" size={29} color="white"/><Text style={{ color: 'white', fontSize: 9 }}>Több</Text></TouchableOpacity>
      </View>
      {optionsOpen && <View style={{position:'absolute',right:58,bottom:100+insets.bottom,width:218,backgroundColor:'#0B0D1BF2',borderWidth:1,borderColor:'#A3C5E288',borderRadius:22,padding:10,gap:4}}>
        <Text style={{color:'white',fontWeight:'900',fontSize:13,padding:6}}>LIVE lehetőségek</Text>
        {[
          ['share-social-outline','Megosztás',async()=>{setOptionsOpen(false);await Share.share({message:'Csatlakozz ehhez a VORQYNE LIVE közvetítéshez!'});}],
          [chatVisible?'eye-off-outline':'eye-outline',chatVisible?'Chat elrejtése':'Chat megjelenítése',()=>{setChatVisible(value=>!value);setOptionsOpen(false);}],
          ['wallet-outline','COIN pénztárca',()=>{setOptionsOpen(false);router.push('/wallet');}],
          ['gift-outline','LIVE ajándékok',()=>{setOptionsOpen(false);router.push('/gifts');}],
          ['people-outline','Vendégek',()=>{setOptionsOpen(false);router.push('/live-guests');}],
          ['flag-outline','Jelentés',()=>{setOptionsOpen(false);Alert.alert('Jelentés','Köszönjük, a jelentést rögzítettük ellenőrzésre.');}],
        ].map(([icon,label,action]:any)=><TouchableOpacity key={label} onPress={action} style={{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:8,paddingVertical:9,borderRadius:13,backgroundColor:'#FFFFFF0D'}}><Ionicons name={icon} size={19} color="#C5DAED"/><Text style={{color:'white',fontSize:12,fontWeight:'800'}}>{label}</Text></TouchableOpacity>)}
        {isOwner && session?.host_id && session.host_id !== myId && <OwnerModerationButton targetUserId={session.host_id} targetName={hostProfile?.display_name || hostProfile?.username || undefined} mode="live" sessionId={session.id} label="OWNER · LIVE leállítása / tiltása" onDone={() => setOptionsOpen(false)} />}
      </View>}
      <View style={{ position: 'absolute', left: 12, right: 76, bottom: 22 + insets.bottom, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TouchableOpacity onPress={showComposer} activeOpacity={0.85} style={{ flex: 1, height: 43, borderRadius: 22, backgroundColor: '#111827B8', borderWidth: 1, borderColor: '#FFFFFF33', justifyContent: 'center', paddingHorizontal: 15 }}>
          <Text style={{ color: '#FFFFFFCC', fontSize: 13 }}>Írj egy kommentet…</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={openGifts} style={{ width: 43, height: 43, borderRadius: 22, backgroundColor: '#346FA3CC', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="gift-outline" size={21} color="white"/></TouchableOpacity>
      </View>
      {inputOpen && <Animated.View style={{ position: 'absolute', top: 58, left: 12, right: 12, transform: [{ translateY: slide }], backgroundColor: '#111827E8', borderWidth: 1, borderColor: '#FFFFFF30', borderRadius: 18, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput autoFocus value={draft} onChangeText={setDraft} placeholder="Üzenet a LIVE-chatbe…" placeholderTextColor="#A6A1B3" multiline maxLength={300} returnKeyType="send" onSubmitEditing={send} style={{ flex: 1, color: 'white', maxHeight: 72, minHeight: 38, paddingHorizontal: 8, paddingVertical: 7, fontSize: 14 }} />
        <TouchableOpacity onPress={send} disabled={sending || !draft.trim()} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#23272F', alignItems: 'center', justifyContent: 'center' }}>{sending ? <ActivityIndicator color="white"/> : <Ionicons name="send" size={18} color="white"/>}</TouchableOpacity>
        <TouchableOpacity onPress={hideComposer} style={{ padding: 5 }}><Ionicons name="close" size={20} color="#C5DAED"/></TouchableOpacity>
      </Animated.View>}
      {giftOpen && <LinearGradient
        colors={['#172837', '#111827F5', '#090B16']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom, height: '54%', minHeight: 390, maxHeight: 470, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderColor: '#A8C7E388', paddingHorizontal: 13, paddingTop: 12, paddingBottom: 9, overflow: 'hidden' }}
      >
        <View style={{ position: 'absolute', top: -72, right: -38, width: 190, height: 190, borderRadius: 100, backgroundColor: '#C9A24B22' }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: 'white', fontWeight: '900', fontSize: 15, letterSpacing: 0.8 }}>AJÁNDÉK KÜLDÉSE</Text>
            <Text style={{ color: '#BFD6EB', fontSize: 10, marginTop: 3 }}>Küldj LIVE ajándékot az élőzőnek COIN-ért</Text>
          </View>
          <View style={{ backgroundColor: '#080B16AA', borderWidth: 1, borderColor: '#A3C5E266', borderRadius: 15, paddingHorizontal: 10, paddingVertical: 7, marginRight: 8, flexDirection:'row', alignItems:'center', gap:5 }}>
            <CoinMark size={15}/>
            <Text style={{ color: '#E2EDF6', fontSize: 10, fontWeight: '900' }}>{unlimitedCoins ? '∞' : balance === null ? '—' : balance.toLocaleString('hu-HU')} COIN</Text>
          </View>
          <TouchableOpacity onPress={() => setGiftOpen(false)} style={{ width: 33, height: 33, borderRadius: 17, backgroundColor: '#FFFFFF18', borderWidth: 1, borderColor: '#FFFFFF22', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={21} color="white"/></TouchableOpacity>
        </View>
        {selectedGift && <View style={{marginTop:12,borderRadius:22,borderWidth:1,borderColor:giftAccent(selectedGift.id,selectedGift.name)+'99',backgroundColor:'#080B16B8',padding:12,flexDirection:'row',alignItems:'center',gap:12,overflow:'hidden'}}>
          <View style={{position:'absolute',right:-28,top:-42,width:130,height:130,borderRadius:65,backgroundColor:giftAccent(selectedGift.id,selectedGift.name)+'33'}}/>
          <GiftArtwork id={selectedGift.id} name={selectedGift.name} size={82} assetUrl={selectedGift.asset_url} rarity={selectedGift.rarity}/>
          <View style={{flex:1}}>
            <Text style={{color:'#D6E5F2',fontSize:9,fontWeight:'900',letterSpacing:1.6}}>KIEMELT LIVE AJÁNDÉK</Text>
            <Text style={{color:'white',fontWeight:'900',fontSize:22,marginTop:3}}>{selectedGift.name}</Text>
            <Text style={{color:'#BCD4E9',fontSize:11,marginTop:3}}>{hostProfile?.display_name ? hostProfile.display_name+' kapja meg' : 'Az élőző kapja meg'} · {selectedGift.coin_cost.toLocaleString('hu-HU')} COIN</Text>
          </View>
          <AvatarWithFrame size={42} uri={hostProfile?.avatar_url} name={hostProfile?.display_name||hostProfile?.username} userId={session?.host_id}/>
        </View>}
        <FlatList
          ref={giftListRef}
          horizontal
          data={gifts}
          keyExtractor={item => item.id}
          getItemLayout={(_, index) => ({ length: 95, offset: 95 * index, index })}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 9, paddingVertical: 12, paddingHorizontal: 1 }}
          renderItem={({item}) => {
            const accent = giftAccent(item.id, item.name);
            const selected = selectedGift?.id === item.id;
            return <TouchableOpacity
              onPress={() => selectGift(item)}
              activeOpacity={0.86}
              style={{
                width: 86, minHeight: 112, borderRadius: 17,
                borderWidth: selected ? 1.8 : 1,
                borderColor: selected ? accent : '#FFFFFF2B',
                backgroundColor: selected ? accent + '20' : '#FFFFFF0A',
                alignItems: 'center', justifyContent: 'center', padding: 8,
                shadowColor: accent, shadowOpacity: selected ? 0.55 : 0.08,
                shadowRadius: selected ? 13 : 3, shadowOffset: { width: 0, height: 0 },
                elevation: selected ? 8 : 2,
              }}
            >
              <GiftArtwork id={item.id} name={item.name} size={48} assetUrl={item.asset_url} rarity={item.rarity} />
              <Text numberOfLines={2} style={{ color: 'white', fontWeight: '900', fontSize: 9, marginTop: 7, textAlign: 'center', minHeight: 22 }}>{item.name}</Text>
              <Text style={{ color: accent, fontSize: 8, fontWeight: '900', letterSpacing: 0.6, marginTop: 2 }}>{giftRarity(item.id,item.name,item.rarity)}</Text>
              <View style={{ flexDirection:'row', alignItems:'center', gap:3, marginTop:3 }}><CoinMark size={12}/><Text style={{ color: '#F6D77A', fontSize: 10, fontWeight: '900' }}>{item.coin_cost.toLocaleString('hu-HU')} COIN</Text></View>
            </TouchableOpacity>;
          }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ color: '#BFD6EB', fontSize: 10, fontWeight: '900', letterSpacing: 0.8 }}>AJÁNDÉK-KOMBÓ</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[1, 3, 5].map(quantity => <TouchableOpacity key={quantity} onPress={() => setGiftQuantity(quantity)} style={{ minWidth: 39, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 11, backgroundColor: giftQuantity === quantity ? '#C9A24B' : '#FFFFFF0C', borderWidth: 1, borderColor: giftQuantity === quantity ? '#DFEBF5' : '#FFFFFF26', alignItems: 'center' }}><Text style={{ color: 'white', fontSize: 10, fontWeight: '900' }}>×{quantity}</Text></TouchableOpacity>)}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <TouchableOpacity onPress={() => router.push('/wallet')} style={{ flex: 0.9, borderRadius: 13, borderWidth: 1, borderColor: '#A3C5E288', backgroundColor: '#FFFFFF08', paddingVertical: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 5 }}>
            <Ionicons name="wallet-outline" size={15} color="#C5DAED"/>
            <Text style={{ color: '#C5DAED', fontWeight: '900', fontSize: 10 }}>COIN</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={sendGift} disabled={!selectedGiftReadyToSend || giftSending} style={{ flex: 1.4, borderRadius: 13, backgroundColor: selectedGiftReadyToSend && !giftSending ? '#C9A24B' : '#49415A', borderWidth: 1, borderColor: selectedGift ? '#C5DAED' : '#FFFFFF20', paddingVertical: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
            {giftSending ? <ActivityIndicator color="white"/> : <Ionicons name="gift" size={16} color="white"/>}
            <Text numberOfLines={1} style={{ color: 'white', fontWeight: '900', fontSize: 11 }}>{selectedGift ? (!selectedGiftReadyToSend ? 'Animáció betöltése…' : 'Küldés az élőzőnek · ' + (selectedGift.coin_cost * giftQuantity).toLocaleString('hu-HU') + ' COIN · ×' + giftQuantity) : 'Válassz ajándékot'}</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>}
    </View>
  </SafeAreaView>;
}
