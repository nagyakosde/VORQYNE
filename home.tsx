import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Image, TouchableOpacity, SafeAreaView, StatusBar, Share, Alert, ActivityIndicator, PanResponder, Dimensions, AppState } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { C } from '@/lib/theme';
import { useAppTheme } from '@/lib/appTheme';
import { BrandMark, Wordmark } from '@/components/Brand';
import { PrimaryNav } from '@/components/PrimaryNav';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { PremiumIcon } from '@/components/PremiumIcons';
import { VideoActionRail } from '@/components/VideoActionRail';
import { ownerDeleteVideo, useIsOwner } from '@/components/OwnerControls';
import { vorqyneMovie, vorqyneMovie2 } from '@/components/PremiumArtwork';
import { vorqyneMovie3 } from '@/components/VorqyneMovie3';
import { vorqyneMovie4 } from '@/components/VorqyneMovie4';
import { supabase } from './supabase';
import {useT, useTr} from '@/lib/i18n/translations';
import ShareSheet from '@/components/ShareSheet';
import { loadWellbeing } from '@/lib/wellbeing';
import { loadAgeBand, isMinor } from '@/lib/ageAssurance';
import { loadOwnerVideoStates, ownerVideoByIndex, type OwnerProfile, type OwnerVideoState } from '@/lib/ownerVideos';
import { formatProfileHandle } from '@/lib/profileName';
import { displayAvatarUri } from '@/lib/avatarIdentity';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import { shouldCaptureVideoSwipe, videoSwipeDirection } from './lib/videoSwipe';
import AsyncStorage from '@react-native-async-storage/async-storage';

type FeedPost = { id: string; user_id: string; caption: string; media_type: 'video' | 'image'; media_url: string; external_key?: string | null };

