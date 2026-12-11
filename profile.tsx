import React, { useCallback, useEffect, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, ScrollView, Share, Alert, ActivityIndicator, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from '@/components/Brand';
import { GlassCard, Stat } from '@/components/PremiumUI';
import { supabase } from './supabase';
import { PrimaryNav } from '@/components/PrimaryNav';

type Post = { id: string; caption: string; media_type: string; media_url: string };
function ActionTile({ icon, label, onPress }: { icon: any; label: string; onPress?: () => void }) {
  return <TouchableOpacity onPress={onPress} activeOpacity={0.82} style={{ width: '31%', minHeight: 88, marginBottom: 10, borderRadius: 18, borderWidth: 1, borderColor: '#65458C', backgroundColor: '#121629', alignItems: 'center', justifyContent: 'center', padding: 9 }}>
    <LinearGradient colors={['#9D4EDD22', '#42D9F522']} style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={23} color={C.purple} /></LinearGradient>
    <Text style={{ color: C.white, fontSize: 11, fontWeight: '700', marginTop: 7, textAlign: 'center' }}>{label}</Text>
  </TouchableOpacity>;
}
export default function Profile() {
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('VORQYNE-felhasználó');
  const [username, setUsername] = useState('@felhasználó');
  const [bio, setBio] = useState('Üdvözlünk a VORQYNE közösségében!');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [role, setRole] = useState('member');
  const [followers, setFollowers] = useState('0');
  const [following, setFollowing] = useState('0');
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useFocusEffect(useCallback(() => {
    let alive = true;
    (async () => {
      try {
        const { data: auth, error: authError } = await supabase.auth.getSession();
        if (authError) throw authError;
        const user = auth.session?.user;
        if (!user) {
          if (alive) {
            setUserId(null);
            setDisplayName('Vendég');
            setUsername('@vendég');
            setBio('Jelentkezz be, hogy megjelenjen a saját profilod.');
            setMyPosts([]);
          }
          return;
        }
        if (alive) setUserId(user.id);
        const [{ data: profile, error: profileError }, { data: posts, error: postsError }, { count: followerCount }, { count: followingCount }, { count: unreadCount }] = await Promise.all([
          supabase.from('profiles').select('username,display_name,avatar_url,bio,role').eq('id', user.id).maybeSingle(),
          supabase.from('posts').select('id,caption,media_type,media_url').eq('user_id', user.id).eq('status', 'published').order('created_at', { ascending: false }),
          supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', user.id),
          supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', user.id),
          supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('recipient_id', user.id).is('read_at', null),
        ]);
        if (profileError) throw profileError;
        if (postsError) throw postsError;
        if (!alive) return;
        const fallbackName = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'VORQYNE-felhasználó';
        const resolvedUsername = profile?.username || user.email?.split('@')[0] || 'felhasználó';
        setDisplayName(profile?.display_name || fallbackName);
        setUsername('@' + String(resolvedUsername).replace(/^@/, ''));
        setBio(profile?.bio || user.user_metadata?.bio || 'Oszd meg a történeteidet a VORQYNE közösségével.');
        setAvatarUrl(profile?.avatar_url || null);
        setRole(profile?.role || 'member');
        setMyPosts((posts ?? []) as Post[]);
        setFollowers(String(followerCount ?? 0));
        setFollowing(String(followingCount ?? 0));
        setUnreadNotifications(unreadCount ?? 0);
      } catch (error) {
        if (alive) Alert.alert('Profil betöltése', error instanceof Error ? error.message : 'Nem sikerült betölteni a profilt.');
      } finally {
        if (alive) { setPostsLoading(false); setProfileLoading(false); }
      }
    })();
    return () => { alive = false; };
  }, []));

  useEffect(() => {
    if (!userId) return;
    const channel = supabase.channel('profile-notifications-' + userId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'recipient_id=eq.' + userId }, payload => {
        const notice = payload.new as { read_at?: string | null };
        if (!notice.read_at) setUnreadNotifications(count => count + 1);
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [userId]);

  async function shareProfile() {
    try { await Share.share({ message: 'Csatlakozz hozzám a VORQYNE-on: ' + username }); }
    catch { Alert.alert('Megosztás', 'A megosztás most nem sikerült.'); }
  }
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 118 }} showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, paddingBottom: 18 }}>
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingRight: 8 }}><Ionicons name="chevron-back" size={22} color={C.white}/></TouchableOpacity>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><BrandMark size={36} /><Wordmark small /></View>
        <View style={{ flexDirection: 'row', gap: 18 }}>
          <TouchableOpacity onPress={() => router.push('/settings')}><Ionicons name="settings-outline" size={23} color={C.white} /></TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/notifications')} style={{ position: 'relative', padding: 2 }}><Ionicons name="notifications-outline" size={23} color={C.white} />{unreadNotifications > 0 && <View style={{ position: 'absolute', top: -1, right: -2, minWidth: 9, height: 9, borderRadius: 5, backgroundColor: C.pink, borderWidth: 1, borderColor: C.bg }} />}</TouchableOpacity>
        </View>
      </View>
      <LinearGradient colors={['#421A63', '#111326', '#090D1B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 25, borderWidth: 1, borderColor: '#A855F799', padding: 17, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <LinearGradient colors={['#E879F9', '#7C3AED', '#22D3EE']} style={{ width: 116, height: 116, borderRadius: 58, padding: 3, borderWidth: 2, borderColor: C.pink, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 106, height: 106, borderRadius: 53, backgroundColor: '#111827', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{avatarUrl ? <Image source={{ uri: avatarUrl }} style={{ width: 106, height: 106, borderRadius: 53 }} /> : <BrandMark size={57} />}</View>
          </LinearGradient>
          <View style={{ flex: 1, marginLeft: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}><Text numberOfLines={2} style={{ color: C.white, fontSize: 21, fontWeight: '900' }}>{profileLoading ? 'Profil betöltése…' : displayName}</Text></View>
            <Text style={{ color: '#D8C8F5', fontSize: 13, marginTop: 5 }}>{username}</Text>
            <View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:8}}>{userId ? <><View style={{width:19,height:19,borderRadius:6,backgroundColor:'#7C3AED',alignItems:'center',justifyContent:'center'}}><BrandMark size={18}/></View><Text style={{color:'#C4B5FD',fontSize:11,fontWeight:'900'}}>VORQYNE TAG</Text></> : <Text style={{ color: C.muted, fontSize: 12 }}>Vendég mód</Text>}</View>
            {role === 'owner' && <View style={{alignSelf:'flex-start',marginTop:7,paddingHorizontal:9,paddingVertical:5,borderRadius:9,backgroundColor:'#3B2A13',borderWidth:1,borderColor:'#D6A84F'}}><Text style={{color:'#FCD34D',fontSize:10,fontWeight:'900',letterSpacing:1}}>FŐTULAJDONOS · FŐADMIN</Text></View>}
          </View>
        </View>
        <Text style={{ color: '#E8E2F2', fontSize: 13, lineHeight: 20, marginTop: 16 }}>{bio}</Text>
        <View style={{ flexDirection: 'row', marginTop: 18, paddingVertical: 13, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#FFFFFF18' }}><Stat value={followers} label="Követő" /><Stat value={following} label="Követés" /><Stat value={String(myPosts.length)} label="Bejegyzés" /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <TouchableOpacity onPress={() => userId ? router.push('/profile-edit') : router.push('/login')} style={{ flex: 1 }}><LinearGradient colors={['#A855F7', '#6D28D9']} style={{ height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}><Ionicons name={userId ? 'create-outline' : 'log-in-outline'} size={18} color="white" /><Text style={{ color: 'white', fontWeight: '900' }}>{userId ? 'Profil szerkesztése' : 'Bejelentkezés'}</Text></LinearGradient></TouchableOpacity>
          <TouchableOpacity onPress={shareProfile} style={{ width: 48, height: 46, borderRadius: 14, borderWidth: 1, borderColor: '#8B5CF6', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="share-social-outline" size={20} color={C.white} /></TouchableOpacity>
        </View>
      </LinearGradient>
      <Text style={{ color: C.white, fontSize: 16, fontWeight: '900', marginTop: 23, marginBottom: 12 }}>Alkotói központ</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <ActionTile icon="radio-outline" label="Élő adás" onPress={() => router.push('/live')} />
        <ActionTile icon="gift-outline" label="Ajándékok" onPress={() => router.push('/gifts')} />
        <ActionTile icon="wallet-outline" label="COIN tárca" onPress={() => router.push('/wallet')} />
        <ActionTile icon="bookmark-outline" label="Mentett" onPress={() => router.push('/saved')} />
        <ActionTile icon="bar-chart-outline" label="Statisztikák" onPress={() => router.push('/stats')} />
        <ActionTile icon="analytics-outline" label="Alkotói központ" onPress={() => router.push('/creator-center')} />
        {role === 'owner' && <ActionTile icon="shield-checkmark" label="Főadmin panel" onPress={() => router.push('/admin')} />}
      </View>
      <View style={{ marginTop: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: C.white, fontSize: 18, fontWeight: '900' }}>Videóim</Text>
        <Text style={{ color: C.muted, fontSize: 11 }}>{myPosts.length} bejegyzés</Text>
      </View>
      {postsLoading ? <ActivityIndicator color={C.purple} style={{ margin: 20 }} /> : myPosts.length === 0 ?
        <GlassCard><Text style={{ color: C.muted, textAlign: 'center' }}>A közzétett videóid itt jelennek majd meg az adatlapodon.</Text></GlassCard> :
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {myPosts.map(post => <TouchableOpacity key={post.id} onPress={() => router.push({ pathname: '/video-player', params: { url: post.media_url, caption: post.caption || '' } })} activeOpacity={0.88} style={{ width: '31.5%', height: 154, marginBottom: 9, borderRadius: 13, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
            {post.media_type === 'image'
              ? <Image source={{ uri: post.media_url }} resizeMode="cover" style={{ width:'100%',height:'100%' }}/>
              : <View style={{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:'#17112A'}}><LinearGradient colors={['#6D28D955','#0B0D1A']} style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/><Ionicons name="play-circle" size={35} color="#E9D5FF"/></View>}
            <LinearGradient colors={['transparent','#05040DEB']} style={{position:'absolute',left:0,right:0,bottom:0,height:62,justifyContent:'flex-end',padding:7}}>
              <Text numberOfLines={2} style={{ color: 'white', fontWeight: '700', fontSize:10 }}>{post.caption || 'VORQYNE-tartalom'}</Text>
            </LinearGradient>
          </TouchableOpacity>)}
        </View>}
      <GlassCard style={{ marginTop: 5 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name="sparkles" size={21} color={C.cyan} /><Text style={{ color: C.white, fontWeight: '900', fontSize: 14, marginLeft: 9 }}>VORQYNE Creator</Text></View><Text style={{ color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 7 }}>A saját profilod központi helye: tartalmak, élő adások, ajándékok és alkotói eszközök.</Text></GlassCard>
    </ScrollView>
    <PrimaryNav />
  </SafeAreaView>;
}
