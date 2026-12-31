import {useAppTheme} from '@/lib/appTheme';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import React, { useCallback, useRef, useState } from 'react';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import { XpBar } from '@/components/XpBar';
import { SafeAreaView, View, Text, TouchableOpacity, Share, Alert, ActivityIndicator, Image, useWindowDimensions, Platform, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router, useFocusEffect } from 'expo-router';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark, CoinMark } from '@/components/Brand';
import { supabase } from './supabase';
import { PrimaryNav } from '@/components/PrimaryNav';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scrollBottomPadding } from '@/lib/tokens';
import { vorqynePosters } from '@/components/VorqynePosters';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { displayAvatarUri } from '@/lib/avatarIdentity';
import { PullRefreshScrollView, usePullRefresh } from '@/components/PullRefresh';
import { loadOwnerVideoStates, type OwnerVideoState } from '@/lib/ownerVideos';
import { useT, useTr} from '@/lib/i18n/translations';

type Post = { id: string; caption: string; media_type: string; media_url: string; visibility?: string; thumbnail_url?: string | null; external_key?: string | null };

type ProfileSnapshot = {
  userId: string | null;
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string | null;
  role: string;
  followers: string;
  following: string;
  likes: string;
  unreadNotifications: number;
  myPosts: Post[];
  repostedPosts: Post[];
  savedPosts: Post[];
  likedPosts: Post[];
  ownerVideoStates: OwnerVideoState[];
};

// Modul-szintű cache: képernyő újramountolásakor is a legutóbb betöltött
// saját profil látszik, placeholder/spinner csak legelső betöltéskor van.
let profileSnapshotCache: ProfileSnapshot | null = null;

