import {useAppTheme} from '@/lib/appTheme';
import React, { useEffect, useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { Stack, router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';
import { supabase } from './supabase';
import { loadOwnerVideoStates } from '@/lib/ownerVideos';
import { isOwnerAccount } from '@/lib/avatarIdentity';
import { PullRefreshScrollView } from '@/components/PullRefresh';

type Stats = { posts: number; likes: number; comments: number; lives: number };
function Metric({ icon, label, value, tint }: { icon: any; label: string; value: number; tint: string }) {
  return <View style={{ width: '48%', minHeight: 128, padding: 16, marginBottom: 12, borderRadius: 20, backgroundColor: '#141827', borderWidth: 1, borderColor: tint + '66' }}>
    <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: tint + '22', alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={21} color={tint}/></View>
    <Text style={{ color:C.white, fontSize: 25, fontWeight: '900', marginTop: 13 }}>{value.toLocaleString('hu-HU')}</Text>
    <Text style={{ color: '#A8B0C4', fontSize: 11, marginTop: 3 }}>{label}</Text>
  </View>;
}
export default function StatsScreen() {
 useAppTheme();
  const [stats, setStats] = useState<Stats>({ posts: 0, likes: 0, comments: 0, lives: 0 });
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(true);
  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session?.user) { if (alive) { setSignedIn(false); setLoading(false); } return; }
      const uid = auth.session.user.id;
      const [{ data: profile }, posts, lives] = await Promise.all([
        supabase.from('profiles').select('username,role').eq('id', uid).maybeSingle(),
        supabase.from('posts').select('*').eq('user_id', uid).eq('status', 'published'),
        supabase.from('live_sessions').select('id', { count: 'exact', head: true }).eq('host_id', uid),
      ]);
      if (posts.error) throw posts.error;
      if (lives.error) throw lives.error;
      const [{ data: postRows }, { count: liveCount }] = await Promise.all([
        supabase.from('posts').select('*').eq('user_id', uid).eq('status', 'published'),
        Promise.resolve(lives),
      ]);
      const realPostRows = (postRows ?? []).filter((row: any) => !String(row.external_key || '').startsWith('movie-'));
      const ids = realPostRows.map(row => row.id);
      const ownerState = isOwnerAccount(profile?.role, profile?.username) ? await loadOwnerVideoStates(supabase, uid) : null;
      const ownerVideoCount = ownerState ? ownerState.videos.filter(video => video.status === 'published').length : 0;
      let likes = 0, comments = 0;
      if (ids.length) {
        const [likeRows, commentRows] = await Promise.all([
          supabase.from('post_likes').select('post_id', { count: 'exact', head: true }).in('post_id', ids),
          supabase.from('comments').select('id', { count: 'exact', head: true }).in('post_id', ids),
        ]);
        if (likeRows.error) throw likeRows.error;
        if (commentRows.error) throw commentRows.error;
        likes = likeRows.count ?? 0; comments = commentRows.count ?? 0;
      }
      if (alive) { setStats({ posts: realPostRows.length + ownerVideoCount, likes, comments, lives: liveCount ?? 0 }); setLoading(false); }
    })().catch(error => { if (alive) { setLoading(false); Alert.alert('Statisztikák', error instanceof Error ? error.message : 'Nem sikerült betölteni az adatokat.'); } });
    return () => { alive = false; };
  }, []);
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <Stack.Screen options={{ headerShown: false }}/>
    <PullRefreshScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 8 }}><Ionicons name="chevron-back" size={26} color="white"/></TouchableOpacity>
        <Text style={{ color:C.white, fontSize: 18, fontWeight: '900' }}>ALKOTÓI STATISZTIKÁK</Text>
        <TouchableOpacity onPress={() => router.push('/wallet')} style={{ padding: 8 }}><Ionicons name="wallet-outline" size={23} color={C.cyan}/></TouchableOpacity>
      </View>
      <LinearGradient colors={['#1C3245', '#111827']} style={{ padding: 20, borderRadius: 22, borderWidth: 1, borderColor: '#5592C8', marginBottom: 18 }}>
        <Text style={{ color: '#C5DAED', fontSize: 11, fontWeight: '900', letterSpacing: 1.4 }}>VORQYNE CREATOR</Text>
        <Text style={{ color:C.white, fontSize: 23, fontWeight: '900', marginTop: 7 }}>Teljesítmény áttekintése</Text>
        <Text style={{ color: '#B9B2C9', fontSize: 12, marginTop: 6 }}>A közzétett tartalmaidhoz és LIVE-adásaidhoz kapcsolódó összesített adatok.</Text>
      </LinearGradient>
      {loading ? <ActivityIndicator color={C.purple} size="large" style={{ marginTop: 35 }}/> : !signedIn ? <View style={{ padding: 20, borderRadius: 18, backgroundColor: '#131D26', borderWidth: 1, borderColor: '#5592C8' }}><Text style={{ color:C.white, fontWeight: '900', fontSize: 16 }}>Bejelentkezés szükséges</Text><Text style={{ color: '#A8B0C4', marginTop: 7, lineHeight: 19 }}>A személyes alkotói statisztikák megtekintéséhez jelentkezz be a VORQYNE-fiókodba. A demó mód nem tartalmaz személyes adatokat.</Text><TouchableOpacity onPress={() => router.replace('/')} style={{ marginTop: 14, padding: 12, borderRadius: 12, backgroundColor: '#23272F', alignItems: 'center' }}><Text style={{ color:C.white, fontWeight: '900' }}>Bejelentkezés</Text></TouchableOpacity></View> : <>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <Metric icon="videocam-outline" label="Közzétett videók" value={stats.posts} tint="#A8C7E3"/>
          <Metric icon="heart-outline" label="Kedvelések" value={stats.likes} tint="#FB7185"/>
          <Metric icon="chatbubble-outline" label="Kommentek" value={stats.comments} tint="#67E8F9"/>
          <Metric icon="radio-outline" label="LIVE-adások" value={stats.lives} tint="#F6C453"/>
        </View>
        <Text style={{ color: '#8F98AD', fontSize: 11, lineHeight: 17, marginTop: 4 }}>Az adatok a VORQYNE-ban jelenleg elérhető közzétett tartalmakból és LIVE-rekordokból készülnek. A megtekintési idő és az elérés külön mérési rendszer bekötése után jeleníthető meg.</Text>
      </>}
      <TouchableOpacity onPress={() => router.push('/wallet')} style={{ marginTop: 18, padding: 16, borderRadius: 17, backgroundColor: '#131D26', borderWidth: 1, borderColor: '#5592C8', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name="wallet" size={23} color="#C5DAED"/><View style={{ flex: 1 }}><Text style={{ color:C.white, fontWeight: '900' }}>COIN-tranzakciók és bizonylatok</Text><Text style={{ color: '#A8B0C4', fontSize: 11, marginTop: 3 }}>Elköltött és kapott COIN-ok, vásárlási előzmények</Text></View><Ionicons name="chevron-forward" size={19} color="#A3C5E2"/>
      </TouchableOpacity>
    </PullRefreshScrollView>
  </SafeAreaView>;
}