import React, { useEffect, useState } from 'react';
import { View, Text, ImageBackground, TouchableOpacity, SafeAreaView, StatusBar, Share, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { BrandMark } from '@/components/Brand';
import { supabase } from './supabase';

const portrait = require('./creator-portrait-reference.png');

export default function Home() {
  const [tab, setTab] = useState('Neked');
  const [liked, setLiked] = useState(false);
  const [following, setFollowing] = useState(false);
  const [postId, setPostId] = useState<string | null>(null);
  const [authorId, setAuthorId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState('@VORQYNE');
  const [caption, setCaption] = useState('Fedezd fel a VORQYNE közösségét!');
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!active) return;
      const uid = auth.user?.id ?? null;
      setCurrentUserId(uid);
      const { data: post } = await supabase.from('posts').select('id,user_id,caption')
        .eq('status', 'published').eq('visibility', 'public')
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (!active || !post) return;
      setPostId(post.id);
      setAuthorId(post.user_id);
      setCaption(post.caption || '');
      const { data: profile } = await supabase.from('profiles').select('username,display_name').eq('id', post.user_id).maybeSingle();
      if (active) setAuthorName(profile?.username ? '@' + profile.username : profile?.display_name || '@VORQYNE');
      if (uid) {
        const { data: existing } = await supabase.from('post_likes').select('post_id').eq('post_id', post.id).eq('user_id', uid).maybeSingle();
        if (active) setLiked(!!existing);
        if (post.user_id !== uid) {
          const { data: relation } = await supabase.from('follows').select('follower_id').eq('follower_id', uid).eq('following_id', post.user_id).maybeSingle();
          if (active) setFollowing(!!relation);
        }
      }
      const { count } = await supabase.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', post.id);
      if (active) setLikeCount(count ?? 0);
    })();
    return () => { active = false; };
  }, []);

  async function toggleLike() {
    if (!postId || !currentUserId) {
      Alert.alert('Bejelentkezés szükséges', 'A kedveléshez jelentkezz be, és nyiss meg egy közzétett videót.');
      return;
    }
    const next = !liked;
    setLiked(next);
    setLikeCount(v => Math.max(0, v + (next ? 1 : -1)));
    const result = next
      ? await supabase.from('post_likes').insert({ post_id: postId, user_id: currentUserId })
      : await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', currentUserId);
    if (result.error) {
      setLiked(!next);
      setLikeCount(v => Math.max(0, v + (next ? -1 : 1)));
      Alert.alert('Nem sikerült', result.error.message);
    }
  }

  async function toggleFollow() {
    if (!postId || !authorId || !currentUserId || authorId === currentUserId) return;
    const next = !following;
    setFollowing(next);
    const result = next
      ? await supabase.from('follows').insert({ follower_id: currentUserId, following_id: authorId })
      : await supabase.from('follows').delete().eq('follower_id', currentUserId).eq('following_id', authorId);
    if (result.error) {
      setFollowing(!next);
      Alert.alert('Követés', result.error.message);
    }
  }

  async function sharePost() {
    try { await Share.share({ message: 'Nézd meg a VORQYNE közösségét!' }); }
    catch { Alert.alert('Megosztás', 'A megosztás most nem sikerült.'); }
  }

  const showFollow = !!authorId && !!currentUserId && authorId !== currentUserId;
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}><StatusBar hidden />
    <ImageBackground source={portrait} resizeMode="cover" style={{ flex: 1 }}>
      <View style={{ position: 'absolute', top: 10, left: 14, right: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><BrandMark size={30} /><Text style={{ color: C.white, fontWeight: '900', fontSize: 17, letterSpacing: 2 }}>VORQYNE™</Text></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <Text onPress={() => setTab('Neked')} style={{ color: tab === 'Neked' ? C.white : '#C8BBD9', fontWeight: '900' }}>Neked</Text>
          <Text onPress={() => setTab('Követések')} style={{ color: tab === 'Követések' ? C.white : '#C8BBD9', fontWeight: '900' }}>Követések</Text>
          <Ionicons name="search" size={22} color="white" onPress={() => router.push('/explore')} />
          <Ionicons name="notifications-outline" size={22} color="white" onPress={() => router.push('/notifications')} />
        </View>
      </View>
      <View style={{ position: 'absolute', right: 12, bottom: 112, alignItems: 'center', gap: 19 }}>
        {showFollow && <TouchableOpacity onPress={toggleFollow}><Ionicons name={following ? "person" : "person-add"} size={26} color={following ? C.cyan : "white"} /><Text style={{ color: "white", fontSize: 9 }}>{following ? "Követed" : "Követés"}</Text></TouchableOpacity>}
        <TouchableOpacity onPress={toggleLike}><Ionicons name={liked ? 'heart' : 'heart-outline'} size={31} color={liked ? C.pink : 'white'} /><Text style={{ color: 'white', fontSize: 10, textAlign: 'center' }}>{likeCount}</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => router.push(postId ? { pathname: '/comments', params: { postId } } : '/comments')}><Ionicons name="chatbubble-ellipses-outline" size={29} color="white" /><Text style={{ color: 'white', fontSize: 10 }}>Komment</Text></TouchableOpacity>
        <TouchableOpacity onPress={sharePost}><Ionicons name="arrow-redo-outline" size={29} color="white" /><Text style={{ color: 'white', fontSize: 10 }}>Megosztás</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => router.push('/gifts')}><Ionicons name="gift" size={31} color={C.purple} /></TouchableOpacity>
      </View>
      <View style={{ position: 'absolute', left: 17, bottom: 100, right: 82 }}>
        <Text style={{ color: 'white', fontSize: 16, fontWeight: '900' }}>{authorName}</Text>
        <Text style={{ color: 'white', fontSize: 13, marginTop: 5 }}>{caption}</Text>
        <Text style={{ color: 'white', fontSize: 11, marginTop: 4 }}>#VORQYNE #közösség</Text>
      </View>
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 78, paddingBottom: 8, backgroundColor: '#090D18E8', borderTopWidth: 1, borderTopColor: '#8B5CF655', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
        {[[ 'home', 'Kezdőlap', '/home'], ['compass', 'Felfedezés', '/explore'], ['add-circle', 'Létrehozás', '/create'], ['radio', 'LIVE', '/live'], ['person', 'Profil', '/profile']].map(([ic, label, path]) =>
          <TouchableOpacity key={label} onPress={() => router.push(path as any)} style={{ alignItems: 'center', justifyContent: 'center', minWidth: 52, minHeight: 52 }}>
            <Ionicons name={ic as any} size={label === 'Létrehozás' ? 30 : 23} color={label === 'Létrehozás' ? C.cyan : label === 'Kezdőlap' ? C.purple : C.white} />
            <Text style={{ color: C.white, fontSize: 9, fontWeight: '700', marginTop: 3 }}>{label}</Text>
          </TouchableOpacity>)}
      </View>
    </ImageBackground>
  </SafeAreaView>;
}