export default function Profile() { const insets=useSafeAreaInsets();
 useAppTheme();
 const t=useT(); const tr=useTr();
  const cached = profileSnapshotCache;
  const hasLoadedRef = useRef(Boolean(cached));
  const [myPosts, setMyPosts] = useState<Post[]>(cached?.myPosts ?? []);
  const [postsLoading, setPostsLoading] = useState(!cached);
  const [profileLoading, setProfileLoading] = useState(!cached);
  const [userId, setUserId] = useState<string | null>(cached?.userId ?? null);
  const [displayName, setDisplayName] = useState(cached?.displayName ?? tr("VORQYNE-felhasználó"));
  const [username, setUsername] = useState(cached?.username ?? '@felhasználó');
  const [bio, setBio] = useState(cached?.bio ?? tr("Üdvözlünk a VORQYNE közösségében!"));
  const [avatarUrl, setAvatarUrl] = useState<string | null>(cached?.avatarUrl ?? null);
  const [role, setRole] = useState<string | null>(cached?.role ?? null);
  const [followers, setFollowers] = useState(cached?.followers ?? '0');
  const [following, setFollowing] = useState(cached?.following ?? '0');
  const [likes, setLikes] = useState(cached?.likes ?? '0');
  const [myXp,setMyXp]=useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(cached?.unreadNotifications ?? 0);
  const [activeTab, setActiveTab] = useState<'uploads'|'private'|'reposts'|'saved'|'liked'>('uploads');
  const [repostedPosts, setRepostedPosts] = useState<Post[]>(cached?.repostedPosts ?? []);
  const [savedPosts, setSavedPosts] = useState<Post[]>(cached?.savedPosts ?? []);
  const [likedPosts, setLikedPosts] = useState<Post[]>(cached?.likedPosts ?? []);
  const [ownerVideoStates, setOwnerVideoStates] = useState<OwnerVideoState[]>(cached?.ownerVideoStates ?? []);
  const { width } = useWindowDimensions();

  const loadProfile = useCallback(async () => {
    const alive = true;
    // Frissítés alatt a meglévő saját adat marad látható minden
    // felhasználónál; placeholder/spinner csak első betöltéskor.
    if (!hasLoadedRef.current) {
      setProfileLoading(true);
      setPostsLoading(true);
    }
    await (async () => {
      try {
        const { data: auth, error: authError } = await supabase.auth.getSession();
        if (authError) throw authError;
        const user = auth.session?.user;
        if (!user) {
          if (alive) {
            profileSnapshotCache = null;
            hasLoadedRef.current = true;
            setOwnerVideoStates([]);
            setUserId(null);
            setDisplayName('Vendég');
            setUsername('@vendég');
            setBio('Jelentkezz be, hogy megjelenjen a saját profilod.');
            setAvatarUrl(null);
            setRole(null);
            setMyPosts([]);
            setFollowers('0');
            setFollowing('0');
            setLikes('0');
            setUnreadNotifications(0);
            setRepostedPosts([]); setSavedPosts([]); setLikedPosts([]);
          }
          return;
        }

        // Fiókváltáskor az előző felhasználó cache-e nem maradhat látható.
        if (profileSnapshotCache && profileSnapshotCache.userId !== user.id) {
          profileSnapshotCache = null;
          hasLoadedRef.current = false;
          setProfileLoading(true);
          setPostsLoading(true);
          setMyPosts([]); setRepostedPosts([]); setSavedPosts([]); setLikedPosts([]);
          setOwnerVideoStates([]);
          setDisplayName('VORQYNE-felhasználó');
          setUsername('@felhasználó');
          setAvatarUrl(null);
          setRole(null);
          setFollowers('0'); setFollowing('0'); setLikes('0');
          setUnreadNotifications(0);
        }
        if (alive) setUserId(user.id);
        const [
          { data: profile, error: profileError },
          { data: posts, error: postsError },
          { count: followerCount },
          { count: followingCount },
          { count: unreadCount },
          { data: reposts },
          { data: bookmarks },
          { data: liked },
        ] = await Promise.all([
          supabase.from('profiles').select('username,display_name,avatar_url,bio,role').eq('id', user.id).maybeSingle(),
          supabase.from('posts').select('*').eq('user_id', user.id).eq('status', 'published').order('created_at', { ascending: false }),
          supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', user.id),
          supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', user.id),
          supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('recipient_id', user.id).is('read_at', null),
          supabase.from('post_reposts').select('post_id,posts(id,caption,media_type,media_url)').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('post_bookmarks').select('post_id,posts(id,caption,media_type,media_url)').eq('user_id', user.id),
          supabase.from('post_likes').select('post_id,posts(id,caption,media_type,media_url)').eq('user_id', user.id),
        ]);
        if (profileError) throw profileError;
        if (postsError) throw postsError;

        try{const {data:lvl}=await supabase.from('user_levels').select('xp').eq('user_id',user.id).maybeSingle(); if(alive) setMyXp(Number(lvl?.xp)||0);}catch{}
        const resolvedPosts = ((posts ?? []) as Post[]).filter(post => !String(post.external_key || '').startsWith('movie-'));
        const ownerState = await loadOwnerVideoStates(supabase, user.id);
        if (alive) setOwnerVideoStates(ownerState.videos);
        let totalLikes = 0;
        if (resolvedPosts.length) {
          const { count } = await supabase.from('post_likes').select('*', { count: 'exact', head: true }).in('post_id', resolvedPosts.map(post => post.id));
          totalLikes = count ?? 0;
        }
        if (!alive) return;
        const fallbackName = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'VORQYNE-felhasználó';
        const joined = (rows:any) => ((rows ?? []) as any[]).map(r=>Array.isArray(r.posts)?r.posts[0]:r.posts).filter(Boolean) as Post[];
        const snapshot: ProfileSnapshot = {
          userId: user.id,
          displayName: profile?.display_name || fallbackName,
          username: formatProfileHandle(profile),
          bio: profile?.bio || user.user_metadata?.bio || 'Oszd meg a történeteidet a VORQYNE közösségével.',
          avatarUrl: profile?.avatar_url || null,
          role: profile?.role || 'member',
          followers: String(followerCount ?? 0),
          following: String(followingCount ?? 0),
          likes: String(totalLikes),
          unreadNotifications: unreadCount ?? 0,
          myPosts: resolvedPosts,
          repostedPosts: joined(reposts),
          savedPosts: joined(bookmarks),
          likedPosts: joined(liked),
          ownerVideoStates: ownerState.videos,
        };
        profileSnapshotCache = snapshot;
        hasLoadedRef.current = true;
        setDisplayName(snapshot.displayName);
        setUsername(snapshot.username);
        setBio(snapshot.bio);
        setAvatarUrl(snapshot.avatarUrl);
        setRole(snapshot.role);
        setMyPosts(snapshot.myPosts);
        setRepostedPosts(snapshot.repostedPosts); setSavedPosts(snapshot.savedPosts); setLikedPosts(snapshot.likedPosts);
        setFollowers(snapshot.followers);
        setFollowing(snapshot.following);
        setLikes(snapshot.likes);
        setUnreadNotifications(snapshot.unreadNotifications);
      } catch (error) {
        // Frissítési hibánál a meglévő adat marad, nem villan placeholder.
        if (alive && !hasLoadedRef.current) Alert.alert('Profil betöltése', error instanceof Error ? error.message : tr("Nem sikerült betölteni a profilt."));
      } finally {
        if (alive) {
          setPostsLoading(false);
          setProfileLoading(false);
        }
      }
    })();
  }, []);
  useFocusEffect(useCallback(() => { void loadProfile(); }, [loadProfile]));
  const { refreshing, onRefresh } = usePullRefresh(loadProfile);

  useFocusEffect(useCallback(() => {
    if (!userId) return;
    const channel = supabase.channel('profile-notifications-' + userId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'recipient_id=eq.' + userId }, payload => {
        const notice = payload.new as { read_at?: string | null };
        if (!notice.read_at) setUnreadNotifications(count => count + 1);
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [userId]));

  async function shareProfile() {
    try {
      await Share.share({ message: 'Csatlakozz hozzám a VORQYNE-on: ' + username });
    } catch {
      Alert.alert('Megosztás', tr("A megosztás most nem sikerült."));
    }
  }

  const displayBio = bio.replace(/\s+([.!?])/g, '$1').replace(/([.!?])([A-ZÁÉÍÓÖŐÚÜŰ])/g, '$1 $2');
  const showPosters = role === 'owner';
  const tabPosts: Post[] = activeTab === 'reposts' ? repostedPosts : activeTab === 'saved' ? savedPosts : activeTab === 'liked' ? likedPosts : activeTab === 'private' ? myPosts.filter(post => post.visibility === 'private') : myPosts;
  const visibleOwnerVideos = showPosters ? ownerVideoStates.filter(video => video.status === 'published' && (activeTab === 'uploads' || (activeTab === 'private' && video.visibility === 'private'))) : [];
  const gridWidth = Math.min(width, 520);
  const cell = Math.floor((gridWidth - 40) / 2);
  const tabs = [
    { key:'uploads', icon:'grid', label:'Feltöltött videók' },
    { key:'private', icon:'lock-closed-outline', label:'Privát videók' },
    { key:'reposts', icon:'time-outline', label:'Újraközlések' },
    { key:'saved', icon:'bookmark-outline', label:t('saved') },
    { key:'liked', icon:'heart-outline', label:t('likes') },
  ] as const;
  const emptyText = activeTab==='private' ? tr("Nincs privát videód.") : activeTab==='reposts' ? tr("Még nincs újraközlésed.") : activeTab==='saved' ? tr("Még nincs mentett videód.") : activeTab==='liked' ? tr("Még nincs kedvelt videód.") : tr("A közzétett videóid itt jelennek majd meg.");

  const renderPost = (post: Post) => (
    <TouchableOpacity key={post.id} onPress={() => router.push({ pathname: '/profile-video', params: { postId: post.id } } as any)} activeOpacity={0.88} style={{ width: cell, height: Math.round(cell*0.92), backgroundColor: '#090816', overflow: 'hidden', borderRadius: 14 }}>
      {post.thumbnail_url ? <Image source={{ uri: post.thumbnail_url }} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : post.media_type === 'image' ? <Image source={{ uri: post.media_url }} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : (
        <LinearGradient colors={['#16213D','#0D1326']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play-circle-outline" size={36} color="#F4E2B8" /></LinearGradient>
      )}
      {(activeTab === 'uploads' || activeTab === 'private') && <TouchableOpacity onPress={() => router.push({ pathname: '/video-edit', params: { postId: post.id } } as any)} accessibilityRole="button" accessibilityLabel={tr("Videó módosítása")} style={{ position: 'absolute', top: 7, right: 7, width: 30, height: 30, borderRadius: 15, backgroundColor: '#0D1326', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="create-outline" size={16} color="white" /></TouchableOpacity>}
      <LinearGradient colors={['transparent', '#03040DEB']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 54, justifyContent: 'flex-end', padding: 7 }}>
        <Text numberOfLines={2} style={{ color:'white', fontWeight: '700', fontSize: 10 }}>{post.caption || 'VORQYNE-tartalom'}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor:C.bg }}><AuroraBackdrop />
      <PullRefreshScrollView refreshing={refreshing} onRefresh={onRefresh} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 8, paddingBottom: scrollBottomPadding(insets.bottom), alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <View style={{ width: gridWidth }}>
          {/* Fejléc: eredeti logó belül, mellette VORQYNE, jobbra értesítés + lenyitható menü */}
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 6 }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}><BrandMark size={28} /><Wordmark compact /></View>
            <TouchableOpacity onPress={() => router.push('/notification-center' as any)} accessibilityRole="button" accessibilityLabel={tr("Értesítések")} style={{ padding: 7 }}>
              <Ionicons name="notifications-outline" size={25} color={C.white} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/profile-menu')} accessibilityRole="button" accessibilityLabel={tr("Profil menü")} style={{ padding: 7 }}>
              <Ionicons name="menu-outline" size={27} color={C.white} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/wallet' as any)} accessibilityRole="button" accessibilityLabel={tr("COIN egyenleg")} style={{ padding: 4 }}>
              <CoinMark size={30} />
            </TouchableOpacity>
          </View>

          <LinearGradient colors={[C.panel2,C.bg2,C.panel]} start={{x:0,y:0}} end={{x:1,y:1}} style={{ paddingTop: 18, paddingBottom: 8, paddingHorizontal: 20, overflow:'visible' }}>
            <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'transparent'}}/>
            <View style={{ alignItems: 'center' }}>
              <LinearGradient colors={['#EC4899', '#9D4EDD', '#22D3EE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 148, height: 148, borderRadius: 74, alignItems: 'center', justifyContent: 'center', shadowColor: '#9D4EDD', shadowOpacity: 0.65, shadowRadius: 22, elevation: 12 }}>
                <View style={{ width: 142, height: 142, borderRadius: 71, backgroundColor: '#070B19', alignItems: 'center', justifyContent: 'center' }}>
                  <AvatarWithFrame size={84} uri={displayAvatarUri({ role, username, avatar_url: avatarUrl })} name={displayName} userId={userId} verified={role==='owner'} verifiedBadgeSize={38} verifiedBadgeOffset={30}/>
                </View>
              </LinearGradient>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: C.white, fontSize: 27, fontWeight: '900', marginTop: 14, textAlign: 'center', paddingHorizontal: 8 }}>{profileLoading ? tr("Profil betöltése…") : displayName}</Text>
              {!profileLoading && <View style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:5}}>
                <Text style={{ color:C.muted, fontSize: 15 }}>{username}</Text>
                <VerifiedBadge role={role} height={20}/><LevelBadge level={0} compact role={role}/><OwnerBadge role={role} height={20}/>
              </View>}
              {!profileLoading && <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FAFCFE', fontSize: 12.5, lineHeight: 18, textAlign: 'center', marginTop: 10, maxWidth: 360 }}>{displayBio}</Text>}
            </View>
          </LinearGradient>

          <View style={{ flexDirection: 'row', marginHorizontal: 28, marginTop: 14, paddingVertical: 6 }}>
            {[
              { value: profileLoading ? '–' : following, label: t('followingCount'), color:C.white },
              { value: profileLoading ? '–' : followers, label: t('followers'), color:C.white },
              { value: profileLoading ? '–' : likes, label: t('likes'), color:C.white },
            ].map((item, idx) => (
              <View key={item.label} style={{ flex: 1, alignItems: 'center', borderLeftWidth: idx ? 1 : 0, borderLeftColor: 'rgba(185,194,220,0.28)' }}>
                <Text style={{ color: item.color, fontSize: 22, fontWeight: '900' }}>{item.value}</Text>
                <Text style={{ color:C.muted, fontSize: 11, marginTop: 4 }}>{item.label}</Text>
              </View>
            ))}
          </View>

          <View style={{flexDirection:'row',gap:8,marginHorizontal:16,marginTop:14}}>
            <TouchableOpacity onPress={() => userId ? router.push('/profile-edit') : router.push('/login')} activeOpacity={0.85} style={{flex:1.35,borderRadius:12,overflow:'hidden',shadowColor:'#3D83C1',shadowOpacity:0.45,shadowRadius:14,elevation:6}}>
              <LinearGradient colors={['#F59E0B','#F59E0B','#F59E0B']} start={{x:0,y:0}} end={{x:1,y:1}} style={{minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:6,gap:5}}>
                <View pointerEvents="none" style={{position:'absolute',top:0,left:10,right:10,height:1,backgroundColor:'rgba(255,255,255,0.55)'}}/>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'#121212',fontWeight:'800',fontSize:13}}>{userId ? t('profileEdit') : t('login')}</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={shareProfile} activeOpacity={0.85} style={{flex:1,minHeight:48,borderRadius:12,overflow:'hidden',shadowColor:'#000000',shadowOpacity:0.35,shadowRadius:10,elevation:4}}>
              <LinearGradient colors={[C.panel2,C.panel]} start={{x:0,y:0}} end={{x:0,y:1}} style={{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:4,gap:5}}>
                <View pointerEvents="none" style={{position:'absolute',top:0,left:10,right:10,height:1,backgroundColor:'rgba(255,255,255,0.28)'}}/>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'#FAFCFE',fontSize:13,fontWeight:'800'}}>{t('share')}</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={()=>router.push('/private-messages')} activeOpacity={0.85} style={{flex:1,minHeight:48,borderRadius:12,overflow:'hidden',shadowColor:'#000000',shadowOpacity:0.35,shadowRadius:10,elevation:4}}>
              <LinearGradient colors={[C.panel2,C.panel]} start={{x:0,y:0}} end={{x:0,y:1}} style={{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:4,gap:5}}>
                <View pointerEvents="none" style={{position:'absolute',top:0,left:10,right:10,height:1,backgroundColor:'rgba(255,255,255,0.28)'}}/>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'#FAFCFE',fontSize:13,fontWeight:'800'}}>{t('messages')}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {!!userId && (
            <TouchableOpacity onPress={() => router.push({ pathname: '/profile-qr', params: { userId, username, avatarUrl: displayAvatarUri({ role, username, avatar_url: avatarUrl }) || '', owner: role === 'owner' ? '1' : '' } } as any)} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={tr('QR-profilom')} style={{marginHorizontal:16,marginTop:8,minHeight:48,borderRadius:12,overflow:'hidden',shadowColor:'#000000',shadowOpacity:0.35,shadowRadius:10,elevation:4}}>
              <LinearGradient colors={[C.panel2,C.panel]} start={{x:0,y:0}} end={{x:0,y:1}} style={{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:12,gap:7}}>
                <View pointerEvents="none" style={{position:'absolute',top:0,left:10,right:10,height:1,backgroundColor:'rgba(255,255,255,0.28)'}}/>
                <Ionicons name="qr-code-outline" size={19} color="#F59E0B" />
                <Text style={{color:'#FAFCFE',fontSize:13,fontWeight:'800'}}>{tr('QR-profilom')}</Text>
                <Ionicons name="chevron-forward" size={16} color={C.muted} />
              </LinearGradient>
            </TouchableOpacity>
          )}

          {!!userId && !profileLoading && <XpBar xp={myXp} ownProfile role={role} />}

          {/* Fülek */}
          <View style={{flexDirection:'row',marginTop:16,paddingHorizontal:10}}>
