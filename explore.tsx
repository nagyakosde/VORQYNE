import {useAppTheme} from '@/lib/appTheme';
import { useT, useTr} from '@/lib/i18n/translations';
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Text, TextInput, SafeAreaView, TouchableOpacity, ActivityIndicator, Image, Platform, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from '@/components/Brand';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router } from 'expo-router';
import { supabase } from './supabase';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { PrimaryNav } from '@/components/PrimaryNav';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scrollBottomPadding } from '@/lib/tokens';
import { exploreCreatorsArtwork, exploreHashtagArtwork, exploreShopArtwork, exploreWheelArtwork } from '@/components/ExploreConceptArtwork';
import { gamesBannerArtwork } from '@/components/GamesArtwork';
import { loadVorqiSettings } from '@/lib/vorqi';
import { VorqiAvatarView } from '@/components/VorqiAvatar';
import { VorqiBookAvatar } from '@/components/VorqiBookAvatar';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { PullRefreshScrollView, usePullRefresh } from '@/components/PullRefresh';
import { loadOwnerVideoStates, searchEffectiveOwnerVideos, type OwnerProfile, type OwnerVideoState } from '@/lib/ownerVideos';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import { vorqynePosters } from '@/components/VorqynePosters';

const filters = [
  { icon: 'flame', label: 'Trend', color: '#FF7A1A' },
  { icon: 'tv-outline', label: 'Videók', color: '#B9C2DC' },
  { icon: 'radio-outline', label: 'LIVE', color: '#FF2D2D' },
  { icon: 'pricetag-outline', label: 'Hashtag', color: '#22D3EE' },
  { icon: 'sparkles-outline', label: 'Új', color: '#F59E0B' },
] as const;


type Profile = { id: string; username: string | null; display_name: string; avatar_url?: string | null; role?: string | null };

