import {useAppTheme} from '@/lib/appTheme';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import React, { useCallback, useRef, useState } from 'react';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import { XpBar } from '@/components/XpBar';
import { SafeAreaView, View, Text, TouchableOpacity, Share, Alert, ActivityIndicator, Image, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router, useFocusEffect } from 'expo-router';
import { C } from '@/lib/theme';
import { BrandMark } from '@/components/Brand';
import { stageArtwork } from '@/components/PremiumArtwork';
import { supabase } from './supabase';
import { PrimaryNav } from '@/components/PrimaryNav';
import { vorqynePosters } from '@/components/VorqynePosters';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { displayAvatarUri } from '@/lib/avatarIdentity';
import { PullRefreshScrollView, usePullRefresh } from '@/components/PullRefresh';
import { loadOwnerVideoStates, type OwnerVideoState } from '@/lib/ownerVideos';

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

export default function Profile() {
 useAppTheme();
  const cached = profileSnapshotCache;
  const hasLoadedRef = useRef(Boolean(cached));
  const [myPosts, setMyPosts] = useState<Post[]>(cached?.myPosts ?? []);
  const [postsLoading, setPostsLoading] = useState(!cached);
  const [profileLoading, setProfileLoading] = useState(!cached);
  const [userId, setUserId] = useState<string | null>(cached?.userId ?? null);
  const [displayName, setDisplayName] = useState(cached?.displayName ?? 'VORQYNE-felhasználó');
  const [username, setUsername] = useState(cached?.username ?? '@felhasználó');
  const [bio, setBio] = useState(cached?.bio ?? 'Üdvözlünk a VORQYNE közösségében!');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(cached?.avatarUrl ?? null);
  const [role, setRole] = useState(cached?.role ?? 'member');
  const [followers, setFollowers] = useState(cached?.followers ?? '0');
  const [following, setFollowing] = useState(cached?.following ?? '0');
  const [likes, setLikes] = useState(cached?.likes ?? '0');
  const [frameId,setFrameId]=useState('');
  const [myXp,setMyXp]=useState(0);
  useFocusEffect(useCallback(()=>{AsyncStorage.getItem('@vorqyne/frame-selected').then(v=>setFrameId(v||''));},[]));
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
            setRole('member');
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
          setRole('member');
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
        if (alive && !hasLoadedRef.current) Alert.alert('Profil betöltése', error instanceof Error ? error.message : 'Nem sikerült betölteni a profilt.');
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
      Alert.alert('Megosztás', 'A megosztás most nem sikerült.');
    }
  }

  const showPosters = role === 'owner';
  const tabPosts: Post[] = activeTab === 'reposts' ? repostedPosts : activeTab === 'saved' ? savedPosts : activeTab === 'liked' ? likedPosts : activeTab === 'private' ? myPosts.filter(post => post.visibility === 'private') : myPosts;
  const visibleOwnerVideos = showPosters ? ownerVideoStates.filter(video => video.status === 'published' && (activeTab === 'uploads' || (activeTab === 'private' && video.visibility === 'private'))) : [];
  const gridWidth = Math.min(width, 520);
  const cell = Math.floor((gridWidth - 40) / 3);
  const tabs = [
    { key:'uploads', icon:'grid', label:'Feltöltött videók' },
    { key:'private', icon:'lock-closed-outline', label:'Privát videók' },
    { key:'reposts', icon:'repeat-outline', label:'Újraközlések' },
    { key:'saved', icon:'bookmark-outline', label:'Mentett videók' },
    { key:'liked', icon:'heart-outline', label:'Kedvelt videók' },
  ] as const;
  const emptyText = activeTab==='private' ? 'Nincs privát videód.' : activeTab==='reposts' ? 'Még nincs újraközlésed.' : activeTab==='saved' ? 'Még nincs mentett videód.' : activeTab==='liked' ? 'Még nincs kedvelt videód.' : 'A közzétett videóid itt jelennek majd meg.';

  const renderPost = (post: Post) => (
    <TouchableOpacity key={post.id} onPress={() => router.push({ pathname: '/profile-video', params: { postId: post.id } } as any)} activeOpacity={0.88} style={{ width: cell, height: Math.round(cell*1.34), backgroundColor: '#090816', overflow: 'hidden', borderRadius: 14 }}>
      {post.thumbnail_url ? <Image source={{ uri: post.thumbnail_url }} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : post.media_type === 'image' ? <Image source={{ uri: post.media_url }} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : (
        <LinearGradient colors={['#192D3E','#071B3D']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play-circle-outline" size={36} color="#F4E2B8" /></LinearGradient>
      )}
      {(activeTab === 'uploads' || activeTab === 'private') && <TouchableOpacity onPress={() => router.push({ pathname: '/video-edit', params: { postId: post.id } } as any)} accessibilityRole="button" accessibilityLabel="Videó módosítása" style={{ position: 'absolute', top: 7, right: 7, width: 30, height: 30, borderRadius: 15, backgroundColor: '#23272F', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="create-outline" size={16} color="white" /></TouchableOpacity>}
      <LinearGradient colors={['transparent', '#03040DEB']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 54, justifyContent: 'flex-end', padding: 7 }}>
        <Text numberOfLines={2} style={{ color:'white', fontWeight: '700', fontSize: 10 }}>{post.caption || 'VORQYNE-tartalom'}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor:C.bg }}><AuroraBackdrop />
      <PullRefreshScrollView refreshing={refreshing} onRefresh={onRefresh} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: 6, paddingBottom: 112, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <View style={{ width: gridWidth }}>
          {/* Fejléc: eredeti logó belül, mellette VORQYNE, jobbra értesítés + lenyitható menü */}
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 6 }}>
            <BrandMark size={46} />
            <Text style={{ color:C.white, fontSize: 19, fontWeight: '900', letterSpacing: 1.2, marginLeft: 8, flex: 1 }}>VORQYNE</Text>
            <TouchableOpacity onPress={() => router.push('/profile-menu')} accessibilityRole="button" accessibilityLabel="Profil menü" style={{ padding: 7 }}>
              <Ionicons name="menu-outline" size={28} color={C.white} />
            </TouchableOpacity>
          </View>

          <LinearGradient colors={[C.panel2,C.bg2,C.panel]} start={{x:0,y:0}} end={{x:1,y:1}} style={{ paddingTop: 14, paddingBottom: 22, paddingHorizontal: 20, overflow:'hidden' }}>
            <Image source={stageArtwork as any} resizeMode="cover" style={{position:'absolute',top:0,left:0,right:0,bottom:0,opacity:.28}}/>
            <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'transparent'}}/>
            <Text style={{color:'#CA9721',fontSize:9,fontWeight:'900',letterSpacing:3,textAlign:'center',marginBottom:12}}>CREATE · CONNECT · INSPIRE</Text>
            <View style={{ alignItems: 'center' }}>
              <View style={{width:208,height:208,alignItems:'center',justifyContent:'center',overflow:'visible'}}>
                <AvatarWithFrame size={116} uri={displayAvatarUri({ role, username, avatar_url: avatarUrl })} name={displayName} userId={userId} frameId={frameId} verified={role==='owner'}/>
              </View>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: C.white, fontSize: 26, fontWeight: '900', marginTop: 10, textAlign: 'center', paddingHorizontal: 8 }}>{profileLoading ? 'Profil betöltése…' : displayName}</Text>
              <View style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:5}}>
                <Text style={{ color:C.muted, fontSize: 15 }}>{username}</Text>
                <VerifiedBadge role={role} height={20}/><LevelBadge level={0} compact role={role}/><OwnerBadge role={role} height={20}/>
              </View>
              <Text style={{ color: C.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 10, maxWidth: 320 }}>{bio}</Text>
            </View>
          </LinearGradient>

          <View style={{ flexDirection: 'row', marginHorizontal: 16, marginTop: 16, paddingVertical: 6 }}>
            {[
              { value: following, label: 'Követés', color:C.white },
              { value: followers, label: 'Követő', color:C.white },
              { value: likes, label: 'Lájk', color:C.white },
            ].map(item => (
              <View key={item.label} style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ color: item.color, fontSize: 22, fontWeight: '900' }}>{item.value}</Text>
                <Text style={{ color:C.muted, fontSize: 11, marginTop: 4 }}>{item.label}</Text>
              </View>
            ))}
          </View>

          {!!userId && <XpBar xp={myXp} ownProfile role={role} />}
          <View style={{flexDirection:'row',gap:8,marginHorizontal:16,marginTop:14}}>
            <TouchableOpacity onPress={() => userId ? router.push('/profile-edit') : router.push('/login')} activeOpacity={0.85} style={{flex:1.35,borderRadius:16,overflow:'hidden',shadowColor:'#3D83C1',shadowOpacity:0.45,shadowRadius:14,elevation:6}}>
              <LinearGradient colors={['#3A414D','#23272F','#12161D']} start={{x:0,y:0}} end={{x:1,y:1}} style={{minHeight:46,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:6,gap:5}}>
                <View pointerEvents="none" style={{position:'absolute',top:0,left:10,right:10,height:1,backgroundColor:'rgba(255,255,255,0.55)'}}/>
                <Ionicons name="create-outline" size={16} color="white" />
                <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'white',fontWeight:'900',fontSize:12}}>{userId ? 'Profil szerkesztése' : 'BEJELENTKEZÉS'}</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={shareProfile} activeOpacity={0.85} style={{flex:1,minHeight:46,borderRadius:16,overflow:'hidden',shadowColor:'#000000',shadowOpacity:0.35,shadowRadius:10,elevation:4}}>
              <LinearGradient colors={[C.panel2,C.panel]} start={{x:0,y:0}} end={{x:0,y:1}} style={{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:4,gap:5}}>
                <View pointerEvents="none" style={{position:'absolute',top:0,left:10,right:10,height:1,backgroundColor:'rgba(255,255,255,0.28)'}}/>
                <Ionicons name="share-social-outline" size={16} color={C.white} />
                <Text numberOfLines={1} adjustsFontSizeToFit style={{color:C.white,fontSize:12,fontWeight:'900'}}>Megosztás</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={()=>router.push('/private-messages')} activeOpacity={0.85} style={{flex:1,minHeight:46,borderRadius:16,overflow:'hidden',shadowColor:'#000000',shadowOpacity:0.35,shadowRadius:10,elevation:4}}>
              <LinearGradient colors={[C.panel2,C.panel]} start={{x:0,y:0}} end={{x:0,y:1}} style={{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:4,gap:5}}>
                <View pointerEvents="none" style={{position:'absolute',top:0,left:10,right:10,height:1,backgroundColor:'rgba(255,255,255,0.28)'}}/>
                <Ionicons name="chatbubble" size={15} color="#CA9721" />
                <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'#CA9721',fontSize:12,fontWeight:'900'}}>Üzenetek</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Fülek */}
          <View style={{flexDirection:'row',marginTop:16,paddingHorizontal:10}}>
            <LinearGradient pointerEvents="none" colors={[C.nav2,C.nav]} start={{x:0,y:0}} end={{x:0,y:1}} style={{position:'absolute',top:0,bottom:0,left:10,right:10,borderRadius:18,shadowColor:'#000000',shadowOpacity:0.35,shadowRadius:10,elevation:3}}/>
            <View pointerEvents="none" style={{position:'absolute',top:0,left:24,right:24,height:1,backgroundColor:'rgba(255,255,255,0.25)'}}/>
            {tabs.map(tab=>{ const selected=activeTab===tab.key; return (
              <TouchableOpacity key={tab.key} onPress={()=>setActiveTab(tab.key)} accessibilityRole="button" accessibilityLabel={tab.label} accessibilityState={{selected}} style={{flex:1,alignItems:'center',justifyContent:'center',paddingVertical:9,borderRadius:16}}>
                {selected && <LinearGradient pointerEvents="none" colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x:0,y:0}} end={{x:1,y:1}} style={{position:'absolute',top:3,bottom:3,left:3,right:3,borderRadius:14,shadowColor:'#000000',shadowOpacity:0.45,shadowRadius:9,elevation:4}}/>}
                <Ionicons name={tab.icon as any} size={23} color={selected?'#1A1405':C.muted} />
              </TouchableOpacity>);})}
          </View>

          {/* Feltöltött videók rács — alatta semmi */}
          {postsLoading ? <ActivityIndicator color="#CA9721" style={{ margin: 24 }} /> : (
            <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:8,paddingHorizontal:12}}>
              {visibleOwnerVideos.map(video=>(
                <TouchableOpacity key={video.id} onPress={()=>router.push({pathname:'/profile-video',params:{movieIndex:String(video.index)}} as any)} activeOpacity={0.88} accessibilityRole="button" accessibilityLabel={video.title + ' · ' + video.author} style={{width:cell,height:Math.round(cell*1.34),overflow:'hidden',backgroundColor:'#090816',borderRadius:14}}>
                  <Image source={video.thumbnailUrl ? { uri: video.thumbnailUrl } : vorqynePosters[video.index] as any} style={{width:'100%',height:'100%'}} resizeMode="cover"/>{video.canEdit && <TouchableOpacity onPress={()=>router.push({pathname:'/video-edit',params:{movieIndex:String(video.index)}} as any)} accessibilityRole="button" accessibilityLabel="Videó módosítása" style={{position:'absolute',top:7,right:7,width:30,height:30,borderRadius:15,backgroundColor:'#23272F',alignItems:'center',justifyContent:'center'}}><Ionicons name="create-outline" size={16} color="white"/></TouchableOpacity>}
                  <LinearGradient colors={['transparent','#03040DEB']} style={{position:'absolute',left:0,right:0,bottom:0,height:54,justifyContent:'flex-end',padding:7}}>
                    <Text numberOfLines={2} style={{color:'white',fontWeight:'700',fontSize:10}}>{video.title}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              ))}
              {tabPosts.map(renderPost)}
              {activeTab==='private' && tabPosts.length===0 && visibleOwnerVideos.length===0 && <View style={{width:'100%',padding:22,alignItems:'center'}}><Ionicons name="lock-closed-outline" size={26} color="#B9AEC8"/><Text style={{color:C.muted,fontSize:12,marginTop:8}}>{emptyText}</Text></View>}
              {activeTab!=='private' && tabPosts.length===0 && visibleOwnerVideos.length===0 && <View style={{width:'100%',padding:22,alignItems:'center'}}><Text style={{color:C.muted,fontSize:12,textAlign:'center'}}>{emptyText}</Text></View>}
            </View>
          )}
        </View>
      </PullRefreshScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
