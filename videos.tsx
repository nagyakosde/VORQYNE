import {useAppTheme} from '@/lib/appTheme';
import { useT, useTr} from '@/lib/i18n/translations';
import {C} from '@/lib/theme';
import React, { useEffect, useMemo, useState } from 'react';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import { ActivityIndicator, Image, Platform, SafeAreaView, ScrollView, StatusBar, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router } from 'expo-router';
import { BrandMark } from '@/components/Brand';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';
import { PrimaryNav } from '@/components/PrimaryNav';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { vorqynePosters } from '@/components/VorqynePosters';
import { supabase } from './supabase';
import { loadOwnerVideoStates } from '@/lib/ownerVideos';
import { ownerDeleteVideo, useIsOwner } from '@/components/OwnerControls';

type Tab = 'Neked' | 'Követed' | 'Trending' | 'Mentett';
type Item = { id: string; kind: 'post' | 'movie'; title: string; author: string; authorRole?: string|null; userId?: string; avatar?: string | null; image: any; likes: number; movieIndex?: number; canEdit?: boolean };
const tabs: Tab[] = ['Neked', 'Követed', 'Trending', 'Mentett'];
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function Videos() {
 const t=useT(); const tr=useTr();
 useAppTheme();
  const [tab, setTab] = useState<Tab>('Neked');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [allItems, setAllItems] = useState<Item[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { isOwner } = useIsOwner();

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const { data: auth } = await supabase.auth.getSession();
        const uid = auth.session?.user?.id ?? null;
        if (alive) setCurrentUserId(uid);
        const ownerState = await loadOwnerVideoStates(supabase, uid);
        const owner = ownerState.owner;
        const { data: posts, error: postError } = await supabase.from('posts')
          .select('*')
          .eq('status', 'published').eq('visibility', 'public').eq('media_type', 'video')
          .order('created_at', { ascending: false }).limit(60);
        if (postError) throw postError;
        const rows = (posts ?? []).filter((row: any) => !String(row.external_key || '').startsWith('movie-'));
        const ids = [...new Set(rows.map((row: any) => row.user_id))];
        const [{ data: profiles }, followsResult, bookmarksResult, likesResult] = await Promise.all([
          ids.length ? supabase.from('profiles').select('id,username,display_name,avatar_url,role').in('id', ids) : Promise.resolve({ data: [] }),
          uid ? supabase.from('follows').select('following_id').eq('follower_id', uid) : Promise.resolve({ data: [] }),
          uid ? supabase.from('post_bookmarks').select('post_id').eq('user_id', uid) : Promise.resolve({ data: [] }),
          rows.length ? supabase.from('post_likes').select('post_id').in('post_id', rows.map((row: any) => row.id)) : Promise.resolve({ data: [] }),
        ]);
        const profileMap = new Map((profiles ?? []).map((profile: any) => [profile.id, profile]));
        const followed = new Set((followsResult.data ?? []).map((row: any) => row.following_id));
        const saved = new Set((bookmarksResult.data ?? []).map((row: any) => row.post_id));
        const likeCounts = new Map<string, number>();
        (likesResult.data ?? []).forEach((row: any) => likeCounts.set(row.post_id, (likeCounts.get(row.post_id) ?? 0) + 1));
        const postItems: Item[] = rows.map((row: any, index: number) => {
          const profile: any = profileMap.get(row.user_id);
          return {
            id: row.id, kind: 'post', title: row.caption || 'VORQYNE-videó',
            author: formatProfileHandle(profile), authorRole: (profile as any)?.role || null,
            userId: row.user_id, avatar: profile?.avatar_url || null,
            image: row.thumbnail_url ? { uri: row.thumbnail_url } : vorqynePosters[index % vorqynePosters.length], likes: likeCounts.get(row.id) ?? 0, canEdit: row.user_id === uid,
          };
        });
        const movieItems: Item[] = ownerState.videos.filter(video => video.canView).map(video => ({
          id: video.id, kind: 'movie', title: video.title, author: video.author, authorRole: 'owner',
          userId: owner?.id, avatar: owner?.avatar_url || null,
          image: video.thumbnailUrl ? { uri: video.thumbnailUrl } : vorqynePosters[video.index], likes: 0, movieIndex: video.index, canEdit: video.canEdit,
        }));
        let next: Item[] = [];
        if (tab === 'Neked') next = [...movieItems, ...postItems];
        if (tab === 'Követed') next = [...postItems, ...movieItems].filter(item => item.userId && (followed.has(item.userId) || item.userId === uid));
        if (tab === 'Trending') next = [...postItems].sort((a, b) => b.likes - a.likes).concat(movieItems);
        if (tab === 'Mentett') next = postItems.filter(item => saved.has(item.id));
        if (alive) { setItems(next); setAllItems([...movieItems, ...postItems]); }
      } catch {
        if (alive) { setItems([]); setAllItems([]); setError('A videókat most nem sikerült betölteni. Próbáld újra.'); }
      } finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; };
  }, [tab]);

  const visible = useMemo(() => {
    const term = normalize(query.trim());
    return term ? allItems.filter(item => normalize(item.title + ' ' + item.author).includes(term)) : items;
  }, [items, allItems, query]);
  const featured = visible[0];

  function openAuthor(item: Item) {
    if (item.userId && item.userId !== currentUserId) router.push({ pathname: '/creator-profile', params: { userId: item.userId } } as any);
    else router.push('/profile');
  }
  function open(item: Item) {
    if (item.kind === 'movie') router.push({ pathname: '/home', params: { movieIndex: String(item.movieIndex ?? 0), tab: 'Neked' } } as any);
    else router.push({ pathname: '/home', params: { postId: item.id, tab: tab === 'Mentett' ? 'Neked' : tab } } as any);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor:C.bg }}>
      <KeyboardSafeView><ScrollView automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingHorizontal: 12, paddingTop: (Platform.OS === 'android' ? Math.max(StatusBar.currentHeight || 0, 28) : 0) + 14, paddingBottom: 132 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <BrandMark size={42} />
            <Text style={{ color:C.white, fontSize: 23, fontWeight: '900', letterSpacing: 1.1, marginLeft: 9 }}>VORQYNE</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity onPress={() => router.push('/notification-center' as any)} accessibilityRole="button" accessibilityLabel="Értesítések" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor:C.panel2, alignItems: 'center', justifyContent: 'center', shadowColor: '#000000', shadowOpacity: 0.45, shadowRadius: 12 }}>
              <Ionicons name="notifications-outline" size={22} color={C.white} />
              <View style={{ position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#CA9721' }} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Profil" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor:C.panel2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shadowColor: '#CA9721', shadowOpacity: 0.45, shadowRadius: 12 }}>
              <BrandMark size={34} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={{ color: 'white', fontSize: 28, fontWeight: '900', letterSpacing: -0.8 }}>{t('videos')}</Text>
        <Text style={{ color: '#B9B0C9', fontSize: 13, marginTop: 2, marginBottom: 8 }}>{tr("Nézd vissza a pillanatokat.")}</Text>

        <LinearGradient colors={['#121F2B', '#1B3A56', '#132230']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 50, borderRadius: 25, flexDirection: 'row', alignItems: 'center', paddingLeft: 15, paddingRight: 5, marginBottom: 10, shadowColor: '#D8A52F', shadowOpacity: 0.35, shadowRadius: 16, elevation: 6 }}>
          <Ionicons name="search" size={21} color="#CA9721" />
          <TextInput value={query} onChangeText={setQuery} placeholder={t('search')+'...'} placeholderTextColor="#B7AAC9" autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={{ color: 'white', marginLeft: 9, flex: 1, fontSize: 13, height: 50, paddingVertical: 0 }} />
          {!!query && <TouchableOpacity onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel={tr("Keresés törlése")} style={{ padding: 6 }}><Ionicons name="close-circle" size={20} color="#BFD1E0" /></TouchableOpacity>}
          <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="options-outline" size={23} color="white" />
          </LinearGradient>
        </LinearGradient>

        {loading ? <ActivityIndicator color="#CA9721" style={{ margin: 36 }} /> : error ? (
          <View style={{ padding: 22, borderRadius: 18, backgroundColor: '#0C151C' }}><Text style={{ color: '#DEEAF5', textAlign: 'center' }}>{error}</Text></View>
        ) : !featured ? (
          <View style={{ padding: 24, borderRadius: 18, backgroundColor: '#0C151C', alignItems: 'center' }}>
            <Ionicons name="play-circle-outline" size={42} color="#CA9721" />
            <Text style={{ color: 'white', fontSize: 17, fontWeight: '900', marginTop: 10 }}>{query ? tr("Nincs találat") : tab === 'Mentett' ? tr("Még nincs mentett videód") : tab === 'Követed' ? tr("Még nincs videó a követetteidtől") : tr("Még nincs videó")}</Text>
            <Text style={{ color: '#B9ACCA', fontSize: 12.5, textAlign: 'center', marginTop: 6 }}>{query ? tr("Próbálj másik címet vagy alkotót.") : tr("Itt jelennek meg a videók, amint elérhetők.")}</Text>
          </View>
        ) : (
          <>
            <TouchableOpacity onPress={() => open(featured)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={'Kiemelt videó: ' + featured.title} style={{ height: 218, borderRadius: 18, overflow: 'hidden', marginBottom: 10, backgroundColor:C.panel2, shadowColor: '#D8A52F', shadowOpacity: 0.38, shadowRadius: 18, elevation: 8 }}>
              <Image source={featured.image} resizeMode="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: '100%', height: '100%' }} />
              <LinearGradient colors={['transparent', '#020406E6']} locations={[0.35, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
              {isOwner && featured.kind === 'post' && featured.userId !== currentUserId && <TouchableOpacity onPress={() => ownerDeleteVideo(featured.id, () => { setItems(current => current.filter(x => x.id !== featured.id)); setAllItems(current => current.filter(x => x.id !== featured.id)); })} accessibilityRole="button" accessibilityLabel={tr("OWNER videó törlése mindenkinél")} style={{ position: 'absolute', top: 12, right: 12, width: 36, height: 36, borderRadius: 18, backgroundColor: '#7F1D1D', alignItems: 'center', justifyContent: 'center', zIndex: 5 }}><Ionicons name="trash-outline" size={18} color="white" /></TouchableOpacity>}
              <View style={{ position: 'absolute', top: 12, left: 12, backgroundColor: '#CA9721', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}><Text style={{ color: 'white', fontSize: 11, fontWeight: '900' }}>{tr("KIEMELT")}</Text></View>
              <View style={{ position: 'absolute', alignSelf: 'center', top: 72, width: 58, height: 58, borderRadius: 29, backgroundColor: '#CA9721E6', alignItems: 'center', justifyContent: 'center', shadowColor: '#CA9721', shadowOpacity: 0.8, shadowRadius: 18, elevation: 10 }}><Ionicons name="play" size={28} color="white" style={{ marginLeft: 3 }} /></View>
              <View style={{ position: 'absolute', left: 14, right: 14, bottom: 13 }}>
                <Text numberOfLines={2} style={{ color: 'white', fontSize: 19, lineHeight: 23, fontWeight: '900' }}>{featured.title}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}><AvatarWithFrame size={24} uri={featured.avatar} name={featured.author} userId={featured.userId} verified={featured.kind === 'movie'} /><Text numberOfLines={1} style={{ color: '#DEEAF5', fontSize: 12.5, marginLeft: 7 }}>{featured.author}</Text><View style={{marginLeft:6,flexDirection:'row',alignItems:'center',gap:5}}><VerifiedBadge role={featured.authorRole} height={16}/><LevelBadge level={0} compact role={featured.authorRole}/><OwnerBadge role={featured.authorRole} height={16}/></View>{featured.likes ? <Text style={{ color: '#DEEAF5', fontSize: 12.5, marginLeft: 6 }}>{'♥ ' + featured.likes}</Text> : null}</View>
              </View>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', gap: 7, marginBottom: 12 }}>
              {tabs.map(item => {
                const selected = tab === item;
                return (
                  <TouchableOpacity key={item} onPress={() => setTab(item)} accessibilityRole="button" accessibilityState={{ selected }} activeOpacity={0.85} style={{ flex: 1 }}>
                    <LinearGradient colors={selected ? ['#F2DCA8', '#DDBB72', '#B98A3E'] : ['#172938', '#1B2A6B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ minHeight: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, shadowColor: selected ? '#CA9721' : 'transparent', shadowOpacity: selected ? 0.45 : 0, shadowRadius: 14, elevation: selected ? 6 : 0 }}>
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: 'white', fontSize: 13, fontWeight: '800' }}>{tr(item)}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
              {visible.map((item, index) => (
                <TouchableOpacity key={item.id} onPress={() => open(item)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={item.title} style={{ width: '48.8%', height: 218, borderRadius: 16, overflow: 'hidden', marginBottom: 10, backgroundColor:C.panel2, shadowColor: index % 2 ? '#B98A3E' : '#D8A52F', shadowOpacity: 0.3, shadowRadius: 14, elevation: 6 }}>
                  <Image source={item.image} resizeMode="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: '100%', height: '100%' }} />
                  <LinearGradient colors={['transparent', '#020406F2']} locations={[0.42, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
                  <View style={{ position: 'absolute', top: 9, right: 9, width: 34, height: 34, borderRadius: 17, backgroundColor: '#020406B3', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play" size={17} color="white" style={{ marginLeft: 2 }} /></View>{item.canEdit && <TouchableOpacity onPress={() => router.push({ pathname: '/video-edit', params: item.kind === 'movie' ? { movieIndex: String(item.movieIndex ?? 0) } : { postId: item.id } } as any)} accessibilityRole="button" accessibilityLabel={tr("Videó módosítása")} style={{ position: 'absolute', top: 9, left: 9, width: 34, height: 34, borderRadius: 17, backgroundColor: '#23272F', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="create-outline" size={17} color="white" /></TouchableOpacity>}{isOwner && item.kind === 'post' && item.userId !== currentUserId && <TouchableOpacity onPress={() => ownerDeleteVideo(item.id, () => { setItems(current => current.filter(x => x.id !== item.id)); setAllItems(current => current.filter(x => x.id !== item.id)); })} accessibilityRole="button" accessibilityLabel={tr("OWNER videó törlése mindenkinél")} style={{ position: 'absolute', top: 9, left: 9, width: 34, height: 34, borderRadius: 17, backgroundColor: '#7F1D1D', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="trash-outline" size={17} color="white" /></TouchableOpacity>}
                  <View style={{ position: 'absolute', left: 11, right: 11, bottom: 11 }}>
                    <Text numberOfLines={2} style={{ color: 'white', fontSize: 14, lineHeight: 18, fontWeight: '900' }}>{item.title}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                      <TouchableOpacity onPress={() => openAuthor(item)} accessibilityRole="button" accessibilityLabel={item.author + ' profilja'}><AvatarWithFrame size={22} uri={item.avatar} name={item.author} userId={item.userId} verified={item.kind === 'movie'} /></TouchableOpacity>
                      <Text numberOfLines={1} style={{ color: '#DEEAF5', fontSize: 11, marginLeft: 6 }}>{item.author}</Text><View style={{marginLeft:5,flexDirection:'row',alignItems:'center',gap:5}}><VerifiedBadge role={item.authorRole} height={15}/><LevelBadge level={0} compact role={item.authorRole}/><OwnerBadge role={item.authorRole} height={15}/></View>
                      {!!item.likes && <Text style={{ color: '#EFD59A', fontSize: 11, fontWeight: '800' }}>♥ {item.likes}</Text>}
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView></KeyboardSafeView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