export default function Explore() { const insets=useSafeAreaInsets();
 const t=useT(); const tr=useTr();
 useAppTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [videoResults, setVideoResults] = useState<OwnerVideoState[]>([]);
  const [ownerProfile, setOwnerProfile] = useState<OwnerProfile | null>(null);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [active, setActive] = useState('Trend');
  const [vorqiEnabled, setVorqiEnabled] = useState(true);

  useFocusEffect(useCallback(() => {
    let alive = true;
    loadVorqiSettings().then(s => { if (alive) setVorqiEnabled(s.enabled); }).catch(() => {});
    (async () => {
      try {
        const { data: auth } = await supabase.auth.getSession();
        const uid = auth.session?.user?.id;
        if (!uid) { if (alive) setCurrentProfile(null); return; }
        const { data } = await supabase.from('profiles').select('id,username,display_name,avatar_url,role').eq('id', uid).maybeSingle();
        if (alive && data) setCurrentProfile(data as Profile);
      } catch { /* fejléc avatar nélkül is működik */ }
    })();
    return () => { alive = false; };
  }, []));

  const runSearch = useCallback(async (raw: string) => {
    const term = raw.trim().replace(/[,%]/g, '');
    if (term.length < 2) {
      setResults([]);
      setVideoResults([]);
      setLoading(false);
      setSearched(false);
      return;
    }
    setLoading(true);
    try {
      const { data: auth } = await supabase.auth.getSession();
      const [{ data, error }, ownerState] = await Promise.all([
        supabase.from('profiles')
          .select('id,username,display_name,avatar_url,role')
          .or('username.ilike.%' + term + '%,display_name.ilike.%' + term + '%')
          .limit(20),
        loadOwnerVideoStates(supabase, auth.session?.user?.id ?? null),
      ]);
      const owner = ownerState.owner;
      if (error) throw error;
      setOwnerProfile(owner);
      const found = (data ?? []) as Profile[];
      const normalized = term.toLowerCase().replace(/^@/, '');
      const ownerHandle = String(owner?.username || '').toLowerCase();
      if (owner && ownerHandle && (ownerHandle.includes(normalized) || normalized.includes(ownerHandle)) && !found.some(profile => profile.id === owner.id)) {
        found.unshift({ id: owner.id, username: owner.username, display_name: owner.display_name || formatProfileHandle(owner), avatar_url: owner.avatar_url, role: owner.role });
      }
      setResults(found);
      setVideoResults(searchEffectiveOwnerVideos(term, ownerState.videos));
    } catch {
      setResults([]);
      setVideoResults([]);
    } finally {
      setLoading(false); setSearched(true);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => { void runSearch(query); }, 280);
    return () => { clearTimeout(timer); };
  }, [query, runSearch]);

  const reloadExplore = useCallback(async () => {
    const settings = await loadVorqiSettings().catch(() => null);
    if (settings) setVorqiEnabled(settings.enabled);
    await runSearch(query);
  }, [query, runSearch]);
  const { refreshing, onRefresh } = usePullRefresh(reloadExplore);

  function chooseFilter(label: string) {
    setActive(label);
    if (label === 'LIVE') router.push('/live-grid' as any);
    if (label === 'Videók') router.push('/videos' as any);
    if (label === 'Hashtag') router.push('/hashtag' as any);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor:C.bg }}><AuroraBackdrop />
      <KeyboardSafeView><PullRefreshScrollView refreshing={refreshing} onRefresh={onRefresh} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: scrollBottomPadding(insets.bottom) }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <VorqiAvatarView state="idle" size={40} />
            <View style={{ marginLeft: 8 }}><Wordmark small /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity onPress={() => router.push('/notification-center' as any)} accessibilityRole="button" accessibilityLabel="Értesítések" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor:'transparent', alignItems: 'center', justifyContent: 'center', shadowColor: '#000000', shadowOpacity: 0.45, shadowRadius: 12 }}>
              <Ionicons name="notifications-outline" size={22} color="white" />
              <View style={{ position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#EC4899' }} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Profil" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor:'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: 'rgba(245,158,11,0.55)', alignItems: 'center', justifyContent: 'center', shadowColor: '#F59E0B', shadowOpacity: 0.45, shadowRadius: 12 }}>
              {currentProfile ? <AvatarWithFrame size={34} uri={currentProfile.avatar_url} name={currentProfile.display_name} userId={currentProfile.id} verified={currentProfile.role === 'owner'} /> : <BrandMark size={30} />}
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, marginBottom: 12 }}>
          <LinearGradient colors={[C.panel2, C.panel, C.bg2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, height: 52, borderRadius: 26, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6, borderWidth: 1, borderColor: 'rgba(157,77,221,0.35)' }}>
            <Ionicons name="search" size={21} color="#B9C2DC" />
            <TextInput value={query} onChangeText={setQuery} placeholder={tr('Keress alkotókat, trendeket...')} placeholderTextColor="#B9C2DC" autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={{ color: C.white, marginLeft: 9, flex: 1, fontSize: 13, height: 50, paddingVertical: 0 }} />
            {!!query && <TouchableOpacity onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel={tr("Keresés törlése")} style={{ padding: 6 }}><Ionicons name="close-circle" size={20} color="#B9C2DC" /></TouchableOpacity>}
          </LinearGradient>
          <TouchableOpacity onPress={() => router.push('/settings')} accessibilityRole="button" accessibilityLabel="Beállítások" activeOpacity={0.85}>
            <LinearGradient colors={['rgba(13,19,38,0.72)', 'rgba(13,19,38,0.92)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(34,211,238,0.45)', shadowColor: '#22D3EE', shadowOpacity: 0.2, shadowRadius: 14, elevation: 4 }}>
              <Ionicons name="options-outline" size={22} color="#22D3EE" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }} contentContainerStyle={{ flexDirection: 'row', gap: 7, paddingRight: 24 }}>
          {filters.map(item => {
            const selected = active === item.label;
            return (
              <TouchableOpacity key={item.label} onPress={() => chooseFilter(item.label)} accessibilityRole="button" accessibilityState={{ selected }} activeOpacity={0.85} style={{ minWidth: item.label === 'Hashtag' ? 118 : 96 }}>
                <LinearGradient colors={['rgba(15,23,42,0.92)', 'rgba(13,17,38,0.92)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ minHeight: 44, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8, borderWidth: 1, borderColor: selected ? 'rgba(34,211,238,0.75)' : 'rgba(157,77,221,0.35)' }}>
                  {item.label === 'Hashtag' ? <Text style={{ color:'#22D3EE', fontSize: 17, fontWeight: '900' }}>#</Text> : item.label === 'LIVE' ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: '#FF2D2D' }} /> : <Ionicons name={item.icon as any} size={18} color={item.color} />}
                  <Text numberOfLines={1} style={{ color:'white', fontSize: 13, fontWeight: '800' }}>{tr(item.label)}</Text>
                </LinearGradient>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <TouchableOpacity onPress={() => router.push('/live-grid' as any)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={tr("Fedezd fel, élő adások megnyitása")} style={{ minHeight: 168, borderRadius: 18, overflow: 'hidden', marginBottom: 12, backgroundColor:'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: 'rgba(157,77,221,0.35)', shadowColor: '#000000', shadowOpacity: 0.4, shadowRadius: 18, elevation: 8 }}>
          
          <LinearGradient colors={['rgba(13,19,38,0.72)', 'rgba(13,17,38,0.88)']} locations={[0, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View style={{ flex: 1, padding: 18, justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ backgroundColor: '#FF2D2D', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4 }}><Text style={{ color:'white', fontSize: 11, fontWeight: '900' }}>● LIVE</Text></View>
            </View>
            <View>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={{ color:'white', fontSize: 21, lineHeight: 26, fontWeight: '900', letterSpacing: -0.3 }}>CREATE • CONNECT • INSPIRE</Text>
              <Text style={{ color:'#B9C2DC', fontSize: 14, marginTop: 5 }}>{tr("Fedezd fel a pillanatot! Alkotók most élőben")}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 }}>
                <LinearGradient colors={['#22D3EE', '#9D4EDD', '#EC4899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ borderRadius: 12, paddingHorizontal: 16, paddingVertical: 11 }}>
                  <Text style={{ color:'#FFFFFF', fontSize: 14, fontWeight: '800' }}>{tr("Fedezd fel  →")}</Text>
                </LinearGradient>
                
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {vorqiEnabled && (
          <TouchableOpacity onPress={() => router.push('/vorqi' as any)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={tr("VORQI AI segéd, beszélgetés indítása")} style={{ height: 178, borderRadius: 18, overflow: 'hidden', marginBottom: 12, borderWidth: 1.5, borderColor: 'rgba(34,211,238,0.75)', shadowColor: '#9D4EDD', shadowOpacity: 0.5, shadowRadius: 18, elevation: 7 }}>
            <LinearGradient colors={['#0D1326', '#0D1326', '#1B0F2E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', padding: 14, gap: 8 }}>
              {[[34,26],[88,18],[150,34],[210,16],[58,62],[180,58],[120,84],[250,44]].map(([x,y],i) => (
                <View key={i} style={{ position: 'absolute', left: x, top: y, width: i % 3 === 0 ? 4 : 3, height: i % 3 === 0 ? 4 : 3, borderRadius: 99, backgroundColor: '#FFFFFF', opacity: 0.75 }} />
              ))}
              <View style={{ flex: 1, alignSelf: 'stretch', justifyContent: 'space-between', paddingVertical: 2 }}>
                <View>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: 'white', fontSize: 19, fontWeight: '900' }}>AI • {tr('VORQI AI segéd')}</Text>
                  <Text style={{ color: '#B9C2DC', fontSize: 13.5, lineHeight: 19, marginTop: 7 }}>{tr("Kérdezz bármit – magyarul is ért. Tartalomötletek, segítség a boltban.")}</Text>
                </View>
                <LinearGradient colors={['#22D3EE', '#9D4EDD', '#EC4899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 11 }}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color:'#FFFFFF', fontSize: 14, fontWeight: '800' }}>{tr("Beszélgetés indítása")}</Text>
                </LinearGradient>
              </View>
              <VorqiBookAvatar size={128} />
            </LinearGradient>
          </TouchableOpacity>
        )}

        {query.trim().length >= 2 ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={{ color: C.white, fontWeight: '900', fontSize: 17 }}>{t('search')}</Text>
              <Text style={{ color: '#BAAFC9', fontSize: 11 }}>{results.length} alkotó · {videoResults.length} videó</Text>
            </View>
            {loading ? <ActivityIndicator color="#F59E0B" style={{ margin: 22 }} /> :
              searched && results.length === 0 && videoResults.length === 0 ? <View style={{ padding: 22, borderRadius: 18, backgroundColor: '#0D1326' }}><Text style={{ color: '#B9C2DC', textAlign: 'center' }}>{tr("Nem találtunk ilyen alkotót vagy videót. Próbálj másik nevet.")}</Text></View> :
              results.map(profile => (
                <TouchableOpacity key={profile.id} onPress={() => router.push({ pathname: '/creator-profile', params: { userId: profile.id } })} activeOpacity={0.8}
                  style={{ flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 9, backgroundColor: '#0D1326', borderRadius: 18}}>
                  <AvatarWithFrame size={44} uri={(profile as any).avatar_url} name={profile.display_name} userId={profile.id}/>
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <Text style={{ color: C.white, fontWeight: '900', fontSize: 14 }}>{profile.display_name}</Text>
                    <View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:3}}><Text style={{ color: '#B9C2DC', fontSize: 11 }}>{formatProfileHandle(profile)}</Text><VerifiedBadge role={profile.role} height={16}/><LevelBadge level={0} compact role={profile.role}/><OwnerBadge role={profile.role} height={16}/></View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#E5BC5D" />
                </TouchableOpacity>
              ))
            }
            {videoResults.map(video => (
              <TouchableOpacity key={video.id} onPress={() => router.push({ pathname: '/home', params: { movieIndex: String(video.index), tab: 'Neked' } } as any)} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={video.title + ' · ' + video.author}
                style={{ flexDirection: 'row', alignItems: 'center', padding: 10, marginBottom: 9, backgroundColor: '#0D1326', borderRadius: 18 }}>
                <Image source={video.thumbnailUrl ? { uri: video.thumbnailUrl } : vorqynePosters[video.index] as any} resizeMode="cover" style={{ width: 54, height: 68, borderRadius: 12 }} />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text numberOfLines={2} style={{ color: C.white, fontWeight: '900', fontSize: 14 }}>{video.title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                    <AvatarWithFrame size={22} uri={ownerProfile?.avatar_url} name={video.author} userId={ownerProfile?.id} verified />
                    <Text style={{ color: '#B9C2DC', fontSize: 11, marginLeft: 6 }}>{video.author}</Text><View style={{marginLeft:6,flexDirection:'row',alignItems:'center',gap:5}}><VerifiedBadge role="owner" height={16}/><OwnerBadge role="owner" height={16}/></View>
                  </View>
                </View>
                <Ionicons name="play-circle" size={24} color="#E5BC5D" />
              </TouchableOpacity>
            ))}
          </>
        ) : (
          <>
            <TouchableOpacity onPress={() => router.push('/shop')} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="VORQYNE Webshop" style={{ height: 128, borderRadius: 18, overflow: 'hidden', marginBottom: 8, backgroundColor:C.panel2, shadowColor: '#000000', shadowOpacity: 0.35, shadowRadius: 16, elevation: 7 }}>
              <Image source={exploreShopArtwork as any} resizeMode="cover" style={{ position: 'absolute', right: 0, top: 0, width: '80%', height: '100%' }} />
              <LinearGradient colors={['#020406', '#020406D9', '#02040644', 'transparent']} locations={[0, 0.36, 0.64, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
              <View style={{ position: 'absolute', left: 14, top: 13, right: 110 }}>
                <Text style={{ color: '#B9C2DC', fontSize: 12, fontWeight: '600' }}>{tr("Új kollekció")}</Text>
                <Text style={{ color:'white', fontSize: 19, fontWeight: '900', marginTop: 2 }}>VORQYNE Webshop</Text>
                <Text style={{ color:C.muted, fontSize: 12, marginTop: 2 }}>{tr("Új merch drop érkezett")}</Text>
              </View>
                          </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/games' as any)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={tr("Játékok, GEMSTORM tét nélkül")} style={{ height: 150, borderRadius: 18, overflow: 'hidden', marginBottom: 8, backgroundColor:C.panel2, shadowColor: '#D8A52F', shadowOpacity: 0.35, shadowRadius: 16, elevation: 7 }}>
              <Image source={gamesBannerArtwork as any} resizeMode="cover" style={{ position: 'absolute', right: 0, top: 0, width: '72%', height: '100%' }} /><LinearGradient colors={['#0D1326', '#0D1326E6', 'transparent']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} /><View style={{ position: 'absolute', left: 14, top: 13, right: 120 }}><Text style={{ color: '#B9C2DC', fontSize: 12, fontWeight: '600' }}>{tr("Játékok")}</Text><Text style={{ color: 'white', fontSize: 17, fontWeight: '900', marginTop: 2 }}>{tr("Párbajozz VORQYNE COIN-ért, tét nélkül")}</Text><LinearGradient colors={['#22D3EE', '#9D4EDD', '#EC4899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, marginTop: 10 }}><Text style={{ color: '#121212', fontSize: 14, fontWeight: '800' }}>{tr("Játsz most  →")}</Text></LinearGradient></View>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <TouchableOpacity onPress={() => router.push('/frames')} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={tr("Nyereményjáték")} style={{ flex: 1, height: 156, borderRadius: 16, overflow: 'hidden', backgroundColor:C.panel2, shadowColor: '#F59E0B', shadowOpacity: 0.3, shadowRadius: 14, elevation: 6 }}>
                <Image source={exploreWheelArtwork as any} resizeMode="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, width: '100%', height: 112 }} />
                <LinearGradient colors={['transparent', '#070B19']} locations={[0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
                <View style={{ position: 'absolute', top: 9, left: 9, backgroundColor: '#020406B3', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 }}><Text style={{ color:'white', fontSize: 10.5, fontWeight: '700' }}>{tr("🎁 Nyeremények")}</Text></View>
                <View style={{ position: 'absolute', left: 11, right: 34, bottom: 10 }}>
                  <Text numberOfLines={1} style={{ color:'white', fontSize: 14, fontWeight: '900' }} adjustsFontSizeToFit minimumFontScale={0.82}>{tr("Nyereményjáték")}</Text>
                  <Text numberOfLines={1} style={{ color:C.muted, fontSize: 11, marginTop: 2 }}>{tr("Nyerj prémium jutalmakat")}</Text>
                </View>
                <View style={{ position: 'absolute', right: 9, bottom: 9, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(15,23,42,0.82)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-forward" size={15} color="white" /></View>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setActive('Trend')} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={tr("Felkapott alkotók")} style={{ flex: 1, height: 156, borderRadius: 16, overflow: 'hidden', backgroundColor:C.panel2, shadowColor: '#D8A52F', shadowOpacity: 0.3, shadowRadius: 14, elevation: 6 }}>
                <Image source={exploreCreatorsArtwork as any} resizeMode="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, width: '100%', height: 112 }} />
                <LinearGradient colors={['transparent', '#070B19']} locations={[0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
                <View style={{ position: 'absolute', left: 11, right: 34, bottom: 10 }}>
                  <Text style={{ color: '#F59E0B', fontSize: 10.5, fontWeight: '800' }}>↗ Felkapott</Text>
                  <Text numberOfLines={1} style={{ color:'white', fontSize: 14, fontWeight: '900', marginTop: 1 }} adjustsFontSizeToFit minimumFontScale={0.82}>{tr("Felkapott alkotók")}</Text>
                  <Text numberOfLines={1} style={{ color:C.muted, fontSize: 11, marginTop: 2 }}>{tr("Ezen a héten")}</Text>
                </View>
                <View style={{ position: 'absolute', right: 9, bottom: 9, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(15,23,42,0.82)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-forward" size={15} color="white" /></View>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => router.push('/hashtag' as any)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="Hashtagek" style={{ height: 138, borderRadius: 16, overflow: 'hidden', marginBottom: 4, backgroundColor:C.panel2, shadowColor: '#B98A3E', shadowOpacity: 0.32, shadowRadius: 16, elevation: 7 }}>
              <Image source={exploreHashtagArtwork as any} resizeMode="cover" style={{ position: 'absolute', right: 0, top: 0, width: '82%', height: '100%' }} />
              <LinearGradient colors={['#020406', '#020406D9', '#02040644', 'transparent']} locations={[0, 0.38, 0.66, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
              <View style={{ position: 'absolute', left: 14, bottom: 12, right: 52 }}>
                <Text style={{ color:C.white, fontSize: 20, fontWeight: '900' }}><Text style={{ color: '#F59E0B' }}>#</Text> Hashtagek</Text>
                <Text style={{ color:C.muted, fontSize: 12, marginTop: 2 }}>{tr("Találd meg a közösséged")}</Text>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                  {['#vorqyne', '#live', '#create', '#inspire'].map(tag => <View key={tag} style={{ backgroundColor: 'rgba(15,23,42,0.82)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 }}><Text style={{ color: '#F0DAA6', fontSize: 10, fontWeight: '700' }}>{tag}</Text></View>)}
                </View>
              </View>
              <View style={{ position: 'absolute', right: 10, bottom: 10, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(15,23,42,0.82)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-forward" size={16} color="white" /></View>
            </TouchableOpacity>
          </>
        )}
        <View style={{ height: 8 }} />
      </PullRefreshScrollView></KeyboardSafeView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