export default function Home() {
 useAppTheme();
  const t=useT(); const tr=useTr();
  const { isOwner } = useIsOwner();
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
  const [authorRole, setAuthorRole] = useState<string | null>(null);
  const [commentCount, setCommentCount] = useState<number | null>(null);
  const [commentRefresh, setCommentRefresh] = useState(0);
  const [shareOpen,setShareOpen]=useState(false);
  const [sharePeople,setSharePeople]=useState<any[]>([]);
  const [paused,setPaused]=useState(false);
  const [userPaused,setUserPaused]=useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [movieIndex, setMovieIndex] = useState(Math.min(3,Math.max(0,Number(params.movieIndex)||0)));
  const player = useVideoPlayer('', instance => { instance.loop = true; });
  const moviePlayer = useVideoPlayer(vorqyneMovie as any, instance => { instance.loop = true; });
  const [autoplay, setAutoplay] = useState(true);
  const wasPlayingRef = useRef(false);
  const focusedRef = useRef(true);
  useEffect(() => { let alive = true; loadWellbeing().then(s => { if (alive) setAutoplay(s.autoplay); }).catch(() => {}); return () => { alive = false; }; }, []);

  // Backend owner Movie post (external_key/media_url = movie-0..3) ugyanazt a
  // bizonyított helyi Movie lejátszási útvonalat használja, mint profilból
  // megnyitva (movieIndex paraméter); a vorqyne:// séma nem jut natív lejátszóhoz.
  const postMovieKey = post?.external_key ?? post?.media_url?.replace('vorqyne://', '');
  const postMovieIndex = post?.media_type === 'video' && /^movie-[0-3]$/.test(postMovieKey ?? '') ? Number(postMovieKey!.slice(6)) : null;
  const activeMovieIndex = post ? postMovieIndex : (tab === 'Neked' ? movieIndex : null);
  useFocusEffect(useCallback(() => {
    focusedRef.current = true;
    setCommentRefresh(value => value + 1);
    if (wasPlayingRef.current && !userPaused) { try { (post && postMovieIndex === null ? player : moviePlayer).play(); setPaused(false); } catch {} }
    return () => { focusedRef.current = false; try { wasPlayingRef.current = player.playing || moviePlayer.playing; player.pause(); moviePlayer.pause(); } catch {} };
  }, [post?.id, postMovieIndex, userPaused]));
  useEffect(() => { const sub = AppState.addEventListener('change', state => { if (state !== 'active') { try { wasPlayingRef.current = player.playing || moviePlayer.playing; player.pause(); moviePlayer.pause(); } catch {} } else if (focusedRef.current && wasPlayingRef.current && !userPaused) { try { (post && postMovieIndex === null ? player : moviePlayer).play(); setPaused(false); } catch {} } }); return () => sub.remove(); }, [post?.id, postMovieIndex, userPaused]);
  // Bizonyítottan működő régi útvonal (profilból /home?movieIndex=N, 21:22):
  // minden aktív-index/post/autoplay változáskor replace(forrás) + play().
  // Az őrzött replace + readyToPlay-figyelő változat S23-on nem indult el
  // normál Főoldal megnyitáskor, ezért nem használjuk.
  useEffect(() => { try { if (activeMovieIndex === null) { moviePlayer.pause(); return; } moviePlayer.replace([vorqyneMovie, vorqyneMovie2, vorqyneMovie3, vorqyneMovie4][activeMovieIndex] as any); moviePlayer.loop = true; moviePlayer.muted = false; moviePlayer.volume = 1; setUserPaused(false); if (autoplay) { moviePlayer.play(); setPaused(false); } else { moviePlayer.pause(); setPaused(true); } } catch {} }, [activeMovieIndex, post?.id, autoplay]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setPost(null);
    setPosts([]);
    setPostIndex(0);
    setLiked(false);
    setSaved(false);
    setFollowing(false);
    setAuthorAvatar(null);
    (async () => {
      try {
        const { data: auth } = await supabase.auth.getSession();
        const uid = auth.session?.user?.id ?? null;
        if (active) setCurrentUserId(uid);
        const ownerState = await loadOwnerVideoStates(supabase, uid); if (active) { setOwnerProfile(ownerState.owner); setOwnerVideoStates(ownerState.videos); }

        let query = supabase.from('posts').select('id,user_id,caption,media_type,media_url,external_key')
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
        const selectedIndex = params.postId ? Math.max(0, feedItems.findIndex(item => item.id === params.postId)) : 0;
        const selected = params.movieIndex !== undefined ? null : feedItems[selectedIndex] ?? null;
        if (!active) return;
        setPosts(feedItems);
        setPostIndex(selectedIndex);
        setPost(selected);
        if (!selected) return;

        const { data: profile } = await supabase.from('profiles').select('username,display_name,avatar_url,role')
          .eq('id', selected.user_id).maybeSingle();
        if (active) setAuthorName(formatProfileHandle(profile)); setAuthorAvatar(displayAvatarUri(profile as any)); setAuthorVerified((profile as any)?.role==='owner'); setAuthorRole((profile as any)?.role || null);

        if (uid) {
          const [{ data: existingLike }, { data: relation }, { count }, { data: existingBookmark }] = await Promise.all([
            supabase.from('post_likes').select('post_id').eq('post_id', selected.id).eq('user_id', uid).maybeSingle(),
            selected.user_id !== uid
              ? supabase.from('follows').select('follower_id').eq('follower_id', uid).eq('following_id', selected.user_id).maybeSingle()
              : Promise.resolve({ data: null, error: null }),
            supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', selected.id),
            supabase.from('post_bookmarks').select('post_id').eq('post_id', selected.id).eq('user_id', uid).maybeSingle(),
          ]);
          if (active) {
            setLiked(!!existingLike);
            setSaved(!!existingBookmark);
            setFollowing(!!relation);
            setLikeCount(count ?? 0);
          }
        } else {
          const { count } = await supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', selected.id);
          if (active) { setLikeCount(count ?? 0); setSaved(false); }
        }
      } catch (error) {
        if (active) Alert.alert('Videófolyam', error instanceof Error ? error.message : tr("Nem sikerült betölteni a tartalmakat."));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [tab, params.postId]);

  useEffect(() => {
    if (post?.media_type === 'video' && post.media_url && postMovieIndex === null) {
      try {
        player.replace(post.media_url);
        setUserPaused(false);
        if (autoplay) { player.play(); setPaused(false); } else { player.pause(); setPaused(true); }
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
  }, [post?.id, post?.media_url, post?.media_type, postMovieIndex, autoplay]);

  // Valódi kommentdarabszám: backend postnál a comments táblából,
  // helyi Movie-nál a készüléken tárolt kommentekből. Kitalált szám nincs;
  // hiba esetén a felirat marad.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (post) {
          const { count, error } = await supabase.from('comments').select('*', { count: 'exact', head: true }).eq('post_id', post.id);
          if (alive) setCommentCount(error ? null : (count ?? 0));
        } else if (tab === 'Neked') {
          const raw = await AsyncStorage.getItem('@vorqyne/comments-movie-' + movieIndex);
          const rows = raw ? JSON.parse(raw) : [];
          if (alive) setCommentCount(Array.isArray(rows) ? rows.length : 0);
        } else if (alive) setCommentCount(null);
      } catch { if (alive) setCommentCount(null); }
    })();
    return () => { alive = false; };
  }, [post?.id, movieIndex, tab, commentRefresh]);

  const swipeResponder = React.useMemo(() => {
    function handleSwipe(gesture: { dy: number; vy: number }) {
      const direction = videoSwipeDirection(gesture.dy, gesture.vy);
      if (!direction) return;
      // Profilból megnyitva post=null és movieIndex él: lapozáskor a Movie-k
      // között lépünk, nem váltunk backend post állapotra (az fekete volt).
      if (!post || posts.length < 2) { if (tab !== 'Neked') return; setMovieIndex(i => { const available: number[] = ownerVideoStates.filter(v => v.canView).map(v => v.index as number); if (!available.length) return i; const pos = Math.max(0, available.indexOf(i)); return available[(pos + (direction > 0 ? 1 : available.length - 1)) % available.length]; }); return; }
      const nextIndex = direction > 0
        ? (postIndex + 1) % posts.length
        : (postIndex - 1 + posts.length) % posts.length;
      const nextPost = posts[nextIndex];
      setPostIndex(nextIndex);
      setPost(nextPost);
      setPaused(false);
      setUserPaused(false);
      setLiked(false);
      setSaved(false);
      setFollowing(false);
      setLikeCount(0);
      setAuthorName('@VORQYNE alkotó');
      setAuthorAvatar(null);
      setAuthorRole(null); setAuthorVerified(false); setCommentCount(null);
      void (async () => {
        const [{ data: profile }, { count }] = await Promise.all([
          supabase.from('profiles').select('username,display_name,avatar_url,role').eq('id', nextPost.user_id).maybeSingle(),
          supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', nextPost.id),
        ]);
        setAuthorName(formatProfileHandle(profile)); setAuthorAvatar(displayAvatarUri(profile as any)); setAuthorVerified((profile as any)?.role==='owner'); setAuthorRole((profile as any)?.role || null);
        setLikeCount(count ?? 0);
        if (currentUserId && currentUserId !== nextPost.user_id) {
          const { data: relation } = await supabase.from('follows').select('follower_id').eq('follower_id', currentUserId).eq('following_id', nextPost.user_id).maybeSingle();
          setFollowing(!!relation);
        }
        if (currentUserId) {
          const [{ data: likedRow }, { data: bookmarkRow }] = await Promise.all([
            supabase.from('post_likes').select('post_id').eq('post_id', nextPost.id).eq('user_id', currentUserId).maybeSingle(),
            supabase.from('post_bookmarks').select('post_id').eq('post_id', nextPost.id).eq('user_id', currentUserId).maybeSingle(),
          ]);
          setLiked(!!likedRow);
          setSaved(!!bookmarkRow);
        }
      })();
    }
    return PanResponder.create({
      // Koppintást nem foglalunk le induláskor (gombok/koppintás működjön),
      // függőleges húzást viszont capture fázisban elvesszük a gyermekektől,
      // hogy a lapozás a videófelületen és a sáv környékén is reagáljon.
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponderCapture: (_event, gesture) => shouldCaptureVideoSwipe(gesture.dx, gesture.dy),
      onMoveShouldSetPanResponder: (_event, gesture) => shouldCaptureVideoSwipe(gesture.dx, gesture.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_event, gesture) => handleSwipe(gesture),
      onPanResponderTerminate: (_event, gesture) => handleSwipe(gesture),
    });
  }, [posts, postIndex, post, currentUserId, tab, ownerVideoStates]);

  async function toggleLike() {
    if (!post) { const next=!liked; setLiked(next); setLikeCount(v=>Math.max(0,v+(next?1:-1))); return; }
    if (!currentUserId) { const {data}=await supabase.auth.getSession(); if(!data.session){Alert.alert('Bejelentkezés szükséges',tr("A kedveléshez jelentkezz be."));return;} setCurrentUserId(data.session.user.id); }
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
    if (!currentUserId) { Alert.alert('Bejelentkezés szükséges',tr("A mentéshez jelentkezz be.")); return; }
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

  async function sharePost(){setShareOpen(true);if(currentUserId){const {data}=await supabase.from('follows').select('following_id').eq('follower_id',currentUserId).limit(12);const ids=(data??[]).map((r:any)=>r.following_id);if(ids.length){const {data:profiles}=await supabase.from('profiles').select('id,username,display_name,avatar_url,role').in('id',ids);setSharePeople(profiles??[]);}}}
  const lastTap=React.useRef(0);
  const touchStart=React.useRef<{x:number;y:number}|null>(null);
  function onVideoTap(){const hasVideo=post?.media_type==='video'||(!post&&tab==='Neked');if(!hasVideo){setPaused(false);return;}const now=Date.now();if(now-lastTap.current<350){if(!liked)void toggleLike();lastTap.current=0;return;}lastTap.current=now;setTimeout(()=>{if(lastTap.current===now){const active=post&&postMovieIndex===null?player:moviePlayer;try{/* Tényleges lejátszási állapot dönt, nem a paused state: ha a videó nem mozog (autoplay ki vagy indítás elakadt), koppintásra indul; ha mozog, megáll. */if(active.playing){active.pause();setPaused(true);setUserPaused(true);}else{active.play();setPaused(false);setUserPaused(false);}}catch{}}},360);}

  const openAuthorProfile = () => { const authorId = post?.user_id || ownerProfile?.id; if (authorId && authorId !== currentUserId) router.push({pathname:'/creator-profile',params:{userId:authorId}}); else router.push('/profile'); };
  const showFollow = !!post && !!currentUserId && post.user_id !== currentUserId;
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}><StatusBar hidden />
    <View style={{ flex: 1, backgroundColor: '#070B19' }} {...swipeResponder.panHandlers} onTouchStart={(e)=>{touchStart.current={x:e.nativeEvent.pageX,y:e.nativeEvent.pageY};}} onTouchEnd={(e)=>{const s=touchStart.current;if(s&&Math.hypot(e.nativeEvent.pageX-s.x,e.nativeEvent.pageY-s.y)>12)return;if(e.nativeEvent.locationY<104)return;const {width,height}=Dimensions.get('window');if(e.nativeEvent.locationX>width-96&&e.nativeEvent.locationY>height-560&&e.nativeEvent.locationY<height-90)return;onVideoTap();}}>
      <AuroraBackdrop />
      {post?.media_type === 'image'
        ? <Image source={{ uri: post.media_url }} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
        : activeMovieIndex !== null
          ? <VideoView key="movie" player={moviePlayer} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} contentFit="cover" nativeControls={false} />
          : <VideoView key="real" player={player} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} contentFit="cover" nativeControls={false} />}
      {loading && <View style={{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center'}}><ActivityIndicator size="large" color={C.purple} /></View>}
      {!loading && !post && tab === 'Neked' && ownerVideoStates.length > 0 && !ownerVideoStates[movieIndex]?.canView && <View style={{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center',padding:28,backgroundColor:C.bg2}}><Ionicons name="lock-closed-outline" size={42} color={C.purple}/><Text style={{color:C.white,fontWeight:'900',fontSize:18,marginTop:12,textAlign:'center'}}>{tr("Ez a videó nem elérhető")}</Text><Text style={{color:C.muted,textAlign:'center',marginTop:7}}>{tr("Privát, követői vagy törölt tartalom.")}</Text></View>}
      {!loading && !post && tab !== 'Neked' && <View style={{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center',paddingHorizontal:26,backgroundColor:C.bg2}}>
        <BrandMark size={58}/>
        <Text style={{ color: C.white, fontWeight: '900', fontSize: 20, marginTop: 16 }}>{tr("Még nincs új videó")}</Text>
        <Text style={{ color: C.muted, textAlign: 'center', lineHeight: 21, marginTop: 8 }}>{tr("Kövess alkotókat, és itt jelennek meg a nyilvános bejegyzéseik.")}</Text>
        <TouchableOpacity onPress={() => router.push('/explore')} style={{ marginTop: 20, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 16, backgroundColor: '#0D1326' }}>
          <Text style={{ color: 'white', fontWeight: '900' }}>{tr("Alkotók felfedezése")}</Text>
        </TouchableOpacity>
      </View>}

      {userPaused&&<View pointerEvents="none" style={{position:'absolute',top:'42%',alignSelf:'center',width:84,height:84,borderRadius:42,backgroundColor:'#00000088',alignItems:'center',justifyContent:'center',zIndex:20}}><Ionicons name="play" size={44} color="white"/></View>}
      <View style={{ position: 'absolute', top: 10, left: 16, right: 16, zIndex: 25 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{flexDirection:'row',alignItems:'center',gap:6}}><BrandMark size={28}/><Wordmark compact/></View>
          <TouchableOpacity onPress={() => router.push('/explore')} style={{padding:6}} accessibilityRole="button" accessibilityLabel="Keresés">
            <Ionicons name="search" size={24} color="#F59E0B" />
          </TouchableOpacity>
        </View>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:24,marginTop:2}}>
          {(['Követed', 'Neked', 'Trending'] as const).map(item => (
            <TouchableOpacity key={item} onPress={() => {setTab(item);setPaused(false);setUserPaused(false);}} style={{alignItems:'center',paddingVertical:4}}>
              <Text style={{color:tab===item?'white':'#C7CEDD',fontWeight:tab===item?'900':'600',fontSize:14,textShadowColor:'#000000',textShadowRadius:4}}>{item==='Követed'?t('following'):item==='Neked'?t('forYou'):t('trending')}</Text>
              {tab===item&&<View style={{height:2,backgroundColor:'#F59E0B',borderRadius:2,marginTop:5,width:'82%'}}/>}
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <VideoActionRail
        avatarUri={post?authorAvatar:displayAvatarUri(ownerProfile)}
        authorName={post?(postMovieIndex!==null?(ownerVideoStates[movieIndex]?.author||formatProfileHandle(ownerProfile)):authorName):(ownerVideoStates[movieIndex]?.author||formatProfileHandle(ownerProfile))}
        authorId={post?.user_id||ownerProfile?.id}
        verified={post?authorVerified:true}
        liked={liked} likeCount={likeCount} saved={saved}
        canEdit={(!post && !!ownerVideoStates[movieIndex]?.canEdit) || (!!post && post.user_id === currentUserId)}
        canOwnerDelete={isOwner && !!post && post.user_id !== currentUserId}
        onOwnerDelete={() => post && ownerDeleteVideo(post.id, () => { setPosts(current => current.filter(x => x.id !== post.id)); setPost(null); })}
        showFollow={showFollow} following={following}
        commentLabel={t('comment')} commentCount={commentCount} saveLabel={t('save')} savedLabel={t('saved')} shareLabel={t('share')}
        onProfile={openAuthorProfile}
        onToggleFollow={() => void toggleFollow()}
        onLike={() => void toggleLike()}
        onComment={() => post?router.push({ pathname: '/comments', params: { postId: post.id } }):router.push({pathname:'/comments',params:{postId:'movie-'+movieIndex}})}
        onSave={() => void toggleBookmark()}
        onShare={() => void sharePost()}
        onEdit={() => router.push({ pathname: '/video-edit', params: post ? { postId: post.id } : { movieIndex: String(movieIndex) } } as any)}
      />

      {(!!post || tab === 'Neked') && <View style={{ position: 'absolute', left: 17, bottom: 126, right: 96 }}>
        <View style={{flexDirection:'row',alignItems:'center',gap:7}}><TouchableOpacity onPress={openAuthorProfile}><Text style={{ color: 'white', fontSize: 17, fontWeight: '900' }}>{post ? (postMovieIndex!==null ? (ownerVideoStates[movieIndex]?.author||formatProfileHandle(ownerProfile)) : authorName) : (ownerVideoStates[movieIndex]?.author||formatProfileHandle(ownerProfile))}</Text></TouchableOpacity><VerifiedBadge role={(postMovieIndex!==null||!post)?'owner':authorRole} height={19}/><LevelBadge level={0} compact role={(postMovieIndex!==null||!post)?'owner':authorRole}/><OwnerBadge role={(postMovieIndex!==null||!post)?'owner':authorRole} height={19}/></View>
        <Text style={{ color: 'white', fontSize: 14, marginTop: 6 }}>{post ? post.caption : (ownerVideoStates[movieIndex]?.title || ownerVideoByIndex(movieIndex).title)}</Text>
        <Text style={{ color: '#7DD3FC', fontSize: 12.5, marginTop: 4 }}>#VORQYNE #közösség #AI</Text>
        <Text style={{ color: 'white', fontSize: 12.5, marginTop: 5 }}>♪ VORQYNE Original Sound</Text>
      </View>}

    </View>
    <ShareSheet visible={shareOpen} onClose={()=>setShareOpen(false)} people={sharePeople.map((person:any)=>({id:person.id,name:person.display_name||person.username||'VORQYNE-tag',avatar:person.avatar_url,role:person.role,onPress:()=>router.push({pathname:'/private-messages',params:{postId:post?.id??'',to:person.username??''}})}))} actions={[
      {label:'Újraközlés',icon:'repeat',color:'#F59E0B',onPress:async()=>{if(post&&currentUserId){await supabase.from('post_reposts').insert({post_id:post.id,user_id:currentUserId});}}},
      {label:'Privát üzenetben',icon:'chatbubble-ellipses',color:'#F59E0B',onPress:()=>router.push({pathname:'/private-messages',params:{postId:post?.id??''}})},
      {label:'Külső megosztás',icon:'share-social',color:'#237BFF',onPress:()=>void Share.share({message:post?.caption?post.caption+'\n\nVORQYNE':(ownerVideoStates[movieIndex]?.title || ownerVideoByIndex(movieIndex).title)+' · '+(ownerVideoStates[movieIndex]?.author||formatProfileHandle(ownerProfile))+'\n\nVORQYNE'})},
      {label:'Mentés',icon:'bookmark',color:'#0EA5A4',onPress:()=>void toggleBookmark()},
      {label:'Bejelentés',icon:'warning',color:'#A57C1D',onPress:()=>router.push({pathname:'/video-report',params:{postId:post?post.id:'movie-'+movieIndex,authorId:post?post.user_id:(ownerProfile?.id??''),caption:post?(post.caption??''):(ownerVideoStates[movieIndex]?.title||ownerVideoByIndex(movieIndex).title)}})},
    ]}/>
    <PrimaryNav />
  </SafeAreaView>;
}