<View pointerEvents="none" style={{position:'absolute',bottom:0,left:10,right:10,height:1,backgroundColor:'rgba(157,77,221,0.35)'}} />
            {tabs.map(tab=>{ const selected=activeTab===tab.key; return (
              <TouchableOpacity key={tab.key} onPress={()=>setActiveTab(tab.key)} accessibilityRole="button" accessibilityLabel={tab.label} accessibilityState={{selected}} style={{flex:1,alignItems:'center',justifyContent:'center',paddingVertical:9,borderRadius:16}}>
                {selected && <View pointerEvents="none" style={{position:'absolute',bottom:0,left:14,right:14,height:2,borderRadius:2,backgroundColor:'#F59E0B'}} />}
                <Ionicons name={tab.icon as any} size={23} color={selected?'#F59E0B':'#B9C2DC'} />
              </TouchableOpacity>);})}
          </View>

          {/* Feltöltött videók rács — alatta semmi */}
          {postsLoading ? <ActivityIndicator color="#F59E0B" style={{ margin: 24 }} /> : (
            <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:8,paddingHorizontal:12}}>
              {visibleOwnerVideos.map(video=>(
                <TouchableOpacity key={video.id} onPress={()=>router.push({pathname:'/profile-video',params:{movieIndex:String(video.index)}} as any)} activeOpacity={0.88} accessibilityRole="button" accessibilityLabel={video.title + ' · ' + video.author} style={{width:cell,height:Math.round(cell*0.92),overflow:'hidden',backgroundColor:'#090816',borderRadius:14,borderWidth:1,borderColor:'rgba(157,77,221,0.35)'}}>
                  <Image source={video.thumbnailUrl ? { uri: video.thumbnailUrl } : vorqynePosters[video.index] as any} style={{width:'100%',height:'100%'}} resizeMode="cover"/>{video.canEdit && <TouchableOpacity onPress={()=>router.push({pathname:'/video-edit',params:{movieIndex:String(video.index)}} as any)} accessibilityRole="button" accessibilityLabel={tr("Videó módosítása")} style={{position:'absolute',top:7,right:7,width:30,height:30,borderRadius:15,backgroundColor:'#0D1326',alignItems:'center',justifyContent:'center'}}><Ionicons name="create-outline" size={16} color="white"/></TouchableOpacity>}
                  <LinearGradient colors={['transparent','#03040DEB']} style={{position:'absolute',left:0,right:0,bottom:0,height:54,justifyContent:'flex-end',padding:7}}>
                    <Text numberOfLines={2} style={{color:'white',fontWeight:'700',fontSize:10}}>{video.title}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              ))}
              {tabPosts.map(renderPost)}
              {activeTab==='private' && tabPosts.length===0 && visibleOwnerVideos.length===0 && <View style={{width:'100%',padding:22,alignItems:'center'}}><Ionicons name="lock-closed-outline" size={26} color="#B9C2DC"/><Text style={{color:C.muted,fontSize:12,marginTop:8}}>{emptyText}</Text></View>}
              {activeTab!=='private' && tabPosts.length===0 && visibleOwnerVideos.length===0 && <View style={{width:'100%',padding:22,alignItems:'center'}}><Text style={{color:C.muted,fontSize:12,textAlign:'center'}}>{emptyText}</Text></View>}
            </View>
          )}
        </View>
      </PullRefreshScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
