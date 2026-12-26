import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Image, TouchableOpacity, SafeAreaView, StatusBar, Share, Alert, ActivityIndicator, FlatList, Pressable } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from '@/components/Brand';
import { PrimaryNav } from '@/components/PrimaryNav';
import { PremiumIcon } from '@/components/PremiumIcons';
import { vorqyneMovie, vorqyneMovie2 } from '@/components/PremiumArtwork';
import { vorqyneMovie3 } from '@/components/VorqyneMovie3';
import { vorqynePosters } from '@/components/VorqynePosters';
import { vorqyneMovie4 } from '@/components/VorqyneMovie4';
import { supabase } from './supabase';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import {useT} from '@/lib/i18n/translations';
import ShareSheet from '@/components/ShareSheet';
import { loadWellbeing } from '@/lib/wellbeing';
import { loadAgeBand, isMinor } from '@/lib/ageAssurance';
import { OWNER_VIDEO_AUTHOR, authorDisplayName, isOwnerMoviePost, loadOwnerVideoStates, ownerMovieIndexFromSource, ownerVideoByIndex, type OwnerProfile, type OwnerVideoState } from '@/lib/ownerVideos';

type FeedPost = { id: string; user_id: string; caption: string; media_type: 'video' | 'image'; media_url: string; external_key?: string | null; thumbnail_url?: string | null };
type FeedItem = { key: string; post: FeedPost | null; movieIndex: number | null };
type AuthorInfo = { name: string; avatar: string | null; verified: boolean };
const movieAssets = [vorqyneMovie, vorqyneMovie2, vorqyneMovie3, vorqyneMovie4];

