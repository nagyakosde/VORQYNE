import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, SafeAreaView, TouchableOpacity, ActivityIndicator, Image, ScrollView, Platform, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';
import { BrandMark } from '@/components/Brand';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from './supabase';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { PrimaryNav } from '@/components/PrimaryNav';
import { exploreCreatorsArtwork, exploreHashtagArtwork, exploreHeroArtwork, exploreShopArtwork, exploreWheelArtwork } from '@/components/ExploreConceptArtwork';

const filters = [
  { icon: 'flame', label: 'Trend' },
  { icon: 'play-circle-outline', label: 'Videók' },
  { icon: 'radio-outline', label: 'LIVE' },
  { icon: 'pricetag-outline', label: 'Hashtag' },
] as const;


type Profile = { id: string; username: string | null; display_name: string };

export default function Explore() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [active, setActive] = useState('Trend');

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

  function chooseFilter(label: string) {
    setActive(label);
    if (label === 'LIVE') router.push('/live-grid' as any);
    if (label === 'Videók') router.push('/home');
    if (label === 'Hashtag') router.push('/hashtag' as any);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#030008' }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: (Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0) + 6, paddingBottom: 136 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <BrandMark size={44} />
            <Text style={{ color: 'white', fontSize: 24, fontWeight: '900', letterSpacing: 1.1, marginLeft: 10 }}>VORQYNE</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity onPress={() => router.push('/notification-center' as any)} accessibilityRole="button" accessibilityLabel="Értesítések" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#160B28', alignItems: 'center', justifyContent: 'center', shadowColor: '#A855F7', shadowOpacity: 0.45, shadowRadius: 12 }}>
              <Ionicons name="notifications-outline" size={22} color="white" />
              <View style={{ position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF2EAA' }} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Profil" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#160B28', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shadowColor: '#FF2EAA', shadowOpacity: 0.45, shadowRadius: 12 }}>
              <BrandMark size={34} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={{ color: 'white', fontSize: 30, fontWeight: '900', letterSpacing: -0.8 }}>Felfedezés</Text>
        <Text style={{ color: '#B9B0C9', fontSize: 13, marginTop: 2, marginBottom: 10 }}>Fedezd fel, ami inspirál.</Text>

        <LinearGradient colors={['#1B0B32', '#2A1160', '#160B38']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 26, flexDirection: 'row', alignItems: 'center', paddingLeft: 15, paddingRight: 5, marginBottom: 10, shadowColor: '#D82FC2', shadowOpacity: 0.35, shadowRadius: 16, elevation: 6 }}>
          <Ionicons name="search" size={21} color="#FF7AD7" />
          <TextInput value={query} onChangeText={setQuery} placeholder="Keresés alkotók, videók, hashtagek..." placeholderTextColor="#B7AAC9" autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={{ color: C.white, marginLeft: 9, flex: 1, fontSize: 13, height: 50, paddingVertical: 0 }} />
          {!!query && <TouchableOpacity onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Keresés törlése" style={{ padding: 6 }}><Ionicons name="close-circle" size={20} color="#CBBFE0" /></TouchableOpacity>}
          <TouchableOpacity onPress={() => router.push('/settings')} accessibilityRole="button" accessibilityLabel="Beállítások" activeOpacity={0.85}>
            <LinearGradient colors={['#FF2EAA', '#7C3AED', '#2563EB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="options-outline" size={23} color="white" />
            </LinearGradient>
          </TouchableOpacity>
        </LinearGradient>

        <TouchableOpacity onPress={() => router.push('/live-grid' as any)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="Fedezd fel, élő adások megnyitása" style={{ aspectRatio: 760 / 400, borderRadius: 18, overflow: 'hidden', marginBottom: 10, backgroundColor: '#120826', shadowColor: '#D82FC2', shadowOpacity: 0.35, shadowRadius: 18, elevation: 8 }}>
          <Image source={exploreHeroArtwork as any} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
        </TouchableOpacity>

        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          {filters.map(item => {
            const selected = active === item.label;
            return (
              <TouchableOpacity key={item.label} onPress={() => chooseFilter(item.label)} accessibilityRole="button" accessibilityState={{ selected }} activeOpacity={0.85} style={{ flex: item.label === 'Hashtag' ? 1.18 : 1 }}>
                <LinearGradient colors={selected ? ['#FF2EAA', '#7C3AED', '#2563EB'] : item.label === 'LIVE' ? ['#4A1038', '#2A1160'] : ['#24103F', '#1B2A6B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ minHeight: 42, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 6, shadowColor: selected ? '#F02BAF' : 'transparent', shadowOpacity: selected ? 0.45 : 0, shadowRadius: 14, elevation: selected ? 6 : 0 }}>
                  {item.label === 'Hashtag' ? <Text style={{ color: 'white', fontSize: 17, fontWeight: '900' }}>#</Text> : <Ionicons name={item.icon as any} size={17} color="white" />}
                  <Text numberOfLines={1} style={{ color: 'white', fontSize: 13, fontWeight: '800' }}>{item.label}</Text>
                  {item.label === 'LIVE' && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#FF2EAA' }} />}
                </LinearGradient>
              </TouchableOpacity>
            );
          })}
        </View>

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
            <TouchableOpacity onPress={() => router.push('/shop')} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="VORQYNE Webshop" style={{ aspectRatio: 760 / 239, borderRadius: 18, overflow: 'hidden', marginBottom: 8, backgroundColor: '#120826', shadowColor: '#7C3AED', shadowOpacity: 0.35, shadowRadius: 16, elevation: 7 }}>
              <Image source={exploreShopArtwork as any} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
              <View style={{ position: 'absolute', top: 10, right: 10, backgroundColor: '#03000899', paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999 }}>
                <Text style={{ color: 'white', fontSize: 11, fontWeight: '700' }}>Új kollekció</Text>
              </View>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
              <TouchableOpacity onPress={() => router.push('/frames')} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="Nyereményjáték" style={{ flex: 1, aspectRatio: 520 / 304, borderRadius: 16, overflow: 'hidden', backgroundColor: '#160B28', shadowColor: '#F59E0B', shadowOpacity: 0.3, shadowRadius: 14, elevation: 6 }}>
                <Image source={exploreWheelArtwork as any} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setActive('Trend')} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="Felkapott alkotók" style={{ flex: 1, aspectRatio: 520 / 304, borderRadius: 16, overflow: 'hidden', backgroundColor: '#160B28', shadowColor: '#D82FC2', shadowOpacity: 0.3, shadowRadius: 14, elevation: 6 }}>
                <Image source={exploreCreatorsArtwork as any} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => router.push('/hashtag' as any)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="Hashtagek" style={{ aspectRatio: 760 / 195, borderRadius: 18, overflow: 'hidden', marginBottom: 4, backgroundColor: '#120826', shadowColor: '#2563EB', shadowOpacity: 0.32, shadowRadius: 16, elevation: 7 }}>
              <Image source={exploreHashtagArtwork as any} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
            </TouchableOpacity>
          </>
        )}
        <View style={{ height: 16 }} />
      </ScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
