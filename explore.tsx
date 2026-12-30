import {useAppTheme} from '@/lib/appTheme';
import { useT, useTr} from '@/lib/i18n/translations';
import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, SafeAreaView, TouchableOpacity, ActivityIndicator, Image, Platform, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';
import { BrandMark } from '@/components/Brand';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router } from 'expo-router';
import { supabase } from './supabase';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { PrimaryNav } from '@/components/PrimaryNav';
import { exploreCreatorsArtwork, exploreHashtagArtwork, exploreHeroArtwork, exploreShopArtwork, exploreWheelArtwork } from '@/components/ExploreConceptArtwork';
import { gamesBannerArtwork } from '@/components/GamesArtwork';
import { loadVorqiSettings } from '@/lib/vorqi';
import { VorqiAvatarView } from '@/components/VorqiAvatar';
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
  { icon: 'flame', label: 'Trend' },
  { icon: 'play-circle-outline', label: 'Videók' },
  { icon: 'radio-outline', label: 'LIVE' },
  { icon: 'pricetag-outline', label: 'Hashtag' },
] as const;


type Profile = { id: string; username: string | null; display_name: string; avatar_url?: string | null; role?: string | null };

export default function Explore() {
 const t=useT(); const tr=useTr();
 useAppTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [videoResults, setVideoResults] = useState<OwnerVideoState[]>([]);
  const [ownerProfile, setOwnerProfile] = useState<OwnerProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [active, setActive] = useState('Trend');
  const [vorqiEnabled, setVorqiEnabled] = useState(true);

  useFocusEffect(useCallback(() => {
    let alive = true;
    loadVorqiSettings().then(s => { if (alive) setVorqiEnabled(s.enabled); }).catch(() => {});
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
    <SafeAreaView style={{ flex: 1, backgroundColor:C.bg }}>
      <KeyboardSafeView><PullRefreshScrollView refreshing={refreshing} onRefresh={onRefresh} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingTop: (Platform.OS === 'android' ? Math.max(StatusBar.currentHeight || 0, 28) : 0) + 14, paddingBottom: 132 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <BrandMark size={42} />
            <Text style={{ color:C.white, fontSize: 23, fontWeight: '900', letterSpacing: 1.1, marginLeft: 9 }}>VORQYNE</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity onPress={() => router.push('/notification-center' as any)} accessibilityRole="button" accessibilityLabel="Értesítések" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor:C.panel2, alignItems: 'center', justifyContent: 'center', shadowColor: '#000000', shadowOpacity: 0.45, shadowRadius: 12 }}>
              <Ionicons name="notifications-outline" size={22} color="white" />
              <View style={{ position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#CA9721' }} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Profil" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor:C.panel2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shadowColor: '#CA9721', shadowOpacity: 0.45, shadowRadius: 12 }}>
              <BrandMark size={34} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={{ color:C.white, fontSize: 28, fontWeight: '900', letterSpacing: -0.8 }}>{t('explore')}</Text>
        <Text style={{ color: '#B9B0C9', fontSize: 13, marginTop: 2, marginBottom: 8 }}>{tr("Fedezd fel, ami inspirál.")}</Text>

        <LinearGradient colors={[C.panel2, C.panel, C.bg2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 50, borderRadius: 25, flexDirection: 'row', alignItems: 'center', paddingLeft: 15, paddingRight: 5, marginBottom: 8, shadowColor: '#D8A52F', shadowOpacity: 0.35, shadowRadius: 16, elevation: 6 }}>
          <Ionicons name="search" size={21} color="#CA9721" />
          <TextInput value={query} onChangeText={setQuery} placeholder={t('search')+'...'} placeholderTextColor="#B7AAC9" autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={{ color: C.white, marginLeft: 9, flex: 1, fontSize: 13, height: 50, paddingVertical: 0 }} />
          {!!query && <TouchableOpacity onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel={tr("Keresés törlése")} style={{ padding: 6 }}><Ionicons name="close-circle" size={20} color="#BFD1E0" /></TouchableOpacity>}
          <TouchableOpacity onPress={() => router.push('/settings')} accessibilityRole="button" accessibilityLabel="Beállítások" activeOpacity={0.85}>
            <LinearGradient colors={['#F5C563', '#E8B34B', '#C6932C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="options-outline" size={23} color="white" />
            </LinearGradient>
          </TouchableOpacity>
        </LinearGradient>

        <TouchableOpacity onPress={() => router.push('/live-grid' as any)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={tr("Fedezd fel, élő adások megnyitása")} style={{ height: 208, borderRadius: 16, overflow: 'hidden', marginBottom: 8, backgroundColor:C.panel2, shadowColor: '#D8A52F', shadowOpacity: 0.35, shadowRadius: 18, elevation: 8 }}>
          <Image source={exploreHeroArtwork as any} resizeMode="cover" style={{ position: 'absolute', right: 0, top: 0, width: '84%', height: '100%' }} />
          <LinearGradient colors={['#020406', '#020406E8', '#02040655', 'transparent']} locations={[0, 0.34, 0.62, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View style={{ flex: 1, padding: 14, justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ backgroundColor: '#CA9721', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 }}><Text style={{ color:'white', fontSize: 11, fontWeight: '900' }}>● LIVE</Text></View>
              <Text style={{ color:'white', fontSize: 12, fontWeight: '700' }}>{tr("12,4 E néző")}</Text>
              <Ionicons name="eye-outline" size={15} color="white" />
            </View>
            <View>
              <Text style={{ color:'white', fontSize: 25, lineHeight: 27, fontWeight: '900', fontStyle: 'italic' }}>CREATE</Text>
              <Text style={{ color: '#CA9721', fontSize: 25, lineHeight: 27, fontWeight: '900', fontStyle: 'italic' }}>CONNECT</Text>
              <Text style={{ color: '#38BDF8', fontSize: 25, lineHeight: 27, fontWeight: '900', fontStyle: 'italic' }}>INSPIRE</Text>
              <Text style={{ color:'white', fontSize: 12.5, marginTop: 5 }}>{tr("Fedezd fel a pillanatot")}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 }}>
                <LinearGradient colors={['#F5C563', '#E8B34B', '#C6932C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ borderRadius: 999, paddingHorizontal: 15, paddingVertical: 8 }}>
                  <Text style={{ color:'white', fontSize: 12.5, fontWeight: '800' }}>{tr("Fedezd fel  →")}</Text>
                </LinearGradient>
                <Text style={{ color: 'white', fontSize: 11, fontWeight: '700' }}>{tr("Alkotók most élőben")}</Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        <View style={{ flexDirection: 'row', gap: 7, marginBottom: 8 }}>
          {filters.map(item => {
            const selected = active === item.label;
            return (
              <TouchableOpacity key={item.label} onPress={() => chooseFilter(item.label)} accessibilityRole="button" accessibilityState={{ selected }} activeOpacity={0.85} style={{ flex: item.label === 'Hashtag' ? 1.18 : 1 }}>
                <LinearGradient colors={selected ? ['#F5C563', '#E8B34B', '#C6932C'] : item.label === 'LIVE' ? ['#40351A', '#1B3A56'] : ['#172938', '#1B2A6B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ minHeight: 40, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 6, shadowColor: selected ? '#CA9721' : 'transparent', shadowOpacity: selected ? 0.45 : 0, shadowRadius: 14, elevation: selected ? 6 : 0 }}>
                  {item.label === 'Hashtag' ? <Text style={{ color:'white', fontSize: 17, fontWeight: '900' }}>#</Text> : <Ionicons name={item.icon as any} size={17} color="white" />}
                  <Text numberOfLines={1} style={{ color:'white', fontSize: 13, fontWeight: '800' }}>{tr(item.label)}</Text>
                  {item.label === 'LIVE' && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#CA9721' }} />}
                </LinearGradient>
              </TouchableOpacity>
            );
          })}
        </View>

        {vorqiEnabled && (
          <TouchableOpacity onPress={() => router.push('/vorqi' as any)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={tr("VORQI AI segéd, beszélgetés indítása")} style={{ height: 178, borderRadius: 16, overflow: 'hidden', marginBottom: 8, shadowColor: '#D8A52F', shadowOpacity: 0.35, shadowRadius: 16, elevation: 7 }}>
            <LinearGradient colors={['#785A14', '#1D3F5C', '#12306B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
              {[[34,26],[88,18],[150,34],[210,16],[58,62],[180,58],[120,84],[250,44]].map(([x,y],i) => (
                <View key={i} style={{ position: 'absolute', left: x, top: y, width: i % 3 === 0 ? 4 : 3, height: i % 3 === 0 ? 4 : 3, borderRadius: 99, backgroundColor: '#FFFFFF', opacity: 0.75 }} />
              ))}
              <View style={{ position: 'absolute', right: 12, top: 14 }}>
                <VorqiAvatarView state="listening" size={150} />
              </View>
              <LinearGradient colors={['transparent', '#0B141BCC']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 92 }} />
              <View style={{ position: 'absolute', left: 14, top: 12, backgroundColor: '#CA9721', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 4 }}>
                <Text style={{ color: 'white', fontSize: 12, fontWeight: '900', letterSpacing: 1 }}>AI</Text>
              </View>
              <View style={{ position: 'absolute', left: 14, bottom: 13, right: 150 }}>
                <Text style={{ color:'white', fontSize: 23, fontWeight: '900' }}>{tr("VORQI AI segéd")}</Text>
                <Text style={{ color: '#ECF3F9', fontSize: 12.5, marginTop: 3, lineHeight: 17 }}>{tr("Kérdezz bármit – magyarul is ért.")}</Text>
                <LinearGradient colors={['#F5C563', '#E8B34B', '#C6932C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, marginTop: 9 }}>
                  <Text style={{ color:'white', fontSize: 12.5, fontWeight: '800' }}>{tr("Beszélgetés indítása")}</Text>
                </LinearGradient>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {query.trim().length >= 2 ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={{ color: C.white, fontWeight: '900', fontSize: 17 }}>{t('search')}</Text>
              <Text style={{ color: '#BAAFC9', fontSize: 11 }}>{results.length} alkotó · {videoResults.length} videó</Text>
            </View>
            {loading ? <ActivityIndicator color="#CA9721" style={{ margin: 22 }} /> :
              searched && results.length === 0 && videoResults.length === 0 ? <View style={{ padding: 22, borderRadius: 18, backgroundColor: '#0C151C' }}><Text style={{ color: '#B9ACCA', textAlign: 'center' }}>{tr("Nem találtunk ilyen alkotót vagy videót. Próbálj másik nevet.")}</Text></View> :
              results.map(profile => (
                <TouchableOpacity key={profile.id} onPress={() => router.push({ pathname: '/creator-profile', params: { userId: profile.id } })} activeOpacity={0.8}
                  style={{ flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 9, backgroundColor: '#111020', borderRadius: 18}}>
                  <AvatarWithFrame size={44} uri={(profile as any).avatar_url} name={profile.display_name} userId={profile.id}/>
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <Text style={{ color: C.white, fontWeight: '900', fontSize: 14 }}>{profile.display_name}</Text>
                    <View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:3}}><Text style={{ color: '#B9ACCA', fontSize: 11 }}>{formatProfileHandle(profile)}</Text><VerifiedBadge role={profile.role} height={16}/><LevelBadge level={0} compact role={profile.role}/><OwnerBadge role={profile.role} height={16}/></View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#E5BC5D" />
                </TouchableOpacity>
              ))
            }
            {videoResults.map(video => (
              <TouchableOpacity key={video.id} onPress={() => router.push({ pathname: '/home', params: { movieIndex: String(video.index), tab: 'Neked' } } as any)} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={video.title + ' · ' + video.author}
                style={{ flexDirection: 'row', alignItems: 'center', padding: 10, marginBottom: 9, backgroundColor: '#111020', borderRadius: 18 }}>
                <Image source={video.thumbnailUrl ? { uri: video.thumbnailUrl } : vorqynePosters[video.index] as any} resizeMode="cover" style={{ width: 54, height: 68, borderRadius: 12 }} />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text numberOfLines={2} style={{ color: C.white, fontWeight: '900', fontSize: 14 }}>{video.title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                    <AvatarWithFrame size={22} uri={ownerProfile?.avatar_url} name={video.author} userId={ownerProfile?.id} verified />
                    <Text style={{ color: '#B9ACCA', fontSize: 11, marginLeft: 6 }}>{video.author}</Text><View style={{marginLeft:6,flexDirection:'row',alignItems:'center',gap:5}}><VerifiedBadge role="owner" height={16}/><OwnerBadge role="owner" height={16}/></View>
                  </View>
                </View>
                <Ionicons name="play-circle" size={24} color="#E5BC5D" />
              </TouchableOpacity>
            ))}
          </>
        ) : (
          <>
            <TouchableOpacity onPress={() => router.push('/shop')} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="VORQYNE Webshop" style={{ height: 128, borderRadius: 16, overflow: 'hidden', marginBottom: 8, backgroundColor:C.panel2, shadowColor: '#000000', shadowOpacity: 0.35, shadowRadius: 16, elevation: 7 }}>
              <Image source={exploreShopArtwork as any} resizeMode="cover" style={{ position: 'absolute', right: 0, top: 0, width: '80%', height: '100%' }} />
              <LinearGradient colors={['#020406', '#020406D9', '#02040644', 'transparent']} locations={[0, 0.36, 0.64, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
              <View style={{ position: 'absolute', left: 14, bottom: 13 }}>
                <Text style={{ color: '#CA9721', fontSize: 10, fontWeight: '900', letterSpacing: 2 }}>VORQYNE</Text>
                <Text style={{ color:'white', fontSize: 19, fontWeight: '900', marginTop: 2 }}>VORQYNE Webshop</Text>
                <Text style={{ color:C.muted, fontSize: 12, marginTop: 2 }}>{tr("Új merch drop érkezett")}</Text>
              </View>
              <View style={{ position: 'absolute', top: 10, right: 10, backgroundColor: '#02040699', paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999 }}>
                <Text style={{ color:'white', fontSize: 11, fontWeight: '700' }}>{tr("Új kollekció")}</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/games' as any)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={tr("Játékok, párbajozz VORQYNE COIN tétben")} style={{ height: 150, borderRadius: 16, overflow: 'hidden', marginBottom: 8, backgroundColor:C.panel2, shadowColor: '#D8A52F', shadowOpacity: 0.35, shadowRadius: 16, elevation: 7 }}>
              <Image source={gamesBannerArtwork as any} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <TouchableOpacity onPress={() => router.push('/frames')} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={tr("Nyereményjáték")} style={{ flex: 1, height: 156, borderRadius: 16, overflow: 'hidden', backgroundColor:C.panel2, shadowColor: '#F59E0B', shadowOpacity: 0.3, shadowRadius: 14, elevation: 6 }}>
                <Image source={exploreWheelArtwork as any} resizeMode="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, width: '100%', height: 112 }} />
                <LinearGradient colors={['transparent', '#080F15']} locations={[0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
                <View style={{ position: 'absolute', top: 9, left: 9, backgroundColor: '#020406B3', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 }}><Text style={{ color:'white', fontSize: 10.5, fontWeight: '700' }}>{tr("🎁 Nyeremények")}</Text></View>
                <View style={{ position: 'absolute', left: 11, right: 34, bottom: 10 }}>
                  <Text numberOfLines={1} style={{ color:'white', fontSize: 14, fontWeight: '900' }} adjustsFontSizeToFit minimumFontScale={0.82}>{tr("Nyereményjáték")}</Text>
                  <Text numberOfLines={1} style={{ color:C.muted, fontSize: 11, marginTop: 2 }}>{tr("Nyerj prémium jutalmakat")}</Text>
                </View>
                <View style={{ position: 'absolute', right: 9, bottom: 9, width: 28, height: 28, borderRadius: 14, backgroundColor: '#1B3A56CC', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-forward" size={15} color="white" /></View>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setActive('Trend')} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={tr("Felkapott alkotók")} style={{ flex: 1, height: 156, borderRadius: 16, overflow: 'hidden', backgroundColor:C.panel2, shadowColor: '#D8A52F', shadowOpacity: 0.3, shadowRadius: 14, elevation: 6 }}>
                <Image source={exploreCreatorsArtwork as any} resizeMode="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, width: '100%', height: 112 }} />
                <LinearGradient colors={['transparent', '#080F15']} locations={[0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
                <View style={{ position: 'absolute', left: 11, right: 34, bottom: 10 }}>
                  <Text style={{ color: '#CA9721', fontSize: 10.5, fontWeight: '800' }}>↗ Felkapott</Text>
                  <Text numberOfLines={1} style={{ color:'white', fontSize: 14, fontWeight: '900', marginTop: 1 }} adjustsFontSizeToFit minimumFontScale={0.82}>{tr("Felkapott alkotók")}</Text>
                  <Text numberOfLines={1} style={{ color:C.muted, fontSize: 11, marginTop: 2 }}>{tr("Ezen a héten")}</Text>
                </View>
                <View style={{ position: 'absolute', right: 9, bottom: 9, width: 28, height: 28, borderRadius: 14, backgroundColor: '#1B3A56CC', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-forward" size={15} color="white" /></View>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => router.push('/hashtag' as any)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel="Hashtagek" style={{ height: 138, borderRadius: 16, overflow: 'hidden', marginBottom: 4, backgroundColor:C.panel2, shadowColor: '#B98A3E', shadowOpacity: 0.32, shadowRadius: 16, elevation: 7 }}>
              <Image source={exploreHashtagArtwork as any} resizeMode="cover" style={{ position: 'absolute', right: 0, top: 0, width: '82%', height: '100%' }} />
              <LinearGradient colors={['#020406', '#020406D9', '#02040644', 'transparent']} locations={[0, 0.38, 0.66, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
              <View style={{ position: 'absolute', left: 14, bottom: 12, right: 52 }}>
                <Text style={{ color:C.white, fontSize: 20, fontWeight: '900' }}><Text style={{ color: '#CA9721' }}>#</Text> Hashtagek</Text>
                <Text style={{ color:C.muted, fontSize: 12, marginTop: 2 }}>{tr("Találd meg a közösséged")}</Text>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                  {['#vorqyne', '#live', '#create', '#inspire'].map(tag => <View key={tag} style={{ backgroundColor: '#172938CC', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 }}><Text style={{ color: '#F0DAA6', fontSize: 10, fontWeight: '700' }}>{tag}</Text></View>)}
                </View>
              </View>
              <View style={{ position: 'absolute', right: 10, bottom: 10, width: 30, height: 30, borderRadius: 15, backgroundColor: '#1B3A56CC', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-forward" size={16} color="white" /></View>
            </TouchableOpacity>
          </>
        )}
        <View style={{ height: 8 }} />
      </PullRefreshScrollView></KeyboardSafeView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
