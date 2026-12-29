import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Image, TouchableOpacity, SafeAreaView, StatusBar, Share, Alert, ActivityIndicator, PanResponder, Dimensions, AppState } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { C } from '@/lib/theme';
import { PrimaryNav } from '@/components/PrimaryNav';
import { VideoActionRail } from '@/components/VideoActionRail';
import { ownerDeleteVideo, useIsOwner } from '@/components/OwnerControls';
import { vorqyneMovie, vorqyneMovie2 } from '@/components/PremiumArtwork';
import { vorqyneMovie3 } from '@/components/VorqyneMovie3';
import { vorqyneMovie4 } from '@/components/VorqyneMovie4';
import { supabase } from './supabase';
import { loadOwnerVideoStates } from '@/lib/ownerVideos';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import { shouldCaptureVideoSwipe, videoSwipeDirection } from './lib/videoSwipe';

// Profilvideók saját lejátszófelülete (Ákos kérése, 2026-12-26):
// profilból megnyitva nem ugrik Főoldalra, vissza gombbal profilba tér.
// Ajándék ikon nincs: ajándék csak LIVE adásban küldhető.
const movieSources = [vorqyneMovie, vorqyneMovie2, vorqyneMovie3, vorqyneMovie4];

type Item = {
  key: string;
  postId: string | null;
  movieIndex: number | null;
  title: string;
  author: string;
  authorId: string | null;
  avatar: string | null;
  verified: boolean;
  canEdit: boolean;
  mediaUrl: string | null;
  mediaType: string;
  thumbnailUrl: string | null;
};

