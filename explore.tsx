import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, SafeAreaView, TouchableOpacity, ActivityIndicator, Image, ScrollView, Platform, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';
import { BrandMark } from '@/components/Brand';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from './supabase';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { PrimaryNav } from '@/components/PrimaryNav';
import { filmstripArtwork, feedCreatorArtwork } from '@/components/PremiumArtwork';
import { loginFilmstripFrameSources } from '@/components/LoginFilmstripFrames';
import { wheelArtwork } from '@/components/WheelArtwork';
const hoodieLifestyle = require('@/components/ShopLifestyleHoodieA');

const filters = [
  { icon: 'flame-outline', label: 'Trend' },
  { icon: 'play-outline', label: 'Videók' },
  { icon: 'radio-outline', label: 'LIVE' },
  { icon: 'pricetag-outline', label: 'Hashtag' },
  { icon: 'musical-notes-outline', label: 'Hangok' },
  { icon: 'grid-outline', label: 'Kategóriák' },
] as const;

const topics = [
  { icon: 'game-controller-outline', label: 'Gaming', color: '#E849D0' },
  { icon: 'musical-notes-outline', label: 'Zene', color: '#A64EFF' },
  { icon: 'barbell-outline', label: 'Sport', color: '#36A5FF' },
  { icon: 'restaurant-outline', label: 'Étel', color: '#FF9C4B' },
  { icon: 'airplane-outline', label: 'Utazás', color: '#35D8EA' },
  { icon: 'sparkles-outline', label: 'Lifestyle', color: '#EF5DBB' },
] as const;

type Profile = { id: string; username: string | null; display_name: string };
type FeedPost = { id: string; user_id: string; caption: string | null; media_type: 'video' | 'image'; media_url: string };

