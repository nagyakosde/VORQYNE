import React, { useEffect, useState } from 'react';
import { View, Text, Image, TouchableOpacity, SafeAreaView, StatusBar, Share, Alert, ActivityIndicator, PanResponder } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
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
  const [paused,setPaused]=useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [movieIndex, setMovieIndex] = useState(Math.min(3,Math.max(0,Number(params.movieIndex)||0)));
  const player = useVideoPlayer('', instance => { instance.loop = true; });
  const moviePlayer = useVideoPlayer(vorqyneMovie as any, instance => { instance.loop = true; });
  const [autoplay, setAutoplay] = useState(true);
  const [posterVisible, setPosterVisible] = useState(true);
  useEffect(() => { setPosterVisible(true); }, [post?.id, movieIndex]);
  useEffect(() => {
    const a = player.addListener('playingChange', ({ isPlaying }: any) => { if (isPlaying) setPosterVisible(false); });
    const b = moviePlayer.addListener('playingChange', ({ isPlaying }: any) => { if (isPlaying) setPosterVisible(false); });
    return () => { a.remove(); b.remove(); };
  }, [player, moviePlayer]);
  useEffect(() => { let alive = true; loadWellbeing().then(s => { if (alive) setAutoplay(s.autoplay); }).catch(() => {}); return () => { alive = false; }; }, []);

  useEffect(() => { try { const ownerIndex = post ? ownerMovieIndexFromSource(post.external_key, post.media_url) : null; if ((post && ownerIndex === null) || (!post && tab !== 'Neked')) { moviePlayer.pause(); return; } moviePlayer.replace(movieAssets[ownerIndex ?? movieIndex] as any); moviePlayer.loop = true; moviePlayer.muted = false; moviePlayer.volume = 1; if (autoplay) { moviePlayer.play(); setPaused(false); } else { moviePlayer.pause(); setPaused(true); } } catch {} }, [movieIndex, tab, post?.id, post?.external_key, post?.media_url, autoplay]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setPost(null);
    setPosts([]);
    setPostIndex(0);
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
        setPost(selected);
        if (!selected) return;

        const { data: profile } = await supabase.from('profiles').select('username,display_name,avatar_url,role')
          .eq('id', selected.user_id).maybeSingle();
        if (active) setAuthorName(isOwnerMoviePost(selected) ? OWNER_VIDEO_AUTHOR : authorDisplayName(profile)); setAuthorAvatar((profile as any)?.avatar_url||null); setAuthorVerified((profile as any)?.role==='owner' || isOwnerMoviePost(selected));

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
        if (active) Alert.alert('Videófolyam', error instanceof Error ? error.message : 'Nem sikerült betölteni a tartalmakat.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [tab, params.postId]);

  useEffect(() => {
    const ownerMovieIndex = post ? ownerMovieIndexFromSource(post.external_key, post.media_url) : null;
    if (post?.media_type === 'video' && post.media_url && ownerMovieIndex === null) {
      try {
        player.replace(post.media_url);
        player.loop = true;
        player.muted = false;
        player.volume = 1;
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
  }, [post?.id, post?.media_url, post?.media_type, post?.external_key, autoplay]);

  const swipeResponder = React.useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dy) > 12 && Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.15,
    onPanResponderRelease: (_event, gesture) => {
      if (Math.abs(gesture.dy) < 30) return;
      if (posts.length < 2) { if (tab !== 'Neked') return; setMovieIndex(i => { const available: number[] = ownerVideoStates.filter(v => v.canView).map(v => v.index as number); if (!available.length) return i; const pos = Math.max(0, available.indexOf(i)); return available[(pos + (gesture.dy < 0 ? 1 : available.length - 1)) % available.length]; }); return; }
      const nextIndex = gesture.dy < 0
        ? (postIndex + 1) % posts.length
        : (postIndex - 1 + posts.length) % posts.length;
      const nextPost = posts[nextIndex];
      setPostIndex(nextIndex);
      setPost(nextPost);
      setLiked(false);
      setSaved(false);
      setFollowing(false);
      setLikeCount(0);
      setAuthorName(isOwnerMoviePost(nextPost) ? OWNER_VIDEO_AUTHOR : '@VORQYNE alkotó');
      setAuthorVerified(isOwnerMoviePost(nextPost));
      void (async () => {
        const [{ data: profile }, { count }] = await Promise.all([
          supabase.from('profiles').select('username,display_name,avatar_url,role').eq('id', nextPost.user_id).maybeSingle(),
          supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', nextPost.id),
        ]);
        setAuthorName(isOwnerMoviePost(nextPost) ? OWNER_VIDEO_AUTHOR : authorDisplayName(profile)); setAuthorAvatar((profile as any)?.avatar_url||null); setAuthorVerified((profile as any)?.role==='owner' || isOwnerMoviePost(nextPost));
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
    },
  }), [posts, postIndex, currentUserId, tab, ownerVideoStates]);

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
  const lastTap=React.useRef(0);
  const touchStart=React.useRef<{x:number;y:number}|null>(null);
  function onVideoTap(){const hasVideo=post?.media_type==='video'||(!post&&tab==='Neked');if(!hasVideo){setPaused(false);return;}const now=Date.now();if(now-lastTap.current<350){if(!liked)void toggleLike();lastTap.current=0;return;}lastTap.current=now;setTimeout(()=>{if(lastTap.current===now){const active=post&&ownerMovieIndexFromSource(post.external_key,post.media_url)===null?player:moviePlayer;try{if(paused){active.play();setPaused(false);}else{active.pause();setPaused(true);}}catch{}}},360);}

  const openAuthorProfile = () => { const authorId = post?.user_id || ownerProfile?.id; if (authorId && authorId !== currentUserId) router.push({pathname:'/creator-profile',params:{userId:authorId}}); else router.push('/profile'); };
  const showFollow = !!post && !!currentUserId && post.user_id !== currentUserId;
  const activeOwnerMovieIndex = post ? ownerMovieIndexFromSource(post.external_key, post.media_url) : null;
  const activePoster = post?.thumbnail_url ? { uri: post.thumbnail_url } : activeOwnerMovieIndex !== null ? vorqynePosters[activeOwnerMovieIndex] : null;
  const localPoster = ownerVideoStates[movieIndex]?.thumbnailUrl ? { uri: ownerVideoStates[movieIndex].thumbnailUrl as string } : vorqynePosters[movieIndex];
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}><StatusBar hidden />
    <View style={{ flex: 1, backgroundColor: C.bg2 }} {...swipeResponder.panHandlers} onTouchStart={(e)=>{touchStart.current={x:e.nativeEvent.pageX,y:e.nativeEvent.pageY};}} onTouchEnd={(e)=>{const s=touchStart.current;if(s&&Math.hypot(e.nativeEvent.pageX-s.x,e.nativeEvent.pageY-s.y)>18)return;if(e.nativeEvent.locationY<72)return;onVideoTap();}}>
      {post?.media_type === 'image'
        ? <Image source={{ uri: post.media_url }} resizeMode="contain" style={{ position: 'absolute', width: '100%', height: '100%' }} />
        : post?.media_type === 'video'
          ? <><VideoView player={activeOwnerMovieIndex !== null ? moviePlayer : player} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="contain" nativeControls={false} />{posterVisible && !!activePoster && <Image pointerEvents="none" source={activePoster as any} resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />}</>
          : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26, paddingTop: 62, paddingBottom: 104 }}>
              {loading ? <ActivityIndicator size="large" color={C.purple} /> : tab === 'Neked' ? (
                <View style={{position:'absolute',top:0,left:0,right:0,bottom:0}}>
                  {ownerVideoStates.length && !ownerVideoStates[movieIndex]?.canView ? <View style={{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center',padding:28}}><Ionicons name="lock-closed-outline" size={42} color={C.purple}/><Text style={{color:'white',fontWeight:'900',fontSize:18,marginTop:12,textAlign:'center'}}>Ez a videó nem elérhető</Text><Text style={{color:C.muted,textAlign:'center',marginTop:7}}>Privát, követői vagy törölt tartalom.</Text></View> : <><VideoView player={moviePlayer} style={{position:'absolute',width:'100%',height:'100%'}} contentFit="contain" nativeControls={false}/>{posterVisible && <Image pointerEvents="none" source={localPoster as any} resizeMode="cover" style={{position:'absolute',width:'100%',height:'100%'}}/>}</>}
                  <View {...swipeResponder.panHandlers} style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'transparent'}} />
                  <View style={{position:'absolute',left:16,bottom:112}}><TouchableOpacity onPress={openAuthorProfile}><Text style={{color:'white',fontWeight:'900',fontSize:16}}>{OWNER_VIDEO_AUTHOR}</Text></TouchableOpacity><Text style={{color:'#E9DFF7',fontSize:12,marginTop:4}}>{ownerVideoStates[movieIndex]?.title || ownerVideoByIndex(movieIndex).title}</Text></View>
                </View>
              ) : (
                <>
                  <BrandMark size={58}/>
                  <Text style={{ color: C.white, fontWeight: '900', fontSize: 20, marginTop: 16 }}>Még nincs új videó</Text>
                  <Text style={{ color: C.muted, textAlign: 'center', lineHeight: 21, marginTop: 8 }}>Kövess alkotókat, és itt jelennek meg a nyilvános bejegyzéseik.</Text>
                  <TouchableOpacity onPress={() => router.push('/explore')} style={{ marginTop: 20, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 16, backgroundColor: '#8B35F2' }}>
                    <Text style={{ color: 'white', fontWeight: '900' }}>Alkotók felfedezése</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>}

      {paused&&<View pointerEvents="none" style={{position:'absolute',top:'42%',alignSelf:'center',width:84,height:84,borderRadius:42,backgroundColor:'#00000088',alignItems:'center',justifyContent:'center',zIndex:20}}><Ionicons name="play" size={44} color="white"/></View>}
      <View style={{ position: 'absolute', top: 8, left: 15, right: 15, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, backgroundColor: '#090611C9', borderWidth: 1, borderColor: '#F02BAF66', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{flexDirection:'row',alignItems:'center',gap:7}}><BrandMark size={24}/><Wordmark compact/></View>
        <View style={{flexDirection:'row',alignItems:'center',gap:11}}>
          {(['Követed', 'Neked', 'Trending'] as const).map(item => (
            <TouchableOpacity key={item} onPress={() => {setTab(item);setPaused(false);}} style={{alignItems:'center',paddingVertical:4}}>
              <Text style={{color:tab===item?C.white:'#AFA6C4',fontWeight:'900',fontSize:12}}>{item==='Követed'?t('following'):item==='Neked'?t('forYou'):t('trending')}</Text>
              {tab===item&&<View style={{height:2,backgroundColor:item==='Neked'?'#F02BAF':item==='Trending'?'#F6C453':C.cyan,borderRadius:2,marginTop:5,width:'82%'}}/>}
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={() => router.push('/explore')} style={{padding:3}} accessibilityRole="button" accessibilityLabel="Keresés">
            <PremiumIcon name="search" size={24} />
          </TouchableOpacity>
        </View>
      </View>
      {<View style={{ position: 'absolute', right: 12, bottom: 110, alignItems: 'center', gap: 17, zIndex:20 }}>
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

      {!!post && <View style={{ position: 'absolute', left: 17, bottom: 98, right: 82 }}>
        <TouchableOpacity onPress={openAuthorProfile}><Text style={{ color: 'white', fontSize: 16, fontWeight: '900' }}>{authorName}</Text></TouchableOpacity>
        <Text style={{ color: 'white', fontSize: 13, marginTop: 5 }}>{post.caption}</Text>
        <Text style={{ color: 'white', fontSize: 11, marginTop: 4 }}>#VORQYNE #közösség</Text>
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