export default function ProfileVideo() {
  const params = useLocalSearchParams<{ movieIndex?: string; postId?: string; userId?: string }>();
  const [items, setItems] = useState<Item[]>([]);
  const { isOwner } = useIsOwner();
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [paused, setPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const player = useVideoPlayer('', instance => { instance.loop = true; instance.muted = false; instance.volume = 1; });
  const moviePlayer = useVideoPlayer(vorqyneMovie as any, instance => { instance.loop = true; instance.muted = false; instance.volume = 1; });
  const item = items[index] ?? null;
  const wasPlayingRef = useRef(false);
  const focusedRef = useRef(true);
  useFocusEffect(useCallback(() => { focusedRef.current = true; if (wasPlayingRef.current && !userPaused) { try { (item?.movieIndex !== null && item?.movieIndex !== undefined ? moviePlayer : player).play(); setPaused(false); } catch {} } return () => { focusedRef.current = false; try { wasPlayingRef.current = player.playing || moviePlayer.playing; player.pause(); moviePlayer.pause(); } catch {} }; }, [item?.key, userPaused]));
  useEffect(() => { const sub = AppState.addEventListener('change', state => { if (state !== 'active') { try { wasPlayingRef.current = player.playing || moviePlayer.playing; player.pause(); moviePlayer.pause(); } catch {} } else if (focusedRef.current && wasPlayingRef.current && !userPaused) { try { (item?.movieIndex !== null && item?.movieIndex !== undefined ? moviePlayer : player).play(); setPaused(false); } catch {} } }); return () => sub.remove(); }, [item?.key, userPaused]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data: auth } = await supabase.auth.getSession();
        const uid = auth.session?.user?.id ?? null;
        if (alive) setCurrentUserId(uid);
        const ownerState = await loadOwnerVideoStates(supabase, uid);
        const targetId = params.userId || uid || ownerState.owner?.id || null;
        const isOwnerTarget = !!targetId && targetId === ownerState.owner?.id;
        let author = formatProfileHandle(ownerState.owner);
        let avatar: string | null = ownerState.owner?.avatar_url ?? null;
        let verified = isOwnerTarget;
        if (targetId && !isOwnerTarget) {
          const { data: profile } = await supabase.from('profiles')
            .select('username,display_name,avatar_url,role').eq('id', targetId).maybeSingle();
          author = formatProfileHandle(profile);
          avatar = (profile as any)?.avatar_url ?? null;
          verified = (profile as any)?.role === 'owner';
        }
        const list: Item[] = [];
        if (isOwnerTarget) {
          ownerState.videos.filter(v => v.canView).forEach(v => list.push({
            key: v.id, postId: v.postId, movieIndex: v.index, title: v.title,
            author: v.author, authorId: ownerState.owner?.id ?? null,
            avatar, verified: true, canEdit: v.canEdit, mediaUrl: null,
            mediaType: 'video', thumbnailUrl: v.thumbnailUrl,
          }));
        }
        if (targetId) {
          const { data: posts } = await supabase.from('posts')
            .select('id,user_id,caption,media_type,media_url,external_key,thumbnail_url')
            .eq('user_id', targetId).eq('status', 'published')
            .order('created_at', { ascending: false }).limit(60);
          (posts ?? [])
            .filter((p: any) => !String(p.external_key || '').startsWith('movie-'))
            .forEach((p: any) => list.push({
              key: p.id, postId: p.id, movieIndex: null, title: p.caption || 'VORQYNE-videó',
              author, authorId: p.user_id, avatar, verified,
              canEdit: !!uid && p.user_id === uid, mediaUrl: p.media_url,
              mediaType: p.media_type, thumbnailUrl: p.thumbnail_url ?? null,
            }));
        }
        // Mentett/kedvelt fülről megnyitott idegen videó is bekerül a listába.
        if (params.postId && !list.some(i => i.postId === params.postId)) {
          const { data: p } = await supabase.from('posts')
            .select('id,user_id,caption,media_type,media_url,external_key,thumbnail_url')
            .eq('id', params.postId).maybeSingle();
          if (p) {
            const movieKey = (p as any).external_key ?? String((p as any).media_url || '').replace('vorqyne://', '');
            const mi = /^movie-[0-3]$/.test(movieKey) ? Number(movieKey.slice(6)) : null;
            list.unshift({
              key: (p as any).id, postId: (p as any).id, movieIndex: mi,
              title: (p as any).caption || 'VORQYNE-videó',
              author: mi !== null ? formatProfileHandle(ownerState.owner) : author,
              authorId: (p as any).user_id, avatar, verified: mi !== null || verified,
              canEdit: !!uid && (p as any).user_id === uid,
              mediaUrl: mi !== null ? null : (p as any).media_url,
              mediaType: (p as any).media_type, thumbnailUrl: (p as any).thumbnail_url ?? null,
            });
          }
        }
        if (!alive) return;
        setItems(list);
        let start = 0;
        if (params.movieIndex !== undefined) {
          const found = list.findIndex(i => i.movieIndex === Number(params.movieIndex));
          if (found >= 0) start = found;
        } else if (params.postId) {
          const found = list.findIndex(i => i.postId === params.postId);
          if (found >= 0) start = found;
        }
        setIndex(start);
      } catch {
        // Üres állapot jelenik meg, vissza gombbal profilba lehet térni.
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [params.movieIndex, params.postId, params.userId]);

  // Aktív videó lejátszása: Movie helyi forrásról (mint profilból eddig),
  // valódi feltöltés saját URL-jéről. Előző megáll, következő indul.
  useEffect(() => {
    if (!item) return;
    setPaused(false);
    setUserPaused(false);
    try {
      if (item.movieIndex !== null) {
        player.pause();
        // Bizonyított régi minta: minden videóváltáskor replace + play.
        moviePlayer.replace(movieSources[item.movieIndex] as any);
        moviePlayer.loop = true; moviePlayer.muted = false; moviePlayer.volume = 1;
        moviePlayer.play();
      } else if (item.mediaType === 'video' && item.mediaUrl) {
        moviePlayer.pause();
        player.replace(item.mediaUrl);
        player.loop = true; player.muted = false; player.volume = 1;
        player.play();
      } else {
        moviePlayer.pause(); player.pause();
      }
    } catch {}
    // Kedvelés/mentés állapot backend post alapján.
    setLiked(false); setSaved(false); setLikeCount(0);
    if (item.postId) {
      void (async () => {
        const { count } = await supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', item.postId);
        setLikeCount(count ?? 0);
        if (currentUserId) {
          const [{ data: likeRow }, { data: saveRow }] = await Promise.all([
            supabase.from('post_likes').select('post_id').eq('post_id', item.postId).eq('user_id', currentUserId).maybeSingle(),
            supabase.from('post_bookmarks').select('post_id').eq('post_id', item.postId).eq('user_id', currentUserId).maybeSingle(),
          ]);
          setLiked(!!likeRow); setSaved(!!saveRow);
        }
      })();
    }
  }, [item?.key]);

  const swipeResponder = React.useMemo(() => {
    function handleSwipe(g: { dy: number; vy: number }) {
      const direction = videoSwipeDirection(g.dy, g.vy);
      if (!direction || items.length < 2) return;
      setIndex(i => (i + (direction > 0 ? 1 : items.length - 1)) % items.length);
    }
    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponderCapture: (_e, g) => shouldCaptureVideoSwipe(g.dx, g.dy),
      onMoveShouldSetPanResponder: (_e, g) => shouldCaptureVideoSwipe(g.dx, g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_e, g) => handleSwipe(g),
      onPanResponderTerminate: (_e, g) => handleSwipe(g),
    });
  }, [items.length]);

  const lastTap = React.useRef(0);
  const touchStart = React.useRef<{ x: number; y: number } | null>(null);
  function onVideoTap() {
    if (!item || item.mediaType !== 'video') return;
    const now = Date.now();
    if (now - lastTap.current < 350) { if (!liked) void toggleLike(); lastTap.current = 0; return; }
    lastTap.current = now;
    setTimeout(() => {
      if (lastTap.current !== now) return;
      const active = item.movieIndex !== null ? moviePlayer : player;
      try {
        if (active.playing) { active.pause(); setPaused(true); setUserPaused(true); }
        else { active.play(); setPaused(false); setUserPaused(false); }
      } catch {}
    }, 360);
  }

  async function toggleLike() {
    if (!item?.postId) { const next = !liked; setLiked(next); setLikeCount(v => Math.max(0, v + (next ? 1 : -1))); return; }
    if (!currentUserId) { Alert.alert('Bejelentkezés szükséges', 'A kedveléshez jelentkezz be.'); return; }
    const next = !liked;
    setLiked(next); setLikeCount(v => Math.max(0, v + (next ? 1 : -1)));
    const result = next
      ? await supabase.from('post_likes').insert({ post_id: item.postId, user_id: currentUserId })
      : await supabase.from('post_likes').delete().eq('post_id', item.postId).eq('user_id', currentUserId);
    if (result.error) { setLiked(!next); setLikeCount(v => Math.max(0, v + (next ? -1 : 1))); Alert.alert('Nem sikerült', result.error.message); }
  }

  async function toggleBookmark() {
    if (!item?.postId) { setSaved(!saved); return; }
    if (!currentUserId) { Alert.alert('Bejelentkezés szükséges', 'A mentéshez jelentkezz be.'); return; }
    const next = !saved;
    setSaved(next);
    const result = next
      ? await supabase.from('post_bookmarks').insert({ post_id: item.postId, user_id: currentUserId })
      : await supabase.from('post_bookmarks').delete().eq('post_id', item.postId).eq('user_id', currentUserId);
    if (result.error) { setSaved(!next); Alert.alert('Mentés', result.error.message); }
  }

  const goBack = () => { if (router.canGoBack()) router.back(); else router.replace('/profile'); };

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}><StatusBar hidden />
    <View style={{ flex: 1, backgroundColor: C.bg2 }} {...swipeResponder.panHandlers}
      onTouchStart={e => { touchStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }; }}
      onTouchEnd={e => { const s = touchStart.current; if (s && Math.hypot(e.nativeEvent.pageX - s.x, e.nativeEvent.pageY - s.y) > 12) return; if (e.nativeEvent.locationY < 72) return; const { width, height } = Dimensions.get('window'); if (e.nativeEvent.locationX > width - 96 && e.nativeEvent.locationY > height - 560 && e.nativeEvent.locationY < height - 90) return; onVideoTap(); }}>
      {item?.mediaType === 'image' && item.mediaUrl
        ? <Image source={{ uri: item.mediaUrl }} resizeMode="contain" style={{ position: 'absolute', width: '100%', height: '100%' }} />
        : item && item.mediaType === 'video'
          ? item.movieIndex !== null
            ? <VideoView key="movie" player={moviePlayer} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="contain" nativeControls={false} />
            : <VideoView key="real" player={player} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="contain" nativeControls={false} />
          : null}
      {loading && <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color={C.purple} /></View>}
      {!loading && !item && <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        <Text style={{ color: 'white', fontWeight: '900', fontSize: 18, textAlign: 'center' }}>Ez a videó nem elérhető</Text>
        <Text style={{ color: C.muted, textAlign: 'center', marginTop: 7 }}>Privát, követői vagy törölt tartalom.</Text>
      </View>}
      {userPaused && item && <View pointerEvents="none" style={{ position: 'absolute', top: '42%', alignSelf: 'center', width: 84, height: 84, borderRadius: 42, backgroundColor: '#00000088', alignItems: 'center', justifyContent: 'center', zIndex: 20 }}><Ionicons name="play" size={44} color="white" /></View>}
      <View style={{ position: 'absolute', top: 8, left: 15, right: 15, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, backgroundColor: '#070C10C9', borderWidth: 1, borderColor: '#CA972166', flexDirection: 'row', alignItems: 'center', gap: 10, zIndex: 20 }}>
        <TouchableOpacity onPress={goBack} accessibilityRole="button" accessibilityLabel="Vissza a profilra" hitSlop={8} style={{ padding: 3 }}>
          <Ionicons name="chevron-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={{ color: 'white', fontWeight: '900', fontSize: 15 }}>Profilvideók</Text>
        {!!items.length && <Text style={{ color: C.muted, fontSize: 12, marginLeft: 'auto' }}>{index + 1} / {items.length}</Text>}
      </View>
      {item && <VideoActionRail
        avatarUri={item.avatar} authorName={item.author} authorId={item.authorId} verified={item.verified}
        liked={liked} likeCount={likeCount} saved={saved} canEdit={item.canEdit}
        canOwnerDelete={isOwner && !!item.postId && !!item.authorId && item.authorId !== currentUserId}
        onOwnerDelete={() => item.postId && ownerDeleteVideo(item.postId, () => setItems(current => current.filter(x => x.postId !== item.postId)))}
        onProfile={goBack}
        onLike={() => void toggleLike()}
        onComment={() => router.push({ pathname: '/comments', params: { postId: item.postId || item.key } })}
        onSave={() => void toggleBookmark()}
        onShare={() => void Share.share({ message: item.title })}
        onEdit={() => router.push({ pathname: '/video-edit', params: item.postId ? { postId: item.postId } : { movieIndex: String(item.movieIndex ?? 0) } } as any)}
      />}
      {item && <View style={{ position: 'absolute', left: 17, bottom: 98, right: 82 }}>
        <View style={{flexDirection:'row',alignItems:'center',gap:7}}><Text style={{ color: 'white', fontSize: 16, fontWeight: '900' }}>{item.author}</Text><VerifiedBadge role={item.verified?'owner':null} height={19}/><LevelBadge level={0} compact role={item.verified?'owner':null}/><OwnerBadge role={item.verified?'owner':null} height={19}/></View>
        <Text style={{ color: 'white', fontSize: 13, marginTop: 5 }}>{item.title}</Text>
        <Text style={{ color: 'white', fontSize: 11, marginTop: 4 }}>#VORQYNE #közösség</Text>
      </View>}
    </View>
    <PrimaryNav />
  </SafeAreaView>;
}
