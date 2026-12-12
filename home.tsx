import React, { useEffect, useState } from 'react';
import { View, Text, Image, TouchableOpacity, SafeAreaView, StatusBar, Share, Alert, ActivityIndicator, PanResponder } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { C } from '@/lib/theme';
import { BrandMark } from '@/components/Brand';
import { supabase } from './supabase';

type FeedPost = { id: string; user_id: string; caption: string; media_type: 'video' | 'image'; media_url: string };

export default function Home() {
  const [tab, setTab] = useState<'Neked' | 'Követések'>('Neked');
  const [liked, setLiked] = useState(false);
  const [following, setFollowing] = useState(false);
  const [post, setPost] = useState<FeedPost | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [postIndex, setPostIndex] = useState(0);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState('@VORQYNE alkotó');
  const [authorAvatarUrl, setAuthorAvatarUrl] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const player = useVideoPlayer('', instance => { instance.loop = true; });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPost(null);
    setPosts([]);
    setPostIndex(0);
    setLiked(false);
    setFollowing(false);
    setAuthorAvatarUrl(null);
    setPaused(false);
    (async () => {
      try {
        const { data: auth } = await supabase.auth.getSession();
        const uid = auth.session?.user?.id ?? null;
        if (active) setCurrentUserId(uid);

        let query = supabase.from('posts').select('id,user_id,caption,media_type,media_url')
          .eq('status', 'published').eq('visibility', 'public');
        if (tab === 'Követések') {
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
        const feedItems = (posts ?? []) as FeedPost[];
        const selected = feedItems[0] ?? null;
        if (!active) return;
        setPosts(feedItems);
        setPostIndex(0);
        setPost(selected);
        if (!selected) return;

        const { data: profile } = await supabase.from('profiles').select('username,display_name,avatar_url')
          .eq('id', selected.user_id).maybeSingle();
        if (active) {
          setAuthorName(profile?.username ? '@' + profile.username : profile?.display_name || '@VORQYNE alkotó');
          setAuthorAvatarUrl(profile?.avatar_url ?? null);
        }

        if (uid) {
          const [{ data: existingLike }, { data: relation }, { count }] = await Promise.all([
            supabase.from('post_likes').select('post_id').eq('post_id', selected.id).eq('user_id', uid).maybeSingle(),
            selected.user_id !== uid
              ? supabase.from('follows').select('follower_id').eq('follower_id', uid).eq('following_id', selected.user_id).maybeSingle()
              : Promise.resolve({ data: null, error: null }),
            supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', selected.id),
          ]);
          if (active) {
            setLiked(!!existingLike);
            setFollowing(!!relation);
            setLikeCount(count ?? 0);
          }
        } else {
          const { count } = await supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', selected.id);
          if (active) setLikeCount(count ?? 0);
        }
      } catch (error) {
        if (active) Alert.alert('Videófolyam', error instanceof Error ? error.message : 'Nem sikerült betölteni a tartalmakat.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [tab]);

  useEffect(() => {
    if (post?.media_type === 'video' && post.media_url) {
      try {
        player.replace(post.media_url);
        player.muted = muted;
        player.play();
        setPaused(false);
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
  }, [post?.id, post?.media_url, post?.media_type]);

  useEffect(() => {
    player.muted = muted;
  }, [muted, player]);

  const swipeResponder = React.useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dy) > 24 && Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.15,
    onPanResponderRelease: (_event, gesture) => {
      if (Math.abs(gesture.dy) < 45 || posts.length < 2) return;
      const nextIndex = gesture.dy < 0
        ? (postIndex + 1) % posts.length
        : (postIndex - 1 + posts.length) % posts.length;
      const nextPost = posts[nextIndex];
      setPostIndex(nextIndex);
      setPost(nextPost);
      setLiked(false);
      setFollowing(false);
      setLikeCount(0);
      setAuthorName('@VORQYNE alkotó');
      setAuthorAvatarUrl(null);
      setPaused(false);
      void (async () => {
        const [{ data: profile }, { count }] = await Promise.all([
          supabase.from('profiles').select('username,display_name,avatar_url').eq('id', nextPost.user_id).maybeSingle(),
          supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', nextPost.id),
        ]);
        setAuthorName(profile?.username ? '@' + profile.username : profile?.display_name || '@VORQYNE alkotó');
        setAuthorAvatarUrl(profile?.avatar_url ?? null);
        setLikeCount(count ?? 0);
        if (currentUserId && currentUserId !== nextPost.user_id) {
          const { data: relation } = await supabase.from('follows').select('follower_id').eq('follower_id', currentUserId).eq('following_id', nextPost.user_id).maybeSingle();
          setFollowing(!!relation);
        }
        if (currentUserId) {
          const { data: likedRow } = await supabase.from('post_likes').select('post_id').eq('post_id', nextPost.id).eq('user_id', currentUserId).maybeSingle();
          setLiked(!!likedRow);
        }
      })();
    },
  }), [posts, postIndex, currentUserId]);

  async function toggleLike() {
    if (!post || !currentUserId) {
      Alert.alert('Bejelentkezés szükséges', 'A kedveléshez jelentkezz be.');
      return;
    }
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

  async function sharePost() {
    try { await Share.share({ message: post?.caption ? post.caption + '\n\nVORQYNE' : 'Nézd meg a VORQYNE közösségét!' }); }
    catch { Alert.alert('Megosztás', 'A megosztás most nem sikerült.'); }
  }

  function togglePlayback() {
    if (!post || post.media_type !== 'video') return;
    if (paused) player.play();
    else player.pause();
    setPaused(value => !value);
  }

  const showFollow = !!post && !!currentUserId && post.user_id !== currentUserId;
  return <SafeAreaView style={{ flex: 1, backgroundColor: '#050711' }}><StatusBar hidden />
    <View style={{ flex: 1, backgroundColor: '#080B16' }} {...swipeResponder.panHandlers}>
      {post?.media_type === 'image'
        ? <Image source={{ uri: post.media_url }} resizeMode="contain" style={{ position: 'absolute', width: '100%', height: '100%' }} />
        : post?.media_type === 'video'
          ? <VideoView player={player} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="contain" nativeControls={false} />
          : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, paddingTop: 56, paddingBottom: 100 }}>
              {loading ? <ActivityIndicator size="large" color={C.purple} /> : <>
                <TouchableOpacity onPress={() => router.push('/explore')} activeOpacity={0.9} accessibilityRole="button" accessibilityLabel="Kiemelt alkotó felfedezése" style={{ width: 174, height: 224, borderRadius: 25, overflow: 'hidden', borderWidth: 1.5, borderColor: '#A78BFA', backgroundColor: '#171329', shadowColor: C.purple, shadowOpacity: 0.45, shadowRadius: 20, elevation: 10 }}>
                  <Image source={require('./feed-creator-demo.png')} resizeMode="cover" style={{ position: 'absolute', width: 250, height: 398, left: -38, top: -96 }} />
                  <View style={{ position: 'absolute', top: 11, left: 11, borderRadius: 20, backgroundColor: '#090D18D9', paddingHorizontal: 10, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Ionicons name="sparkles" size={12} color={C.cyan} />
                    <Text style={{ color: '#F3E8FF', fontSize: 9, fontWeight: '900', letterSpacing: 1 }}>KIEMELT ALKOTÓ</Text>
                  </View>
                  <View style={{ position: 'absolute', alignSelf: 'center', top: 89, width: 46, height: 46, borderRadius: 23, backgroundColor: '#090D18B8', borderWidth: 1, borderColor: '#D8B4FE', alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="play" size={21} color="#FFFFFF" />
                  </View>
                  <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 12, paddingVertical: 11, backgroundColor: '#080B16D9' }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>Új arcok. Új történetek.</Text>
                    <Text style={{ color: '#D5C8E8', fontSize: 10, marginTop: 3 }}>VORQYNE · Creator preview</Text>
                  </View>
                </TouchableOpacity>
                <BrandMark size={44} />
                <Text style={{ color: C.white, fontWeight: '900', fontSize: 20, marginTop: 8, textAlign: 'center' }}>{tab === 'Követések' ? 'Még nincs új tartalom' : 'A VORQYNE hamarosan megtelik élettel'}</Text>
                <Text style={{ color: C.muted, textAlign: 'center', lineHeight: 21, marginTop: 8 }}>{tab === 'Követések' ? 'Kövess alkotókat, és itt jelennek meg a nyilvános bejegyzéseik.' : 'Amint közzétesznek videókat és képeket az alkotók, itt fedezheted fel őket.'}</Text>
                <TouchableOpacity onPress={() => router.push('/explore')} style={{ marginTop: 18, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 16, backgroundColor: '#6D28D9' }}><Text style={{ color: 'white', fontWeight: '900' }}>Alkotók felfedezése</Text></TouchableOpacity>
              </>}
            </View>}

      <View style={{ position: 'absolute', top: 8, left: 14, right: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><BrandMark size={30} /><Text style={{ color: C.white, fontWeight: '900', fontSize: 17, letterSpacing: 2 }}>VORQYNE™</Text></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Text onPress={() => setTab('Neked')} style={{ color: tab === 'Neked' ? C.white : '#C8BBD9', fontWeight: '900' }}>Neked</Text>
          <Text onPress={() => setTab('Követések')} style={{ color: tab === 'Követések' ? C.white : '#C8BBD9', fontWeight: '900' }}>Követések</Text>
          <Ionicons name="wallet-outline" size={22} color="#67E8F9" onPress={() => router.push('/wallet')} />
          <Ionicons name="search" size={22} color="white" onPress={() => router.push('/explore')} />
          <Ionicons name="notifications-outline" size={22} color="white" onPress={() => router.push('/notifications')} />
          {!!post && post.media_type === 'video' && <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={21} color="white" onPress={() => setMuted(value => !value)} />}
        </View>
      </View>

      {!!post && post.media_type === 'video' && paused && <TouchableOpacity onPress={togglePlayback} accessibilityRole="button" accessibilityLabel="Videó lejátszása" style={{ position: 'absolute', alignSelf: 'center', top: '43%', width: 66, height: 66, borderRadius: 33, backgroundColor: '#090D18B8', borderWidth: 1, borderColor: '#D8B4FE', alignItems: 'center', justifyContent: 'center', zIndex: 5 }}><Ionicons name="play" size={30} color="#FFFFFF" /></TouchableOpacity>}

      {!!post && <View style={{ position: 'absolute', right: 12, bottom: 112, alignItems: 'center', gap: 19 }}>
        {post.media_type === 'video' && <TouchableOpacity onPress={togglePlayback} accessibilityRole="button" accessibilityLabel={paused ? 'Videó lejátszása' : 'Videó szüneteltetése'}><Ionicons name={paused ? 'play-circle' : 'pause-circle'} size={30} color="white" /><Text style={{ color: 'white', fontSize: 9, textAlign: 'center' }}>{paused ? 'Lejátszás' : 'Szünet'}</Text></TouchableOpacity>}
        {showFollow && <TouchableOpacity onPress={toggleFollow}><Ionicons name={following ? 'person' : 'person-add'} size={26} color={following ? C.cyan : 'white'} /><Text style={{ color: 'white', fontSize: 9 }}>{following ? 'Követed' : 'Követés'}</Text></TouchableOpacity>}
        <TouchableOpacity onPress={toggleLike}><Ionicons name={liked ? 'heart' : 'heart-outline'} size={31} color={liked ? C.pink : 'white'} /><Text style={{ color: 'white', fontSize: 10, textAlign: 'center' }}>{likeCount}</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => router.push({ pathname: '/comments', params: { postId: post.id } })}><Ionicons name="chatbubble-ellipses-outline" size={29} color="white" /><Text style={{ color: 'white', fontSize: 10 }}>Komment</Text></TouchableOpacity>
        <TouchableOpacity onPress={sharePost}><Ionicons name="arrow-redo-outline" size={29} color="white" /><Text style={{ color: 'white', fontSize: 10 }}>Megosztás</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => router.push({ pathname: '/gifts', params: { receiverId: post.user_id, postId: post.id } })}><Ionicons name="gift" size={31} color={C.purple} /></TouchableOpacity>
      </View>}

      {!!post && <View style={{ position: 'absolute', left: 17, bottom: 100, right: 82 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 8 }}>
          <Image source={authorAvatarUrl ? { uri: authorAvatarUrl } : require('./feed-creator-demo.png')} style={{ width: 39, height: 39, borderRadius: 20, borderWidth: 1.5, borderColor: C.purple, backgroundColor: '#211535' }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: 'white', fontSize: 15, fontWeight: '900' }}>{authorName}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 }}>
              <Ionicons name="musical-note" size={11} color="#E9D5FF" />
              <Text style={{ color: '#E8E1F2', fontSize: 10 }} numberOfLines={1}>Eredeti hang · {authorName}</Text>
            </View>
          </View>
        </View>
        <Text style={{ color: 'white', fontSize: 13, lineHeight: 18 }}>{post.caption}</Text>
        <Text style={{ color: 'white', fontSize: 11, marginTop: 4 }}>#VORQYNE #közösség</Text>
      </View>}

      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 78, paddingBottom: 8, backgroundColor: '#090D18E8', borderTopWidth: 1, borderTopColor: '#8B5CF655', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
        {[[ 'home', 'Kezdőlap', '/home'], ['compass', 'Felfedezés', '/explore'], ['add-circle', 'Létrehozás', '/create'], ['radio', 'LIVE', '/live'], ['person', 'Profil', '/profile']].map(([ic, label, path]) =>
          <TouchableOpacity key={label} onPress={() => router.push(path as any)} style={{ alignItems: 'center', justifyContent: 'center', minWidth: 52, minHeight: 52 }}>
            <Ionicons name={ic as any} size={label === 'Létrehozás' ? 30 : 23} color={label === 'Létrehozás' ? C.cyan : label === 'Kezdőlap' ? C.purple : C.white} />
            <Text style={{ color: C.white, fontSize: 9, fontWeight: '700', marginTop: 3 }}>{label}</Text>
          </TouchableOpacity>)}
      </View>
    </View>
  </SafeAreaView>;
}
