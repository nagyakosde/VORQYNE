import {useAppTheme} from '@/lib/appTheme';
import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, ActivityIndicator, Alert, FlatList, Image } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C } from '@/lib/theme';
import { supabase } from './supabase';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { displayAvatarUri, isOwnerAccount } from '@/lib/avatarIdentity';
import { loadOwnerVideoStates, type OwnerVideoState } from '@/lib/ownerVideos';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import { XpBar } from '@/components/XpBar';
import { vorqynePosters } from '@/components/VorqynePosters';
import { OwnerModerationButton, ownerDeleteVideo, useIsOwner } from '@/components/OwnerControls';

type Profile = { id: string; username: string | null; display_name: string; bio: string | null; avatar_url?: string | null; role?: string | null };
type Post = { id: string; caption: string; media_type: string; media_url: string };
export default function CreatorProfile() {
 useAppTheme();
  const { userId } = useLocalSearchParams<{ userId?: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [ownerVideoStates, setOwnerVideoStates] = useState<OwnerVideoState[]>([]);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [following, setFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [creatorXp, setCreatorXp] = useState(0);
  const { isOwner } = useIsOwner();
  const isOwnProfile = !!viewerId && !!userId && viewerId === userId;
  const isOwnerProfile = !!profile && isOwnerAccount(profile.role, profile.username);
  const visibleOwnerVideos = isOwnerProfile ? ownerVideoStates.filter(video => video.canView) : [];
  const videoCount = posts.length + visibleOwnerVideos.length;
  const gridItems: any[] = [...visibleOwnerVideos.map(video => ({ ...video, kind: 'movie' })), ...posts.map(post => ({ ...post, kind: 'post' }))];

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!userId) { setLoading(false); return; }
      const { data: auth } = await supabase.auth.getUser();
      const viewer = auth.user?.id ?? null;
      if (alive) setViewerId(viewer);
      const [p, content, followers, follows] = await Promise.all([
        supabase.from('profiles').select('id,username,display_name,bio,avatar_url,role').eq('id', userId).maybeSingle(),
        supabase.from('posts').select('*').eq('user_id', userId).eq('status', 'published').order('created_at', { ascending: false }),
        supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', userId),
        supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', userId),
      ]);
      if (!alive) return;
      if (p.data) setProfile(p.data as Profile);
      try{const {data:lvl}=await supabase.from('user_levels').select('xp').eq('user_id',userId).maybeSingle(); if(alive) setCreatorXp(Number(lvl?.xp)||0);}catch{}
      setPosts(((content.data ?? []) as any[]).filter(post => !String(post.external_key || '').startsWith('movie-')) as Post[]);
      const ownerState = await loadOwnerVideoStates(supabase, viewer);
      if (alive) setOwnerVideoStates(ownerState.videos);
      setFollowerCount(followers.count ?? 0);
      setFollowingCount(follows.count ?? 0);
      if (viewer && viewer !== userId) {
        const { data: relation } = await supabase.from('follows').select('follower_id').eq('follower_id', viewer).eq('following_id', userId).maybeSingle();
        if (alive) setFollowing(!!relation);
      }
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [userId]);

  async function toggleFollow() {
    if (!viewerId || !userId || isOwnProfile) return;
    const next = !following;
    setFollowing(next);
    setFollowerCount(n => Math.max(0, n + (next ? 1 : -1)));
    const result = next
      ? await supabase.from('follows').insert({ follower_id: viewerId, following_id: userId })
      : await supabase.from('follows').delete().eq('follower_id', viewerId).eq('following_id', userId);
    if (result.error) {
      setFollowing(!next);
      setFollowerCount(n => Math.max(0, n + (next ? -1 : 1)));
      Alert.alert('Követés', result.error.message);
    }
  }

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderColor: C.line }}><TouchableOpacity onPress={() => router.back()}><Ionicons name="chevron-back" size={26} color={C.white}/></TouchableOpacity><Text style={{ color: C.white, fontSize: 19, fontWeight: '900', marginLeft: 12 }}>Alkotói profil</Text></View>
    {loading ? <ActivityIndicator color={C.purple} style={{ flex: 1 }} /> : !profile ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.muted }}>A profil nem található.</Text></View> :
      <FlatList data={gridItems} numColumns={2} keyExtractor={item => item.id} contentContainerStyle={{ padding: 14 }} ListHeaderComponent={<View style={{ padding: 16, backgroundColor: C.panel, borderRadius: 20, marginBottom: 16 }}>
        <View style={{alignItems:'center',justifyContent:'center',minHeight:150,marginBottom:10,overflow:'visible'}}><AvatarWithFrame size={84} uri={displayAvatarUri(profile)} name={profile.display_name} userId={profile.id} verified={profile.role==='owner'} verifiedBadgeSize={38} verifiedBadgeOffset={30}/></View><Text style={{ color: C.white, fontSize: 23, fontWeight: '900', textAlign:'center' }}>{profile.display_name}</Text>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,marginTop:4}}><Text style={{ color: C.muted }}>{formatProfileHandle(profile)}</Text><VerifiedBadge role={profile.role} height={19}/><LevelBadge level={0} compact role={profile.role}/><OwnerBadge role={profile.role} height={19}/></View>
        {!!profile.bio && <Text style={{ color: C.white, marginTop: 12 }}>{profile.bio}</Text>}
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginVertical: 18 }}><Text style={{ color: C.white }}>{followerCount} követő</Text><Text style={{ color: C.white }}>{followingCount} követés</Text><Text style={{ color: C.white }}>{videoCount} videó</Text></View>
        <View style={{marginHorizontal:-16,marginBottom:14}}><XpBar xp={creatorXp} ownProfile={isOwnProfile} role={profile.role} /></View>
        {isOwnProfile ? <TouchableOpacity onPress={() => router.replace('/profile')} style={{ padding: 13, borderRadius: 14, backgroundColor: '#223C52', alignItems: 'center' }}><Text style={{ color: C.white, fontWeight: '900' }}>Saját profil megnyitása</Text></TouchableOpacity> :
          <TouchableOpacity onPress={toggleFollow} disabled={!viewerId} style={{ padding: 13, borderRadius: 14, backgroundColor: following ? C.panel2 : '#407EB5', alignItems: 'center' }}><Text style={{ color: C.white, fontWeight: '900' }}>{!viewerId ? 'Jelentkezz be a követéshez' : following ? 'Követés leállítása' : 'Követés'}</Text></TouchableOpacity>}
        {isOwner && !isOwnProfile && !!userId && <OwnerModerationButton targetUserId={userId} targetName={profile.display_name} mode="user" />}
      </View>} ListEmptyComponent={<Text style={{ color: C.muted, textAlign: 'center', marginTop: 24 }}>Még nincs nyilvános videó.</Text>} renderItem={({ item }: any) => item.kind === 'movie' ? <TouchableOpacity onPress={() => router.push({ pathname: '/profile-video', params: { movieIndex: String(item.index), userId: profile.id } } as any)} accessibilityRole="button" accessibilityLabel={item.title + ' · ' + item.author} style={{ width: '48%', margin: '1%', minHeight: 150, borderRadius: 15, overflow: 'hidden', backgroundColor: C.panel, borderWidth: 1, borderColor: C.line }}><Image source={item.thumbnailUrl ? { uri: item.thumbnailUrl } : vorqynePosters[item.index] as any} resizeMode="cover" style={{ width: '100%', height: 104 }} /><View style={{ padding: 10 }}><Text numberOfLines={2} style={{ color: C.white, fontWeight: '800' }}>{item.title}</Text><View style={{flexDirection:'row',alignItems:'center',gap:5,marginTop:4}}><Text style={{ color: C.muted, fontSize: 11 }}>{item.author}</Text><VerifiedBadge role={profile.role} height={15}/><LevelBadge level={0} compact role={profile.role}/><OwnerBadge role={profile.role} height={15}/></View></View></TouchableOpacity> : <TouchableOpacity onPress={() => router.push({ pathname: '/profile-video', params: { postId: item.id } } as any)} style={{ width: '48%', margin: '1%', minHeight: 125, padding: 12, borderRadius: 15, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, justifyContent: 'space-between' }}><Ionicons name="play-circle-outline" size={28} color={C.purple}/><Text numberOfLines={3} style={{ color: C.white }}>{item.caption || 'VORQYNE-videó'}</Text>{isOwner && <TouchableOpacity onPress={() => ownerDeleteVideo(item.id, () => setPosts(current => current.filter(x => x.id !== item.id)))} accessibilityRole="button" accessibilityLabel="OWNER videó törlése mindenkinél" style={{ marginTop: 8, padding: 8, borderRadius: 10, backgroundColor: '#7F1D1D', alignItems: 'center' }}><Text style={{ color:C.white, fontSize: 11, fontWeight: '900' }}>OWNER · Törlés mindenkinél</Text></TouchableOpacity>}</TouchableOpacity>} />}
  </SafeAreaView>;
}
