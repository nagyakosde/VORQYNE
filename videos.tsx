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
import { BrandMark, Wordmark } from '@/components/Brand';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';
import { PrimaryNav } from '@/components/PrimaryNav';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scrollBottomPadding } from '@/lib/tokens';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { vorqynePosters } from '@/components/VorqynePosters';
import { supabase } from './supabase';
import { loadOwnerVideoStates } from '@/lib/ownerVideos';
import { ownerDeleteVideo, useIsOwner } from '@/components/OwnerControls';

type Tab = 'Neked' | 'Követed' | 'Trending' | 'Mentett';
type Item = { id: string; kind: 'post' | 'movie'; title: string; author: string; authorRole?: string|null; userId?: string; avatar?: string | null; image: any; likes: number; views?: number | null; durationSeconds?: number | null; movieIndex?: number; canEdit?: boolean };
const formatCount = (value: number) => value >= 1000 ? (value / 1000).toLocaleString('hu-HU', { maximumFractionDigits: 1 }) + 'E' : String(value);
const formatDuration = (seconds: number) => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
const tabs: Tab[] = ['Neked', 'Követed', 'Trending', 'Mentett'];
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function Videos() { const insets=useSafeAreaInsets();
 const t=useT(); const tr=useTr();
 useAppTheme();
  const [tab, setTab] = useState<Tab>('Neked');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [allItems, setAllItems] = useState<Item[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentProfile, setCurrentProfile] = useState<any>(null);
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
        const [ownerState, postsResult, currentProfileResult] = await Promise.all([
          loadOwnerVideoStates(supabase, uid),
          supabase.from('posts')
            .select('*')
            .eq('status', 'published').eq('visibility', 'public').eq('media_type', 'video')
            .order('created_at', { ascending: false }).limit(60),
          uid ? supabase.from('profiles').select('id,username,display_name,avatar_url,role').eq('id', uid).maybeSingle() : Promise.resolve({ data: null }),
        ]);
        const owner = ownerState.owner;
        if (alive) setCurrentProfile(currentProfileResult.data ?? null);
        const { data: posts, error: postError } = postsResult;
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
            image: row.thumbnail_url ? { uri: row.thumbnail_url } : vorqynePosters[index % vorqynePosters.length], likes: likeCounts.get(row.id) ?? 0,
            views: typeof row.view_count === 'number' ? row.view_count : typeof row.views === 'number' ? row.views : null,
            durationSeconds: typeof row.duration_seconds === 'number' ? row.duration_seconds : typeof row.duration === 'number' ? row.duration : null,
            canEdit: row.user_id === uid,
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
    <SafeAreaView style={{ flex: 1, backgroundColor:C.bg }}><AuroraBackdrop />
      <KeyboardSafeView><ScrollView automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: scrollBottomPadding(insets.bottom) }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <BrandMark size={34} />
            <View style={{ marginLeft: 7 }}><Wordmark small /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity onPress={() => router.push('/notification-center' as any)} accessibilityRole="button" accessibilityLabel="Értesítések" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor:'transparent', alignItems: 'center', justifyContent: 'center', shadowColor: '#000000', shadowOpacity: 0.45, shadowRadius: 12 }}>
              <Ionicons name="notifications-outline" size={22} color={C.white} />
              <View style={{ position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#EC4899' }} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Profil" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor:'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: 'rgba(245,158,11,0.55)', alignItems: 'center', justifyContent: 'center', shadowColor: '#F59E0B', shadowOpacity: 0.45, shadowRadius: 12 }}>
              {currentProfile ? <AvatarWithFrame size={34} uri={currentProfile.avatar_url} name={currentProfile.display_name} userId={currentProfile.id} verified={currentProfile.role === 'owner'} /> : <BrandMark size={30} />}
            </TouchableOpacity>
          </View>
        </View>

        <Text style={{ color: 'white', fontSize: 26, fontWeight: '900', textAlign: 'center', marginTop: 8 }}>{t('videos')}</Text>
        <Text style={{ color: '#B9C2DC', fontSize: 13, textAlign: 'center', marginTop: 4, marginBottom: 14 }}>{tr("Nézd vissza a pillanatokat.")}</Text>

        <LinearGradient colors={['rgba(13,19,38,0.72)', 'rgba(13,17,38,0.88)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 50, borderRadius: 14, flexDirection: 'row', alignItems: 'center', paddingLeft: 15, paddingRight: 12, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(157,77,221,0.35)' }}>
          <Ionicons name="search" size={21} color="#B9C2DC" />
          <TextInput value={query} onChangeText={setQuery} placeholder={t('search')+'...'} placeholderTextColor="#B9C2DC" autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={{ color: 'white', marginLeft: 9, flex: 1, fontSize: 13, height: 50, paddingVertical: 0 }} />
          {!!query && <TouchableOpacity onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel={tr("Keresés törlése")} style={{ padding: 6 }}><Ionicons name="close-circle" size={20} color="#B9C2DC" /></TouchableOpacity>}
        </LinearGradient>

        {loading ? (
          <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 72 }}>
            <ActivityIndicator size="large" color="#F59E0B" />
            <Text style={{ color: '#FAFCFE', fontSize: 15, fontWeight: '800', marginTop: 16 }}>{tr("Videók betöltése…")}</Text>
            <Text style={{ color: '#B9C2DC', fontSize: 12.5, marginTop: 5 }}>{tr("Egy pillanat, érkeznek a videók.")}</Text>
          </View>
        ) : error ? (
          <View style={{ padding: 22, borderRadius: 18, backgroundColor: '#0D1326' }}><Text style={{ color: '#FAFCFE', textAlign: 'center' }}>{error}</Text></View>
        ) : !featured ? (
          <View style={{ padding: 24, borderRadius: 18, backgroundColor: '#0D1326', alignItems: 'center' }}>
            <Ionicons name="play-circle-outline" size={42} color="#F59E0B" />
            <Text style={{ color: 'white', fontSize: 17, fontWeight: '900', marginTop: 10 }}>{query ? tr("Nincs találat") : tab === 'Mentett' ? tr("Még nincs mentett videód") : tab === 'Követed' ? tr("Még nincs videó a követetteidtől") : tr("Még nincs videó")}</Text>
            <Text style={{ color: '#B9C2DC', fontSize: 12.5, textAlign: 'center', marginTop: 6 }}>{query ? tr("Próbálj másik címet vagy alkotót.") : tr("Itt jelennek meg a videók, amint elérhetők.")}</Text>
          </View>
        ) : (
          <>
            <TouchableOpacity onPress={() => open(featured)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={'Kiemelt videó: ' + featured.title} style={{ height: 196, borderRadius: 16, overflow: 'hidden', marginBottom: 14, backgroundColor:C.panel2, borderWidth: 1.5, borderColor: 'rgba(245,158,11,0.85)', shadowColor: '#F59E0B', shadowOpacity: 0.35, shadowRadius: 18, elevation: 8 }}>
              <Image source={featured.image} resizeMode="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: '100%', height: '100%' }} />
              <LinearGradient colors={['transparent', '#020406E6']} locations={[0.35, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
              {isOwner && featured.kind === 'post' && featured.userId !== currentUserId && <TouchableOpacity onPress={() => ownerDeleteVideo(featured.id, () => { setItems(current => current.filter(x => x.id !== featured.id)); setAllItems(current => current.filter(x => x.id !== featured.id)); })} accessibilityRole="button" accessibilityLabel={tr("OWNER videó törlése mindenkinél")} style={{ position: 'absolute', top: 12, right: 12, width: 36, height: 36, borderRadius: 18, backgroundColor: '#7F1D1D', alignItems: 'center', justifyContent: 'center', zIndex: 5 }}><Ionicons name="trash-outline" size={18} color="white" /></TouchableOpacity>}
              <View style={{ position: 'absolute', left: 14, bottom: 58 }}><Text style={{ color: '#F59E0B', fontSize: 11, fontWeight: '900', letterSpacing: 1 }}>{tr("KIEMELT")}</Text></View>
              <View style={{ position: 'absolute', left: 14, right: 14, bottom: 13 }}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: 'white', fontSize: 16, lineHeight: 20, fontWeight: '900' }}>{featured.title}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}><AvatarWithFrame size={24} uri={featured.avatar} name={featured.author} userId={featured.userId} verified={featured.kind === 'movie'} /><Text numberOfLines={1} style={{ color: '#FAFCFE', fontSize: 12.5, marginLeft: 7 }}>{featured.author}</Text><View style={{marginLeft:6,flexDirection:'row',alignItems:'center',gap:5}}><VerifiedBadge role={featured.authorRole} height={16}/><LevelBadge level={0} compact role={featured.authorRole}/><OwnerBadge role={featured.authorRole} height={16}/></View></View>
              </View>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', gap: 7, marginBottom: 12 }}>
              {tabs.map(item => {
                const selected = tab === item;
                return (
                  <TouchableOpacity key={item} onPress={() => setTab(item)} accessibilityRole="button" accessibilityState={{ selected }} activeOpacity={0.85} style={{ flex: 1 }}>
                    <LinearGradient colors={selected ? ['#F59E0B', '#F59E0B', '#F59E0B'] : ['rgba(15,23,42,0.92)', 'rgba(13,17,38,0.92)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ minHeight: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, shadowColor: selected ? '#F59E0B' : 'transparent', shadowOpacity: selected ? 0.45 : 0, shadowRadius: 14, elevation: selected ? 6 : 0 }}>
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: selected ? '#121212' : '#FAFCFE', fontSize: 13, fontWeight: '800' }}>{tr(item)}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
              {visible.map((item) => (
                <View key={item.id} style={{ width: '48.6%', marginBottom: 16 }}>
                  <TouchableOpacity onPress={() => open(item)} activeOpacity={0.94} accessibilityRole="button" accessibilityLabel={item.title} style={{ height: 108, borderRadius: 14, overflow: 'hidden', backgroundColor:C.panel2, borderWidth: 1, borderColor: 'rgba(157,77,221,0.35)' }}>
                    <Image source={item.image} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
                    <LinearGradient colors={['transparent', 'rgba(7,9,20,0.72)']} locations={[0.55, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
                    {(item.views !== null && item.views !== undefined) || (item.durationSeconds !== null && item.durationSeconds !== undefined) ? <Text style={{ position: 'absolute', left: 8, bottom: 7, color: '#FFFFFF', fontSize: 11, fontWeight: '800', textShadowColor: '#000', textShadowRadius: 4 }}>{[item.views !== null && item.views !== undefined ? '▶ ' + formatCount(item.views) : null, item.durationSeconds !== null && item.durationSeconds !== undefined ? formatDuration(item.durationSeconds) : null].filter(Boolean).join(' · ')}</Text> : !!item.likes && <Text style={{ position: 'absolute', left: 8, bottom: 7, color: '#FFFFFF', fontSize: 11, fontWeight: '800', textShadowColor: '#000', textShadowRadius: 4 }}>♥ {formatCount(item.likes)}</Text>}
                    {item.canEdit && <TouchableOpacity onPress={() => router.push({ pathname: '/video-edit', params: item.kind === 'movie' ? { movieIndex: String(item.movieIndex ?? 0) } : { postId: item.id } } as any)} accessibilityRole="button" accessibilityLabel={tr("Videó módosítása")} style={{ position: 'absolute', top: 7, right: 7, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(13,17,38,0.82)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="create-outline" size={15} color="white" /></TouchableOpacity>}
                    {isOwner && item.kind === 'post' && item.userId !== currentUserId && <TouchableOpacity onPress={() => ownerDeleteVideo(item.id, () => { setItems(current => current.filter(x => x.id !== item.id)); setAllItems(current => current.filter(x => x.id !== item.id)); })} accessibilityRole="button" accessibilityLabel={tr("OWNER videó törlése mindenkinél")} style={{ position: 'absolute', top: 7, left: 7, width: 30, height: 30, borderRadius: 15, backgroundColor: '#7F1D1D', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="trash-outline" size={15} color="white" /></TouchableOpacity>}
                  </TouchableOpacity>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={{ color: '#FAFCFE', fontSize: 13, fontWeight: '800', marginTop: 7 }}>{item.title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                    <Text numberOfLines={1} style={{ color: '#B9C2DC', fontSize: 11.5 }}>{item.author}</Text>
                    <View style={{ marginLeft: 5, flexDirection: 'row', alignItems: 'center', gap: 4 }}><VerifiedBadge role={item.authorRole} height={14}/><LevelBadge level={0} compact role={item.authorRole}/><OwnerBadge role={item.authorRole} height={14}/></View>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView></KeyboardSafeView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
