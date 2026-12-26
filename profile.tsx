import React, { useCallback, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, Share, Alert, ActivityIndicator, Image, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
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
  const [likes, setLikes] = useState('0');
  const [frameId,setFrameId]=useState('');
  useFocusEffect(useCallback(()=>{AsyncStorage.getItem('@vorqyne/frame-selected').then(v=>setFrameId(v||''));},[]));
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [activeTab, setActiveTab] = useState<'uploads'|'private'|'reposts'|'saved'|'liked'>('uploads');
  const [repostedPosts, setRepostedPosts] = useState<Post[]>([]);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [likedPosts, setLikedPosts] = useState<Post[]>([]);
  const [ownerVideoStates, setOwnerVideoStates] = useState<OwnerVideoState[]>([]);
  const { width } = useWindowDimensions();

  const loadProfile = useCallback(async () => {
    const alive = true;
    setProfileLoading(true);
    setPostsLoading(true);
    await (async () => {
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
        const resolvedUsername = profile?.username || user.user_metadata?.username || user.email?.split('@')[0] || 'felhasználó';
        setDisplayName(profile?.display_name || fallbackName);
        setUsername('@' + String(resolvedUsername).replace(/^@/, ''));
        setBio(profile?.bio || user.user_metadata?.bio || 'Oszd meg a történeteidet a VORQYNE közösségével.');
        setAvatarUrl(profile?.avatar_url || null);
        setRole(profile?.role || 'member');
        setMyPosts(resolvedPosts);
        const joined = (rows:any) => ((rows ?? []) as any[]).map(r=>Array.isArray(r.posts)?r.posts[0]:r.posts).filter(Boolean) as Post[];
        setRepostedPosts(joined(reposts)); setSavedPosts(joined(bookmarks)); setLikedPosts(joined(liked));
        setFollowers(String(followerCount ?? 0));
        setFollowing(String(followingCount ?? 0));
        setLikes(String(totalLikes));
        setUnreadNotifications(unreadCount ?? 0);
      } catch (error) {
        if (alive) Alert.alert('Profil betöltése', error instanceof Error ? error.message : 'Nem sikerült betölteni a profilt.');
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

  const showPosters = role === 'owner' || username === '@nagyakos';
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
        <LinearGradient colors={['#3B0A4D','#071B3D']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play-circle-outline" size={36} color="#F5B7F0" /></LinearGradient>
      )}
      {(activeTab === 'uploads' || activeTab === 'private') && <TouchableOpacity onPress={() => router.push({ pathname: '/video-edit', params: { postId: post.id } } as any)} accessibilityRole="button" accessibilityLabel="Videó módosítása" style={{ position: 'absolute', top: 7, right: 7, width: 30, height: 30, borderRadius: 15, backgroundColor: '#7C3AED', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="create-outline" size={16} color="white" /></TouchableOpacity>}
      <LinearGradient colors={['transparent', '#03040DEB']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 54, justifyContent: 'flex-end', padding: 7 }}>
        <Text numberOfLines={2} style={{ color: 'white', fontWeight: '700', fontSize: 10 }}>{post.caption || 'VORQYNE-tartalom'}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#05040D' }}>
      <PullRefreshScrollView refreshing={refreshing} onRefresh={onRefresh} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: 6, paddingBottom: 112, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <View style={{ width: gridWidth }}>
          {/* Fejléc: eredeti logó belül, mellette VORQYNE, jobbra értesítés + lenyitható menü */}
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 6 }}>
            <BrandMark size={46} />
            <Text style={{ color: 'white', fontSize: 19, fontWeight: '900', letterSpacing: 1.2, marginLeft: 8, flex: 1 }}>VORQYNE</Text>
            <TouchableOpacity onPress={() => router.push('/profile-menu')} accessibilityRole="button" accessibilityLabel="Profil menü" style={{ padding: 7 }}>
              <Ionicons name="menu-outline" size={28} color="white" />
            </TouchableOpacity>
          </View>

          <LinearGradient colors={['#3B0A4D','#120A2E','#071B3D']} start={{x:0,y:0}} end={{x:1,y:1}} style={{ paddingTop: 14, paddingBottom: 22, paddingHorizontal: 20, overflow:'hidden' }}>
            <Image source={stageArtwork as any} resizeMode="cover" style={{position:'absolute',top:0,left:0,right:0,bottom:0,opacity:.28}}/>
            <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#05040DAA'}}/>
            <Text style={{color:'#FF7AD9',fontSize:9,fontWeight:'900',letterSpacing:3,textAlign:'center',marginBottom:12}}>CREATE · CONNECT · INSPIRE</Text>
            <View style={{ alignItems: 'center' }}>
              <View style={{width:150,height:150,alignItems:'center',justifyContent:'center'}}>
                <AvatarWithFrame size={116} uri={displayAvatarUri({ role, username, avatar_url: avatarUrl })} name={displayName} userId={userId} frameId={frameId}/>
                {userId && role === 'owner' && <View style={{ position: 'absolute', bottom: 18, right: 14, width: 28, height: 28, borderRadius: 14, backgroundColor: '#168CEB', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="checkmark" size={17} color="white" /></View>}
              </View>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: C.white, fontSize: 26, fontWeight: '900', marginTop: 10, textAlign: 'center', paddingHorizontal: 8 }}>{profileLoading ? 'Profil betöltése…' : displayName}</Text>
              <View style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:5}}>
                <Text style={{ color: '#C8BCD6', fontSize: 15 }}>{username}</Text>
                {(role === 'owner' || role === 'moderator') && <TouchableOpacity onPress={() => router.push('/moderation-log')} accessibilityRole="button" accessibilityLabel="Jogosultsági napló megnyitása"><LinearGradient colors={['#E82DBB','#8B3DFF','#2E7CF6']} start={{x:0,y:0}} end={{x:1,y:0}} style={{borderRadius:12,paddingHorizontal:10,paddingVertical:3,shadowColor:'#8B3DFF',shadowOpacity:0.45,shadowRadius:8,elevation:4}}><Text style={{ color: 'white', fontSize: 10, fontWeight: '900', letterSpacing: 1 }}>{role === 'owner' ? '♛ OWNER' : '🛡 MODERATOR'} · NAPLÓ</Text></LinearGradient></TouchableOpacity>}
              </View>
              <Text style={{ color: '#C4B9D2', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 10, maxWidth: 320 }}>{bio}</Text>
            </View>
          </LinearGradient>

          <View style={{ flexDirection: 'row', marginHorizontal: 16, marginTop: 16, paddingVertical: 6 }}>
            {[
              { value: following, label: 'Követés', color: 'white' },
              { value: followers, label: 'Követő', color: 'white' },
              { value: likes, label: 'Lájk', color: 'white' },
            ].map(item => (
              <View key={item.label} style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ color: item.color, fontSize: 22, fontWeight: '900' }}>{item.value}</Text>
                <Text style={{ color: '#B9AEC8', fontSize: 11, marginTop: 4 }}>{item.label}</Text>
              </View>
            ))}
          </View>

          <View style={{flexDirection:'row',gap:8,marginHorizontal:16,marginTop:14}}>
            <TouchableOpacity onPress={() => userId ? router.push('/profile-edit') : router.push('/login')} activeOpacity={0.85} style={{flex:1.35,borderRadius:16,overflow:'hidden',shadowColor:'#B527D7',shadowOpacity:0.45,shadowRadius:14,elevation:6}}>
              <LinearGradient colors={['#E82DBB','#8B3DFF','#2E7CF6']} start={{x:0,y:0}} end={{x:1,y:1}} style={{minHeight:46,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:6,gap:5}}>
                <View pointerEvents="none" style={{position:'absolute',top:0,left:10,right:10,height:1,backgroundColor:'rgba(255,255,255,0.55)'}}/>
                <Ionicons name="create-outline" size={16} color="white" />
                <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'white',fontWeight:'900',fontSize:12}}>{userId ? 'Profil szerkesztése' : 'BEJELENTKEZÉS'}</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={shareProfile} activeOpacity={0.85} style={{flex:1,minHeight:46,borderRadius:16,overflow:'hidden',shadowColor:'#000000',shadowOpacity:0.35,shadowRadius:10,elevation:4}}>
              <LinearGradient colors={['#241B3D','#14101F']} start={{x:0,y:0}} end={{x:0,y:1}} style={{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:4,gap:5}}>
                <View pointerEvents="none" style={{position:'absolute',top:0,left:10,right:10,height:1,backgroundColor:'rgba(255,255,255,0.28)'}}/>
                <Ionicons name="share-social-outline" size={16} color="white" />
                <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'white',fontSize:12,fontWeight:'900'}}>Megosztás</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={()=>router.push('/private-messages')} activeOpacity={0.85} style={{flex:1,minHeight:46,borderRadius:16,overflow:'hidden',shadowColor:'#000000',shadowOpacity:0.35,shadowRadius:10,elevation:4}}>
              <LinearGradient colors={['#2B1830','#17101F']} start={{x:0,y:0}} end={{x:0,y:1}} style={{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:4,gap:5}}>
                <View pointerEvents="none" style={{position:'absolute',top:0,left:10,right:10,height:1,backgroundColor:'rgba(255,255,255,0.28)'}}/>
                <Ionicons name="chatbubble" size={15} color="#FF5FA8" />
                <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'#FF7AB5',fontSize:12,fontWeight:'900'}}>Üzenetek</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Fülek */}
          <View style={{flexDirection:'row',marginTop:16,paddingHorizontal:10}}>
            <LinearGradient pointerEvents="none" colors={['#1E1832','#100D1C']} start={{x:0,y:0}} end={{x:0,y:1}} style={{position:'absolute',top:0,bottom:0,left:10,right:10,borderRadius:18,shadowColor:'#000000',shadowOpacity:0.35,shadowRadius:10,elevation:3}}/>
            <View pointerEvents="none" style={{position:'absolute',top:0,left:24,right:24,height:1,backgroundColor:'rgba(255,255,255,0.25)'}}/>
            {tabs.map(tab=>{ const selected=activeTab===tab.key; return (
              <TouchableOpacity key={tab.key} onPress={()=>setActiveTab(tab.key)} accessibilityRole="button" accessibilityLabel={tab.label} accessibilityState={{selected}} style={{flex:1,alignItems:'center',justifyContent:'center',paddingVertical:9,borderRadius:16}}>
                {selected && <LinearGradient pointerEvents="none" colors={['#E82DBB','#8B3DFF','#2E7CF6']} start={{x:0,y:0}} end={{x:1,y:1}} style={{position:'absolute',top:3,bottom:3,left:3,right:3,borderRadius:14,shadowColor:'#8B3DFF',shadowOpacity:0.45,shadowRadius:9,elevation:4}}/>}
                <Ionicons name={tab.icon as any} size={23} color={selected?'white':'#D8CFE8'} />
              </TouchableOpacity>);})}
          </View>

          {/* Feltöltött videók rács — alatta semmi */}
          {postsLoading ? <ActivityIndicator color="#F04FA8" style={{ margin: 24 }} /> : (
            <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:8,paddingHorizontal:12}}>
              {visibleOwnerVideos.map(video=>(
                <TouchableOpacity key={video.id} onPress={()=>router.push({pathname:'/profile-video',params:{movieIndex:String(video.index)}} as any)} activeOpacity={0.88} accessibilityRole="button" accessibilityLabel={video.title + ' · ' + video.author} style={{width:cell,height:Math.round(cell*1.34),overflow:'hidden',backgroundColor:'#090816',borderRadius:14}}>
                  <Image source={video.thumbnailUrl ? { uri: video.thumbnailUrl } : vorqynePosters[video.index] as any} style={{width:'100%',height:'100%'}} resizeMode="cover"/>{video.canEdit && <TouchableOpacity onPress={()=>router.push({pathname:'/video-edit',params:{movieIndex:String(video.index)}} as any)} accessibilityRole="button" accessibilityLabel="Videó módosítása" style={{position:'absolute',top:7,right:7,width:30,height:30,borderRadius:15,backgroundColor:'#7C3AED',alignItems:'center',justifyContent:'center'}}><Ionicons name="create-outline" size={16} color="white"/></TouchableOpacity>}
                  <LinearGradient colors={['transparent','#03040DEB']} style={{position:'absolute',left:0,right:0,bottom:0,height:54,justifyContent:'flex-end',padding:7}}>
                    <Text numberOfLines={2} style={{color:'white',fontWeight:'700',fontSize:10}}>{video.title}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              ))}
              {tabPosts.map(renderPost)}
              {activeTab==='private' && tabPosts.length===0 && visibleOwnerVideos.length===0 && <View style={{width:'100%',padding:22,alignItems:'center'}}><Ionicons name="lock-closed-outline" size={26} color="#B9AEC8"/><Text style={{color:'#C4B9D2',fontSize:12,marginTop:8}}>{emptyText}</Text></View>}
              {activeTab!=='private' && tabPosts.length===0 && visibleOwnerVideos.length===0 && <View style={{width:'100%',padding:22,alignItems:'center'}}><Text style={{color:'#C4B9D2',fontSize:12,textAlign:'center'}}>{emptyText}</Text></View>}
            </View>
          )}
        </View>
      </PullRefreshScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