export default function Explore() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [postsLoading, setPostsLoading] = useState(true);
  const [searched, setSearched] = useState(false);
  const [active, setActive] = useState('Trend');
  const [topic, setTopic] = useState('');
  const [liveViewers, setLiveViewers] = useState<number | null>(null);
  const [liveOpen, setLiveOpen] = useState(false);
  const [liveRows, setLiveRows] = useState<any[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    const term = query.trim().replace(/[,%]/g, '');
    if (term.length < 2) {
      setResults([]);
      setLoading(false);
      setSearched(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const { data, error } = await supabase.from('profiles')
          .select('id,username,display_name,avatar_url')
          .or('username.ilike.%' + term + '%,display_name.ilike.%' + term + '%')
          .limit(20);
        if (error) throw error;
        if (alive) setResults((data ?? []) as Profile[]);
      } catch {
        if (alive) setResults([]);
      } finally {
        if (alive) { setLoading(false); setSearched(true); }
      }
    }, 280);
    return () => { alive = false; clearTimeout(timer); };
  }, [query]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase.from('posts')
          .select('id,user_id,caption,media_type,media_url')
          .eq('status', 'published')
          .eq('visibility', 'public')
          .order('created_at', { ascending: false })
          .limit(6);
        if (error) throw error;
        if (alive) setPosts((data ?? []) as FeedPost[]);
      } catch {
        if (alive) setPosts([]);
      } finally {
        if (alive) setPostsLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLiveLoading(true);
      try {
        const { data, error } = await supabase.from('live_sessions')
          .select('id,host_id,title,category,current_viewers')
          .eq('status', 'live')
          .order('current_viewers', { ascending: false })
          .limit(50);
        if (error) throw error;
        const real = (data ?? []).filter((r: any) => !/teszt|ajándékpróba|ajandekproba/i.test(String(r.title || '')));
        const ids = [...new Set(real.map((r: any) => r.host_id))];
        if (ids.length) {
          const { data: profiles } = await supabase.from('profiles').select('id,username,display_name,avatar_url').in('id', ids);
          const byId = new Map((profiles ?? []).map((pr: any) => [pr.id, pr]));
          real.forEach((r: any) => { const pr: any = byId.get(r.host_id); r.username = pr?.username; r.display_name = pr?.display_name; r.avatar_url = pr?.avatar_url; });
        }
        if (alive) {
          setLiveRows(real);
          setLiveViewers(real.length ? real.reduce((sum: number, r: any) => sum + (Number(r.current_viewers) || 0), 0) : null);
        }
      } catch {
        if (alive) { setLiveRows([]); setLiveViewers(null); }
      } finally {
        if (alive) setLiveLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  function chooseFilter(label: string) {
    setActive(label);
    if (label === 'LIVE') router.push('/live');
    if (label === 'Hangok') router.push('/audio');
    if (label === 'Videók') router.push('/home');
    if (label === 'Kategóriák') setTopic(topic || 'Gaming');
  }

  const searchHint = useMemo(() => active === 'Kategóriák'
    ? 'Kategória vagy téma keresése…'
    : active === 'Trend' ? 'Keresés a VORQYNE-on…' : 'Keresés videókra, alkotókra…', [active]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#030008' }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: (Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0) + 12, paddingBottom: 128 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <BrandMark size={52} />
            <Text style={{ color: 'white', fontSize: 27, fontWeight: '900', letterSpacing: 1.2, marginLeft: 10 }}>VORQYNE</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity onPress={() => router.push('/notification-center' as any)} accessibilityRole="button" accessibilityLabel="Értesítések" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#160B28', alignItems: 'center', justifyContent: 'center', shadowColor: '#A855F7', shadowOpacity: 0.45, shadowRadius: 12 }}>
              <Ionicons name="notifications-outline" size={22} color="white" />
              <View style={{ position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF2EAA' }} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Profil" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#160B28', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shadowColor: '#FF2EAA', shadowOpacity: 0.45, shadowRadius: 12 }}>
              <BrandMark size={34} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={{ color: 'white', fontSize: 34, fontWeight: '900', letterSpacing: -0.8 }}>Felfedezés</Text>
        <Text style={{ color: '#B9B0C9', fontSize: 15, marginTop: 3, marginBottom: 16 }}>Fedezd fel, ami inspirál.</Text>

        <LinearGradient colors={['#1B0B32', '#2A1160', '#160B38']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ minHeight: 58, borderRadius: 29, flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 7, marginBottom: 16, shadowColor: '#D82FC2', shadowOpacity: 0.35, shadowRadius: 16, elevation: 6 }}>
          <Ionicons name="search" size={23} color="#FF7AD7" />
          <TextInput value={query} onChangeText={setQuery} placeholder="Keresés alkotók, videók, hashtagek..." placeholderTextColor="#B7AAC9" autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={{ color: C.white, marginLeft: 12, flex: 1, fontSize: 14, minHeight: 54 }} />
          {!!query && <TouchableOpacity onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Keresés törlése" style={{ padding: 6 }}><Ionicons name="close-circle" size={20} color="#CBBFE0" /></TouchableOpacity>}
          <TouchableOpacity onPress={() => router.push('/settings')} accessibilityRole="button" accessibilityLabel="Beállítások" activeOpacity={0.85}>
            <LinearGradient colors={['#FF2EAA', '#7C3AED', '#2563EB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="options-outline" size={23} color="white" />
            </LinearGradient>
          </TouchableOpacity>
        </LinearGradient>

        <TouchableOpacity onPress={() => setLiveOpen(open => !open)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="Élő adások megnyitása" accessibilityState={{ expanded: liveOpen }} style={{ height: 255, borderRadius: 26, overflow: 'hidden', marginBottom: 16, backgroundColor: '#120826', shadowColor: '#D82FC2', shadowOpacity: 0.35, shadowRadius: 20, elevation: 8 }}>
          <Image source={filmstripArtwork as any} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
          <LinearGradient colors={['#030008F2', '#03000899', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
          <LinearGradient colors={['transparent', '#030008D9']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 120 }} />
          <View style={{ position: 'absolute', top: 16, left: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <LinearGradient colors={['#FF2EAA', '#E11D8F']} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: 'white' }} />
              <Text style={{ color: 'white', fontSize: 12, fontWeight: '900', letterSpacing: 1 }}>LIVE</Text>
            </LinearGradient>
            <Text style={{ color: 'white', fontSize: 12, fontWeight: '700' }}>{liveViewers === null ? 'LIVE közösség' : `${liveViewers} néző · Alkotók most élőben`}</Text>
          </View>
          <View style={{ position: 'absolute', left: 18, bottom: 18 }}>
            <Text style={{ color: 'white', fontSize: 34, lineHeight: 34, fontWeight: '900', fontStyle: 'italic', letterSpacing: -1 }}>CREATE</Text>
            <Text style={{ color: '#FF3EBF', fontSize: 34, lineHeight: 34, fontWeight: '900', fontStyle: 'italic', letterSpacing: -1 }}>CONNECT</Text>
            <Text style={{ color: '#38BDF8', fontSize: 34, lineHeight: 34, fontWeight: '900', fontStyle: 'italic', letterSpacing: -1 }}>INSPIRE</Text>
            <Text style={{ color: 'white', fontSize: 15, marginTop: 8 }}>Fedezd fel a pillanatot</Text>
            <LinearGradient colors={['#FF2EAA', '#7C3AED', '#2563EB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 999, marginTop: 13 }}>
              <Text style={{ color: 'white', fontSize: 15, fontWeight: '800' }}>Fedezd fel</Text>
              <Ionicons name="arrow-forward" size={18} color="white" />
            </LinearGradient>
          </View>
        </TouchableOpacity>

        {liveOpen && (
          <View style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 }}>
              <Text style={{ color: 'white', fontSize: 20, fontWeight: '900' }}>Élő most</Text>
              <TouchableOpacity onPress={() => router.push('/live')} accessibilityRole="button"><Text style={{ color: '#FF5BCB', fontSize: 13, fontWeight: '800' }}>Összes LIVE ›</Text></TouchableOpacity>
            </View>
            {liveLoading ? <ActivityIndicator color="#F04FA8" style={{ margin: 22 }} /> :
              liveRows.length === 0 ? (
                <View style={{ padding: 20, borderRadius: 22, backgroundColor: '#120826', alignItems: 'center' }}>
                  <Ionicons name="radio-outline" size={30} color="#FF5BCB" />
                  <Text style={{ color: 'white', fontWeight: '900', fontSize: 15, marginTop: 9 }}>Még nincs aktív élő közvetítés</Text>
                  <Text style={{ color: '#B9ACCA', fontSize: 12, marginTop: 5, textAlign: 'center' }}>Amint elindul egy LIVE, itt választhatod ki, kit nézel.</Text>
                  <TouchableOpacity onPress={() => router.push('/live-studio' as any)} accessibilityRole="button" style={{ marginTop: 13 }}>
                    <LinearGradient colors={['#FF2EAA', '#7C3AED']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 }}>
                      <Text style={{ color: 'white', fontWeight: '900', fontSize: 13 }}>LIVE indítása</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  {liveRows.map((live: any, index: number) => (
                    <TouchableOpacity key={live.id} onPress={() => router.push({ pathname: '/live-viewer', params: { sessionId: live.id } })} activeOpacity={0.92} accessibilityRole="button" accessibilityLabel={`${live.display_name || live.username || 'Alkotó'} élő adása`} style={{ width: '48.5%', height: 205, borderRadius: 24, overflow: 'hidden', backgroundColor: '#160B28', shadowColor: '#D82FC2', shadowOpacity: 0.28, shadowRadius: 14, elevation: 5 }}>
                      <Image source={loginFilmstripFrameSources[index % loginFilmstripFrameSources.length] as any} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
                      <LinearGradient colors={['transparent', '#030008F2']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 125 }} />
                      <View style={{ position: 'absolute', top: 11, left: 11, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                        <LinearGradient colors={['#FF2EAA', '#E11D8F']} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 }}>
                          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: 'white' }} />
                          <Text style={{ color: 'white', fontSize: 11, fontWeight: '900' }}>LIVE</Text>
                        </LinearGradient>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#03000899', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999 }}>
                          <Ionicons name="eye-outline" size={14} color="white" />
                          <Text style={{ color: 'white', fontSize: 11, fontWeight: '800' }}>{Number(live.current_viewers) || 0}</Text>
                        </View>
                      </View>
                      <View style={{ position: 'absolute', left: 13, right: 13, bottom: 13 }}>
                        <AvatarWithFrame size={38} uri={live.avatar_url} name={live.display_name || live.username} userId={live.host_id} />
                        <Text numberOfLines={1} style={{ color: 'white', fontSize: 15, fontWeight: '900', marginTop: 7 }}>{live.display_name || live.username || 'VORQYNE alkotó'}</Text>
                        <Text numberOfLines={1} style={{ color: '#D8CFE8', fontSize: 12, marginTop: 2 }}>{live.title || live.category || 'Élő közvetítés'}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 52, marginBottom: 16 }} contentContainerStyle={{ gap: 10, alignItems: 'center', paddingRight: 4 }}>
          {filters.map(item => {
            const selected = active === item.label;
            return (
              <TouchableOpacity key={item.label} onPress={() => chooseFilter(item.label)} accessibilityRole="button" accessibilityState={{ selected }} activeOpacity={0.85}>
                <LinearGradient colors={selected ? ['#FF2EAA', '#7C3AED', '#2563EB'] : ['#24103F', '#1B2A6B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ minHeight: 46, paddingHorizontal: 20, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 8, shadowColor: selected ? '#F02BAF' : 'transparent', shadowOpacity: selected ? 0.45 : 0, shadowRadius: 14, elevation: selected ? 6 : 0 }}>
                  <Ionicons name={item.icon as any} size={18} color="white" />
                  <Text style={{ color: 'white', fontSize: 15, fontWeight: '800' }}>{item.label}</Text>
                  {item.label === 'LIVE' && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#FF2EAA' }} />}
                </LinearGradient>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {query.trim().length >= 2 ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={{ color: C.white, fontWeight: '900', fontSize: 17 }}>Keresési találatok</Text>
              <Text style={{ color: '#BAAFC9', fontSize: 11 }}>{results.length} alkotó</Text>
            </View>
            {loading ? <ActivityIndicator color="#F04FA8" style={{ margin: 22 }} /> :
              searched && results.length === 0 ? <View style={{ padding: 22, borderRadius: 18, backgroundColor: '#100C1C' }}><Text style={{ color: '#B9ACCA', textAlign: 'center' }}>Nem találtunk ilyen alkotót. Próbálj másik nevet.</Text></View> :
              results.map(profile => (
                <TouchableOpacity key={profile.id} onPress={() => router.push({ pathname: '/creator-profile', params: { userId: profile.id } })} activeOpacity={0.8}
                  style={{ flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 9, backgroundColor: '#111020', borderRadius: 18}}>
                  <AvatarWithFrame size={44} uri={(profile as any).avatar_url} name={profile.display_name} userId={profile.id}/>
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <Text style={{ color: C.white, fontWeight: '900', fontSize: 14 }}>{profile.display_name}</Text>
                    <Text style={{ color: '#B9ACCA', fontSize: 11, marginTop: 3 }}>@{profile.username || 'alkoto'}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#E65CCB" />
                </TouchableOpacity>
              ))
            }
          </>
        ) : (
          <>
            <TouchableOpacity onPress={() => router.push('/shop')} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="VORQYNE Webshop" style={{ height: 205, borderRadius: 26, overflow: 'hidden', marginBottom: 14, backgroundColor: '#120826', shadowColor: '#7C3AED', shadowOpacity: 0.35, shadowRadius: 18, elevation: 7 }}>
              <Image source={{ uri: hoodieLifestyle.black }} resizeMode="cover" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: '72%', height: '100%' }} />
              <LinearGradient colors={['#030008F5', '#030008B8', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
              <LinearGradient colors={['transparent', '#030008E6']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 115 }} />
              <View style={{ position: 'absolute', top: 14, right: 14, backgroundColor: '#03000899', paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999 }}>
                <Text style={{ color: 'white', fontSize: 12, fontWeight: '700' }}>Új kollekció</Text>
              </View>
              <View style={{ position: 'absolute', left: 18, bottom: 18 }}>
                <BrandMark size={42} />
                <Text style={{ color: 'white', fontSize: 25, fontWeight: '900', marginTop: 6 }}>VORQYNE Webshop</Text>
                <Text style={{ color: '#D8CFE8', fontSize: 14, marginTop: 3 }}>Új merch drop érkezett</Text>
              </View>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
              <TouchableOpacity onPress={() => router.push('/frames')} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="Nyereményjáték" style={{ flex: 1, height: 190, borderRadius: 26, overflow: 'hidden', backgroundColor: '#160B28', shadowColor: '#F59E0B', shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 }}>
                <Image source={wheelArtwork as any} resizeMode="cover" style={{ position: 'absolute', top: -18, right: -34, width: 190, height: 190, opacity: 0.95 }} />
                <View style={{ position: 'absolute', top: 48, right: 28 }}><BrandMark size={58} /></View>
                <LinearGradient colors={['transparent', '#030008F2']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 125 }} />
                <View style={{ position: 'absolute', top: 13, left: 13, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#03000899', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 }}>
                  <Ionicons name="gift-outline" size={15} color="#FFB84D" />
                  <Text style={{ color: 'white', fontSize: 11, fontWeight: '800' }}>Nyeremények</Text>
                </View>
                <View style={{ position: 'absolute', left: 16, right: 52, bottom: 16 }}>
                  <Text style={{ color: 'white', fontSize: 21, fontWeight: '900' }}>Nyereményjáték</Text>
                  <Text style={{ color: '#D8CFE8', fontSize: 12, marginTop: 3 }}>Nyerj prémium jutalmakat</Text>
                </View>
                <View style={{ position: 'absolute', right: 13, bottom: 13, width: 38, height: 38, borderRadius: 19, backgroundColor: '#2A1160', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-forward" size={19} color="white" /></View>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setActive('Trend')} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="Felkapott alkotók" style={{ flex: 1, height: 190, borderRadius: 26, overflow: 'hidden', backgroundColor: '#160B28', shadowColor: '#D82FC2', shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 }}>
                <Image source={feedCreatorArtwork as any} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
                <LinearGradient colors={['transparent', '#030008F2']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 130 }} />
                <View style={{ position: 'absolute', left: 16, right: 52, bottom: 16 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="trending-up" size={16} color="#FF3EBF" />
                    <Text style={{ color: 'white', fontSize: 13, fontWeight: '800' }}>Felkapott</Text>
                  </View>
                  <Text style={{ color: 'white', fontSize: 21, fontWeight: '900', marginTop: 3 }}>Felkapott alkotók</Text>
                  <Text style={{ color: '#D8CFE8', fontSize: 12, marginTop: 3 }}>Ezen a héten</Text>
                </View>
                <View style={{ position: 'absolute', right: 13, bottom: 13, width: 38, height: 38, borderRadius: 19, backgroundColor: '#2A1160', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-forward" size={19} color="white" /></View>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => { setActive('Hashtag'); setTopic(topic || 'Gaming'); }} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="Hashtagek" style={{ height: 185, borderRadius: 26, overflow: 'hidden', marginBottom: 8, backgroundColor: '#120826', shadowColor: '#2563EB', shadowOpacity: 0.32, shadowRadius: 18, elevation: 7 }}>
              <Image source={loginFilmstripFrameSources[1] as any} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
              <LinearGradient colors={['#030008E8', '#03000866', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
              <LinearGradient colors={['transparent', '#030008E6']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 110 }} />
              <View style={{ position: 'absolute', left: 18, bottom: 18, right: 62 }}>
                <Text style={{ color: 'white', fontSize: 28, fontWeight: '900' }}><Text style={{ color: '#FF3EBF' }}>#</Text> Hashtagek</Text>
                <Text style={{ color: '#E4DDF2', fontSize: 14, marginTop: 3 }}>Találd meg a közösséged</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 12 }}>
                  {['#vorqyne', '#live', '#create', '#inspire'].map(tag => (
                    <View key={tag} style={{ backgroundColor: '#2A1160CC', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}>
                      <Text style={{ color: '#FF8AD9', fontSize: 12, fontWeight: '800' }}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>
              <View style={{ position: 'absolute', right: 14, bottom: 14, width: 40, height: 40, borderRadius: 20, backgroundColor: '#2A1160', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-forward" size={20} color="white" /></View>
            </TouchableOpacity>

            <View style={{ marginTop: 23, marginBottom: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: C.white, fontSize: 21, fontWeight: '900' }}>Népszerű kategóriák</Text>
              <TouchableOpacity onPress={() => setActive('Kategóriák')}><Text style={{ color: '#F14CC3', fontSize: 13, fontWeight: '800' }}>Összes ›</Text></TouchableOpacity>
            </View>


        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingBottom: 6 }}>
              {topics.map(item => (
                <TouchableOpacity key={item.label} onPress={() => setTopic(topic === item.label ? '' : item.label)} activeOpacity={0.84}
                  style={{ width: 86, minHeight: 90, borderRadius: 17, backgroundColor: '#100C20', alignItems: 'center', justifyContent: 'center', shadowColor: item.color, shadowOpacity: 0.16, shadowRadius: 10 }}>
                  <LinearGradient colors={[item.color + '40', '#080A17']} style={{ width: 43, height: 43, borderRadius: 14, alignItems: 'center', justifyContent: 'center'}}>
                    <Ionicons name={item.icon as any} size={24} color={item.color} />
                  </LinearGradient>
                  <Text style={{ color: C.white, fontSize: 10, fontWeight: '800', marginTop: 8 }}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={{ marginTop: 18, marginBottom: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: C.white, fontSize: 21, fontWeight: '900' }}>Trend videók</Text>
              <TouchableOpacity onPress={() => router.push('/home')}><Text style={{ color: '#F14CC3', fontSize: 13, fontWeight: '800' }}>Több ›</Text></TouchableOpacity>
            </View>

            {postsLoading ? <ActivityIndicator color="#F04FA8" style={{ margin: 20 }} /> :
              posts.length === 0 ? (
                <View style={{ padding: 18, borderRadius: 20, backgroundColor: '#0E0A1A' }}>
                  <Text style={{ color: '#F4EFFF', fontWeight: '800', fontSize: 13 }}>Még nincsenek nyilvános trendvideók.</Text>
                  <Text style={{ color: '#AFA4BE', fontSize: 11, marginTop: 5 }}>A közzétett alkotások itt jelennek meg.</Text>
                  <TouchableOpacity onPress={() => router.push('/create')} style={{ alignSelf: 'flex-start', marginTop: 12, backgroundColor: '#D82BAA', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 11 }}>Első videó készítése</Text></TouchableOpacity>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                  {posts.map(post => (
                    <TouchableOpacity key={post.id} onPress={() => router.push({ pathname: '/video-player', params: { url: post.media_url, caption: post.caption || '' } })} activeOpacity={0.86}
                      style={{ width: '31.5%', height: 155, borderRadius: 17, backgroundColor: '#090A17', overflow: 'hidden', marginBottom: 9, shadowColor: '#E12CC7', shadowOpacity: 0.17, shadowRadius: 10 }}>
                      {post.media_type === 'image' ? <Image source={{ uri: post.media_url }} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> :
                        <LinearGradient colors={['#1A0D31', '#090C1D', '#14102B']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play-outline" size={35} color="#E8B7FF" /></LinearGradient>}
                      <LinearGradient colors={['transparent', '#03040DEB']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 61, justifyContent: 'flex-end', padding: 7 }}>
                        <Text numberOfLines={2} style={{ color: 'white', fontSize: 9, fontWeight: '800' }}>{post.caption || 'VORQYNE-videó'}</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  ))}
                </View>
              )
            }
          </>
        )}
        <View style={{ height: 16 }} />
      </ScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