export default function Home() {
  const t=useT();
  const params=useLocalSearchParams<{postId?:string;movieIndex?:string;tab?:string}>();
  const [tab, setTab] = useState<'Követed' | 'Neked' | 'Trending'>(params.tab==='Követed'||params.tab==='Trending'?params.tab:'Neked');
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [following, setFollowing] = useState(false);
  const [post, setPost] = useState<FeedPost | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [postIndex, setPostIndex] = useState(0);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState('@VORQYNE alkotó');
  const [authorAvatar, setAuthorAvatar] = useState<string|null>(null);
  const [ownerProfile, setOwnerProfile] = useState<OwnerProfile|null>(null);
  const [ownerVideoStates, setOwnerVideoStates] = useState<OwnerVideoState[]>([]);
  const [authorVerified, setAuthorVerified] = useState(false);
  const [shareOpen,setShareOpen]=useState(false);
  const [sharePeople,setSharePeople]=useState<any[]>([]);
  const [userPaused,setUserPaused]=useState(false);
  const [isPlaying,setIsPlaying]=useState(false);
  const [viewportHeight,setViewportHeight]=useState(720);
  const [viewportMeasured,setViewportMeasured]=useState(false);
  const [activeFeedIndex,setActiveFeedIndex]=useState(0);
  const [authorByPost,setAuthorByPost]=useState<Record<string,AuthorInfo>>({});
  const activeFeedIndexRef=useRef(0);
  const userPausedRef=useRef(false);
  const autoplayRef=useRef(true);
  const metaTokenRef=useRef(0);
  const lastTapRef=useRef(0);
  const tapTimerRef=useRef<ReturnType<typeof setTimeout>|null>(null);
  const [likeCount, setLikeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [movieIndex, setMovieIndex] = useState(Math.min(3,Math.max(0,Number(params.movieIndex)||0)));
  const player = useVideoPlayer('', instance => { instance.loop = true; });
  // Minden Movie saját, forrással létrehozott lejátszót kap: a hatalmas
  // beágyazott forrás replace()-szel való cseréje S23-on nem indult el,
  // a létrehozáskor megadott forrás viszont bizonyítottan játszik.
  const moviePlayer0 = useVideoPlayer(vorqyneMovie as any, instance => { instance.loop = true; instance.muted = false; instance.volume = 1; });
  const moviePlayer1 = useVideoPlayer(vorqyneMovie2 as any, instance => { instance.loop = true; instance.muted = false; instance.volume = 1; });
  const moviePlayer2 = useVideoPlayer(vorqyneMovie3 as any, instance => { instance.loop = true; instance.muted = false; instance.volume = 1; });
  const moviePlayer3 = useVideoPlayer(vorqyneMovie4 as any, instance => { instance.loop = true; instance.muted = false; instance.volume = 1; });
  const moviePlayers = [moviePlayer0, moviePlayer1, moviePlayer2, moviePlayer3];
  const activePlayerRef = useRef<any>(null);
  const [autoplay, setAutoplay] = useState<boolean | null>(null);
  const [posterVisible, setPosterVisible] = useState(true);
  useEffect(() => { userPausedRef.current=userPaused; }, [userPaused]);
  useEffect(() => { if (autoplay !== null) autoplayRef.current=autoplay; }, [autoplay]);
  useEffect(() => () => { if (tapTimerRef.current) clearTimeout(tapTimerRef.current); }, []);
  useEffect(() => {
    const all = [player, ...moviePlayers];
    const onPlaying = ({ isPlaying: playing }: any) => {
      const anyPlaying = all.some(item => { try { return !!item.playing; } catch { return false; } });
      setIsPlaying(anyPlaying || !!playing);
      if (playing) setPosterVisible(false);
    };
    const onStatus = ({ status }: any) => {
      // Ha a forrás csak a play() hívás után válik készre, újraindítjuk,
      // kivéve ha a felhasználó állította meg vagy az autoplay ki van kapcsolva.
      if (status === 'readyToPlay' && autoplayRef.current && !userPausedRef.current) {
        try { activePlayerRef.current?.play(); } catch {}
      }
    };
    const subs = all.flatMap(item => [item.addListener('playingChange', onPlaying), item.addListener('statusChange', onStatus)]);
    return () => { subs.forEach(sub => sub.remove()); };
  }, [player, moviePlayer0, moviePlayer1, moviePlayer2, moviePlayer3]);
  useEffect(() => { let alive = true; loadWellbeing().then(s => { if (alive) { setAutoplay(s.autoplay); autoplayRef.current=s.autoplay; } }).catch(() => {}); return () => { alive = false; }; }, []);

  useFocusEffect(useCallback(() => {
    if (autoplayRef.current && !userPausedRef.current) { try { activePlayerRef.current?.play(); } catch {} }
    return () => { [player, ...moviePlayers].forEach(item => { try { item.pause(); } catch {} }); setIsPlaying(false); };
  }, [player, moviePlayer0, moviePlayer1, moviePlayer2, moviePlayer3]));

  useEffect(() => { try { const ownerIndex = post ? ownerMovieIndexFromSource(post.external_key, post.media_url) : null; const activeIndex = (post && ownerIndex === null) || (!post && tab !== 'Neked') ? null : (ownerIndex ?? movieIndex); moviePlayers.forEach((item, index) => { if (index !== activeIndex) { try { item.pause(); } catch {} } }); if (activeIndex === null) return; const active = moviePlayers[activeIndex]; activePlayerRef.current = active; active.loop = true; active.muted = false; active.volume = 1; if (autoplay === null) { active.pause(); return; } if (autoplay) { if (!userPausedRef.current) active.play(); } else { active.pause(); } } catch {} }, [movieIndex, tab, post?.id, post?.external_key, post?.media_url, autoplay]);

  async function loadPostMeta(nextPost: FeedPost, uid: string | null = currentUserId) {
    const token = ++metaTokenRef.current;
    setLiked(false); setSaved(false); setFollowing(false); setLikeCount(0);
    setAuthorName(isOwnerMoviePost(nextPost) ? OWNER_VIDEO_AUTHOR : '@VORQYNE alkotó');
    setAuthorVerified(isOwnerMoviePost(nextPost));
    try {
      const [{ data: profile }, { count }] = await Promise.all([
        supabase.from('profiles').select('username,display_name,avatar_url,role').eq('id', nextPost.user_id).maybeSingle(),
        supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', nextPost.id),
      ]);
      if (token !== metaTokenRef.current) return;
      const info: AuthorInfo = { name: isOwnerMoviePost(nextPost) ? OWNER_VIDEO_AUTHOR : authorDisplayName(profile), avatar: (profile as any)?.avatar_url || null, verified: (profile as any)?.role === 'owner' || isOwnerMoviePost(nextPost) };
      setAuthorName(info.name); setAuthorAvatar(info.avatar); setAuthorVerified(info.verified);
      setAuthorByPost(prev => ({ ...prev, [nextPost.id]: info }));
      setLikeCount(count ?? 0);
      if (!uid) return;
      const [{ data: likedRow }, { data: bookmarkRow }, relation] = await Promise.all([
        supabase.from('post_likes').select('post_id').eq('post_id', nextPost.id).eq('user_id', uid).maybeSingle(),
        supabase.from('post_bookmarks').select('post_id').eq('post_id', nextPost.id).eq('user_id', uid).maybeSingle(),
        uid !== nextPost.user_id ? supabase.from('follows').select('follower_id').eq('follower_id', uid).eq('following_id', nextPost.user_id).maybeSingle() : Promise.resolve({ data: null }),
      ]);
      if (token !== metaTokenRef.current) return;
      setLiked(!!likedRow); setSaved(!!bookmarkRow); setFollowing(!!(relation as any)?.data);
    } catch {}
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPost(null);
    setPosts([]);
    setPostIndex(0);
    setActiveFeedIndex(0); activeFeedIndexRef.current=0;
    setAuthorByPost({});
    setLiked(false);
    setSaved(false);
    setFollowing(false);
    (async () => {
      try {
        const { data: auth } = await supabase.auth.getSession();
        const uid = auth.session?.user?.id ?? null;
        if (active) setCurrentUserId(uid);
        const ownerState = await loadOwnerVideoStates(supabase, uid); if (active) { setOwnerProfile(ownerState.owner); setOwnerVideoStates(ownerState.videos); }

        let query = supabase.from('posts').select('id,user_id,caption,media_type,media_url,external_key,thumbnail_url')
          .eq('status', 'published').eq('visibility', 'public');
        if (tab === 'Követed') {
          if (!uid) {
            if (active) setLoading(false);
            return;
          }
          const { data: relations, error: followError } = await supabase.from('follows')
            .select('following_id').eq('follower_id', uid);
          if (followError) throw followError;
          const ids = (relations ?? []).map(row => row.following_id).filter(id => id !== uid);
          if (!ids.length) {
            if (active) setLoading(false);
            return;
          }
          query = query.in('user_id', ids);
        }
        const { data: posts, error: postError } = await query.order('created_at', { ascending: false }).limit(30);
        if (postError) throw postError;
        const recentItems = (posts ?? []) as FeedPost[];
        let feedItems = recentItems;
        if (tab === 'Trending' && recentItems.length > 1) {
          const { data: recentLikes, error: likesError } = await supabase.from('post_likes')
            .select('post_id').in('post_id', recentItems.map(item => item.id));
          if (likesError) throw likesError;
          const popularity = new Map<string, number>();
          (recentLikes ?? []).forEach(row => popularity.set(row.post_id, (popularity.get(row.post_id) ?? 0) + 1));
          feedItems = [...recentItems].sort((a, b) => (popularity.get(b.id) ?? 0) - (popularity.get(a.id) ?? 0));
        }
        const wellbeing = await loadWellbeing().catch(() => null);
        if (tab === 'Neked' && uid && feedItems.length > 1 && wellbeing?.personalizedRecommendations !== false && !isMinor(await loadAgeBand())) {
          const { data: likedRows } = await supabase.from('post_likes').select('post_id').eq('user_id', uid).limit(100);
          const likedIds = new Set((likedRows ?? []).map(row => row.post_id));
          const likedAuthors = new Set(recentItems.filter(item => likedIds.has(item.id)).map(item => item.user_id));
          feedItems = [...feedItems].sort((a,b) => Number(likedAuthors.has(b.user_id)) - Number(likedAuthors.has(a.user_id)));
        }
        const requestedMovie = params.movieIndex !== undefined ? Math.min(3, Math.max(0, Number(params.movieIndex) || 0)) : null;
        const selectedIndex = params.postId ? Math.max(0, feedItems.findIndex(item => item.id === params.postId)) : requestedMovie !== null ? Math.max(0, feedItems.findIndex(item => ownerMovieIndexFromSource(item.external_key, item.media_url) === requestedMovie)) : 0;
        const selected = feedItems[selectedIndex] ?? null;
        if (!active) return;
        setPosts(feedItems);
        setPostIndex(selectedIndex);
        setActiveFeedIndex(selectedIndex); activeFeedIndexRef.current=selectedIndex;
        setPost(selected);
        const selectedMovie = selected ? ownerMovieIndexFromSource(selected.external_key, selected.media_url) : null;
        if (selectedMovie !== null) setMovieIndex(selectedMovie);
        if (!selected && tab === 'Neked') {
          const available = ownerState.videos.filter(video => video.canView);
          const wanted = requestedMovie ?? 0;
          const position = Math.max(0, available.findIndex(video => video.index === wanted));
          if (available[position]) { setActiveFeedIndex(position); activeFeedIndexRef.current=position; setMovieIndex(available[position].index); }
        }
        if (feedItems.length) {
          const authorIds = [...new Set(feedItems.map(item => item.user_id))];
          const { data: profiles } = await supabase.from('profiles').select('id,username,display_name,avatar_url,role').in('id', authorIds);
          if (active) {
            const byId = new Map((profiles ?? []).map((profile: any) => [profile.id, profile]));
            const map: Record<string,AuthorInfo> = {};
            feedItems.forEach(item => { const profile: any = byId.get(item.user_id); map[item.id] = { name: isOwnerMoviePost(item) ? OWNER_VIDEO_AUTHOR : authorDisplayName(profile), avatar: profile?.avatar_url || null, verified: profile?.role === 'owner' || isOwnerMoviePost(item) }; });
            setAuthorByPost(map);
          }
        }
        if (selected) void loadPostMeta(selected, uid);
      } catch (error) {
        if (active) Alert.alert('Videófolyam', error instanceof Error ? error.message : 'Nem sikerült betölteni a tartalmakat.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [tab, params.postId, params.movieIndex]);

  useEffect(() => {
    const ownerMovieIndex = post ? ownerMovieIndexFromSource(post.external_key, post.media_url) : null;
    if (post?.media_type === 'video' && post.media_url && ownerMovieIndex === null) {
      try {
        player.replace(post.media_url);
        player.loop = true;
        player.muted = false;
        player.volume = 1;
        activePlayerRef.current = player; setIsPlaying(false); if (autoplay === null) { player.pause(); return; } if (autoplay) { if (!userPausedRef.current) player.play(); } else { player.pause(); }
      } catch (error) {
        // The native player may already be released during a fast screen transition.
      }
    } else {
      // Do not pause in the effect cleanup: expo-video releases its native player
      // when the screen unmounts, and a late pause() can target that released object.
      try { player.pause(); } catch (error) {
        // Ignore a stale native-player reference during navigation.
      }
    }
  }, [post?.id, post?.media_url, post?.media_type, post?.external_key, autoplay]);

  const feedItems: FeedItem[] = posts.length
    ? posts.map(item => ({ key: item.id, post: item, movieIndex: ownerMovieIndexFromSource(item.external_key, item.media_url) }))
    : tab === 'Neked' && !loading
      ? ownerVideoStates.filter(video => video.canView).map(video => ({ key: 'movie-' + video.index, post: null, movieIndex: video.index }))
      : [];

  function activateFeedIndex(index: number) {
    const item = feedItems[index];
    if (!item || index === activeFeedIndexRef.current) return;
    activeFeedIndexRef.current = index;
    setActiveFeedIndex(index);
    setPosterVisible(true);
    setIsPlaying(false);
    setUserPaused(false); userPausedRef.current = false;
    if (item.post) {
      setPostIndex(index);
      setPost(item.post);
      if (item.movieIndex !== null) setMovieIndex(item.movieIndex);
      void loadPostMeta(item.post);
    } else if (item.movieIndex !== null) {
      setPost(null);
      setMovieIndex(item.movieIndex);
    }
  }
  const activateRef = useRef(activateFeedIndex);
  activateRef.current = activateFeedIndex;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 65 }).current;
  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    const first = viewableItems?.find((entry: any) => entry.isViewable);
    if (first && typeof first.index === 'number') activateRef.current(first.index);
  }).current;

  function onMediaPress() {
    const hasVideo = post?.media_type === 'video' || (!post && tab === 'Neked');
    if (!hasVideo) return;
    const ownerIdx = post ? ownerMovieIndexFromSource(post.external_key, post.media_url) : movieIndex;
    const activePlayer: any = post && ownerIdx === null ? player : moviePlayers[ownerIdx ?? movieIndex];
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      lastTapRef.current = 0;
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      if (!liked) void toggleLike();
      try { userPausedRef.current=false; activePlayer.play(); setUserPaused(false); } catch {}
      return;
    }
    lastTapRef.current = now;
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    tapTimerRef.current = setTimeout(() => {
      if (lastTapRef.current !== now) return;
      lastTapRef.current = 0;
      try {
        if (activePlayer.playing) { userPausedRef.current=true; activePlayer.pause(); setUserPaused(true); setIsPlaying(false); }
        else { userPausedRef.current=false; activePlayer.play(); setUserPaused(false); }
      } catch {}
    }, 280);
  }

  async function toggleLike() {
    if (!post) { const next=!liked; setLiked(next); setLikeCount(v=>Math.max(0,v+(next?1:-1))); return; }
    if (!currentUserId) { const {data}=await supabase.auth.getSession(); if(!data.session){Alert.alert('Bejelentkezés szükséges','A kedveléshez jelentkezz be.');return;} setCurrentUserId(data.session.user.id); }
    const next = !liked;
    setLiked(next);
    setLikeCount(value => Math.max(0, value + (next ? 1 : -1)));
    const result = next
      ? await supabase.from('post_likes').insert({ post_id: post.id, user_id: currentUserId })
      : await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', currentUserId);
    if (result.error) {
      setLiked(!next);
      setLikeCount(value => Math.max(0, value + (next ? -1 : 1)));
      Alert.alert('Nem sikerült', result.error.message);
    }
  }

  async function toggleBookmark() {
    if (!post) { setSaved(!saved); return; }
    if (!currentUserId) { Alert.alert('Bejelentkezés szükséges','A mentéshez jelentkezz be.'); return; }
    const next = !saved;
    setSaved(next);
    const result = next
      ? await supabase.from('post_bookmarks').insert({ post_id: post.id, user_id: currentUserId })
      : await supabase.from('post_bookmarks').delete().eq('post_id', post.id).eq('user_id', currentUserId);
    if (result.error) {
      setSaved(!next);
      Alert.alert('Mentés', result.error.message);
    }
  }

  async function toggleFollow() {
    if (!post || !currentUserId || post.user_id === currentUserId) return;
    const next = !following;
    setFollowing(next);
    const result = next
      ? await supabase.from('follows').insert({ follower_id: currentUserId, following_id: post.user_id })
      : await supabase.from('follows').delete().eq('follower_id', currentUserId).eq('following_id', post.user_id);
    if (result.error) {
      setFollowing(!next);
      Alert.alert('Követés', result.error.message);
    }
  }

  async function sharePost(){setShareOpen(true);if(currentUserId){const {data}=await supabase.from('follows').select('following_id').eq('follower_id',currentUserId).limit(12);const ids=(data??[]).map((r:any)=>r.following_id);if(ids.length){const {data:profiles}=await supabase.from('profiles').select('id,username,display_name,avatar_url').in('id',ids);setSharePeople(profiles??[]);}}}
  const openAuthorProfile = () => { const authorId = post?.user_id || ownerProfile?.id; if (authorId && authorId !== currentUserId) router.push({pathname:'/creator-profile',params:{userId:authorId}}); else router.push('/profile'); };
  const showFollow = !!post && !!currentUserId && post.user_id !== currentUserId;
  const activeOwnerMovieIndex = post ? ownerMovieIndexFromSource(post.external_key, post.media_url) : null;
  const hasActiveVideo = post?.media_type === 'video' || (!post && tab === 'Neked' && feedItems.length > 0);
  const renderFeedItem = ({ item, index }: { item: FeedItem; index: number }) => {
    const isActive = index === activeFeedIndex;
    const ownerIdx = item.movieIndex;
    const poster = item.post?.thumbnail_url ? { uri: item.post.thumbnail_url } : ownerIdx !== null ? vorqynePosters[ownerIdx] : null;
    const caption = item.post?.caption || (ownerIdx !== null ? ownerVideoStates[ownerIdx]?.title || ownerVideoByIndex(ownerIdx).title : '');
    const author = item.post ? authorByPost[item.post.id]?.name || (ownerIdx !== null ? OWNER_VIDEO_AUTHOR : authorName) : OWNER_VIDEO_AUTHOR;
    return <View style={{ height: viewportHeight, backgroundColor: '#03040A', overflow: 'hidden' }}>
      <Pressable onPress={onMediaPress} accessibilityRole="button" accessibilityLabel={isPlaying ? 'Videó megállítása' : 'Videó indítása'} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        {item.post?.media_type === 'image'
          ? <Image source={{ uri: item.post.media_url }} resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />
          : isActive
            ? <><VideoView player={ownerIdx !== null ? moviePlayers[ownerIdx] : player} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" nativeControls={false} />{posterVisible && !!poster && <Image pointerEvents="none" source={poster as any} resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />}</>
            : !!poster && <Image pointerEvents="none" source={poster as any} resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />}
      </Pressable>
      <View pointerEvents={isActive ? 'box-none' : 'none'} style={{ position: 'absolute', left: 17, bottom: 98, right: 82 }}>
        <TouchableOpacity onPress={openAuthorProfile} disabled={!isActive}><Text style={{ color: 'white', fontSize: 16, fontWeight: '900', textShadowColor: '#000000AA', textShadowRadius: 6 }}>{author}</Text></TouchableOpacity>
        {!!caption && <Text style={{ color: 'white', fontSize: 13, marginTop: 5, textShadowColor: '#000000AA', textShadowRadius: 6 }}>{caption}</Text>}
        <Text style={{ color: 'white', fontSize: 11, marginTop: 4, textShadowColor: '#000000AA', textShadowRadius: 6 }}>#VORQYNE #közösség</Text>
      </View>
    </View>;
  };
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}><StatusBar hidden />
    <View style={{ flex: 1, backgroundColor: '#03040A' }} onLayout={event => { const height = Math.round(event.nativeEvent.layout.height); if (height > 0 && Math.abs(height - viewportHeight) > 1) setViewportHeight(height); if (height > 0) setViewportMeasured(true); }}>
      {feedItems.length && viewportMeasured ? <FlatList
        key={tab + '-' + feedItems.map(item => item.key).join('|')}
        data={feedItems}
        renderItem={renderFeedItem}
        keyExtractor={item => item.key}
        pagingEnabled
        snapToInterval={viewportHeight}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        showsVerticalScrollIndicator={false}
        getItemLayout={(_data, index) => ({ length: viewportHeight, offset: viewportHeight * index, index })}
        initialScrollIndex={Math.min(activeFeedIndex, feedItems.length - 1)}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={3}
        removeClippedSubviews={false}
        viewabilityConfig={viewabilityConfig}
        onViewableItemsChanged={onViewableItemsChanged}
        onMomentumScrollEnd={event => activateFeedIndex(Math.round(event.nativeEvent.contentOffset.y / viewportHeight))}
      /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26, paddingTop: 62, paddingBottom: 104 }}>
        {loading || !viewportMeasured ? <ActivityIndicator size="large" color={C.purple} /> : <>
          <BrandMark size={58}/>
          <Text style={{ color: C.white, fontWeight: '900', fontSize: 20, marginTop: 16 }}>{tab === 'Neked' ? 'Ez a videó nem elérhető' : 'Még nincs új videó'}</Text>
          <Text style={{ color: C.muted, textAlign: 'center', lineHeight: 21, marginTop: 8 }}>{tab === 'Neked' ? 'Privát, követői vagy törölt tartalom.' : 'Kövess alkotókat, és itt jelennek meg a nyilvános bejegyzéseik.'}</Text>
          <TouchableOpacity onPress={() => router.push('/explore')} style={{ marginTop: 20, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 16, backgroundColor: '#8B35F2' }}>
            <Text style={{ color: 'white', fontWeight: '900' }}>Alkotók felfedezése</Text>
          </TouchableOpacity>
        </>}
      </View>}

      {userPaused && !isPlaying && hasActiveVideo && <View pointerEvents="none" style={{position:'absolute',top:'42%',alignSelf:'center',width:84,height:84,borderRadius:42,backgroundColor:'#00000088',alignItems:'center',justifyContent:'center',zIndex:20}}><Ionicons name="play" size={44} color="white"/></View>}
      {!userPaused && !isPlaying && hasActiveVideo && autoplay !== false && posterVisible && <View pointerEvents="none" style={{position:'absolute',top:'46%',alignSelf:'center',zIndex:20}}><ActivityIndicator size="large" color="#F02BAF"/></View>}
      <View style={{ position: 'absolute', top: 8, left: 15, right: 15, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, backgroundColor: '#090611C9', borderWidth: 1, borderColor: '#F02BAF66', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 30 }}>
        <View style={{flexDirection:'row',alignItems:'center',gap:7}}><BrandMark size={24}/><Wordmark compact/></View>
        <View style={{flexDirection:'row',alignItems:'center',gap:11}}>
          {(['Követed', 'Neked', 'Trending'] as const).map(item => (
            <TouchableOpacity key={item} onPress={() => { setTab(item); setActiveFeedIndex(0); activeFeedIndexRef.current=0; setUserPaused(false); }} style={{alignItems:'center',paddingVertical:4}}>
              <Text style={{color:tab===item?C.white:'#AFA6C4',fontWeight:'900',fontSize:12}}>{item==='Követed'?t('following'):item==='Neked'?t('forYou'):t('trending')}</Text>
              {tab===item&&<View style={{height:2,backgroundColor:item==='Neked'?'#F02BAF':item==='Trending'?'#F6C453':C.cyan,borderRadius:2,marginTop:5,width:'82%'}}/>}
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={() => router.push('/explore')} style={{padding:3}} accessibilityRole="button" accessibilityLabel="Keresés">
            <PremiumIcon name="search" size={24} />
          </TouchableOpacity>
        </View>
      </View>
      {!!feedItems.length && <View style={{ position: 'absolute', right: 12, bottom: 110, alignItems: 'center', gap: 17, zIndex:20 }}>
        <View style={{alignItems:'center'}}>
          <TouchableOpacity onPress={openAuthorProfile}>
            <AvatarWithFrame size={48} uri={post?(authorAvatar||(activeOwnerMovieIndex!==null?ownerProfile?.avatar_url:null)):ownerProfile?.avatar_url} name={post?authorName:OWNER_VIDEO_AUTHOR} userId={post?.user_id||ownerProfile?.id} verified={post?authorVerified:true}/>
          </TouchableOpacity>
          {showFollow && <TouchableOpacity onPress={toggleFollow} style={{marginTop:-11,width:20,height:20,borderRadius:10,backgroundColor:'#F02BAF',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'white'}}>
            <Ionicons name={following?'checkmark':'add'} size={13} color="white"/>
          </TouchableOpacity>}
        </View>
        {showFollow && <TouchableOpacity onPress={toggleFollow}><Ionicons name={following ? 'person' : 'person-add'} size={26} color={following ? C.cyan : 'white'} /><Text style={{ color: 'white', fontSize: 9 }}>{following ? t('following') : t('follow')}</Text></TouchableOpacity>}
        <TouchableOpacity onPress={toggleLike} accessibilityRole="button" accessibilityLabel={liked ? 'Kedvelés visszavonása' : 'Kedvelés'} accessibilityState={{ selected: liked }} hitSlop={8} style={{alignItems:'center'}}><PremiumIcon name="heart" size={34} active={liked} tone="pink" /><Text style={{ color: 'white', fontSize: 10, textAlign: 'center' }}>{likeCount}</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => post?router.push({ pathname: '/comments', params: { postId: post.id } }):router.push({pathname:'/comments',params:{postId:'movie-'+movieIndex}})} accessibilityRole="button" accessibilityLabel="Komment" hitSlop={8} style={{alignItems:'center'}}><PremiumIcon name="comment" size={32} tone="purple" /><Text style={{ color: 'white', fontSize: 10 }}>{t('comment')}</Text></TouchableOpacity>
        <TouchableOpacity onPress={toggleBookmark} accessibilityRole="button" accessibilityLabel={saved ? 'Mentés visszavonása' : 'Mentés'} accessibilityState={{ selected: saved }} hitSlop={8} style={{alignItems:'center'}}><PremiumIcon name="bookmark" size={30} active={saved} tone="cyan" /><Text style={{ color: 'white', fontSize: 10 }}>{saved ? t('saved') : t('save')}</Text></TouchableOpacity>
        <TouchableOpacity onPress={sharePost} accessibilityRole="button" accessibilityLabel="Megosztás" hitSlop={8} style={{alignItems:'center'}}><PremiumIcon name="share" size={32} tone="purple" /><Text style={{ color: 'white', fontSize: 10 }}>{t('share')}</Text></TouchableOpacity>
        {((!post && ownerVideoStates[movieIndex]?.canEdit) || (!!post && post.user_id === currentUserId)) && <TouchableOpacity onPress={() => router.push({ pathname: '/video-edit', params: post ? { postId: post.id } : { movieIndex: String(movieIndex) } } as any)} accessibilityRole="button" accessibilityLabel="Videó módosítása"><PremiumIcon name="edit" size={32} tone="purple" /><Text style={{ color: 'white', fontSize: 10 }}>Módosítás</Text></TouchableOpacity>}
      </View>}
    </View>
    <ShareSheet visible={shareOpen} onClose={()=>setShareOpen(false)} people={sharePeople.map((person:any)=>({id:person.id,name:person.display_name||person.username||'VORQYNE-tag',avatar:person.avatar_url,onPress:()=>router.push({pathname:'/private-messages',params:{postId:post?.id??'',to:person.username??''}})}))} actions={[
      {label:'Újraközlés',icon:'repeat',color:'#F59E0B',onPress:async()=>{if(post&&currentUserId){await supabase.from('post_reposts').insert({post_id:post.id,user_id:currentUserId});}}},
      {label:'Privát üzenetben',icon:'chatbubble-ellipses',color:'#8B35F2',onPress:()=>router.push({pathname:'/private-messages',params:{postId:post?.id??''}})},
      {label:'Külső megosztás',icon:'share-social',color:'#237BFF',onPress:()=>void Share.share({message:post?.caption?post.caption+'\n\nVORQYNE':(ownerVideoStates[movieIndex]?.title || ownerVideoByIndex(movieIndex).title)+' · '+OWNER_VIDEO_AUTHOR+'\n\nVORQYNE'})},
      {label:'Mentés',icon:'bookmark',color:'#0EA5A4',onPress:()=>void toggleBookmark()},
      {label:'Bejelentés',icon:'warning',color:'#A51D4D',onPress:()=>router.push('/report')},
    ]}/>
    <PrimaryNav />
  </SafeAreaView>;
}
