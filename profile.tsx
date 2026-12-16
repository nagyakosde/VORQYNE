import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, ScrollView, Share, Alert, ActivityIndicator, Image, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { C } from '@/lib/theme';
import { BrandMark } from '@/components/Brand';
import { CoinMark } from './Brand';
import { stageArtwork } from '@/components/PremiumArtwork';
import { supabase } from './supabase';
import { PrimaryNav } from '@/components/PrimaryNav';
import { vorqynePosters } from '@/components/VorqynePosters';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {frameArtwork,frameBasic,frameMid,frameAdv} from '@/components/WheelArtwork';
import {Image as ExpoImage} from 'expo-image';

type Post = { id: string; caption: string; media_type: string; media_url: string };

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
  const [coinBalance, setCoinBalance] = useState<number | null>(null);
  const [unlimitedCoins, setUnlimitedCoins] = useState(false);
  const [frameId,setFrameId]=useState('');
  const sparkle=useRef(new Animated.Value(0)).current;
  useEffect(()=>{const loop=Animated.loop(Animated.sequence([Animated.timing(sparkle,{toValue:1,duration:900,useNativeDriver:true}),Animated.timing(sparkle,{toValue:0,duration:900,useNativeDriver:true})]));loop.start();return ()=>loop.stop();},[]);
  useFocusEffect(useCallback(()=>{AsyncStorage.getItem('@vorqyne/frame-selected').then(v=>setFrameId(v||''));},[]));
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useFocusEffect(useCallback(() => {
    let alive = true;
    setProfileLoading(true);
    setPostsLoading(true);
    (async () => {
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
            setCoinBalance(null);
            setUnreadNotifications(0);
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
          { data: wallet },
        ] = await Promise.all([
          supabase.from('profiles').select('username,display_name,avatar_url,bio,role').eq('id', user.id).maybeSingle(),
          supabase.from('posts').select('id,caption,media_type,media_url').eq('user_id', user.id).eq('status', 'published').order('created_at', { ascending: false }),
          supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', user.id),
          supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', user.id),
          supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('recipient_id', user.id).is('read_at', null),
          supabase.from('coin_wallets').select('*').eq('user_id', user.id).maybeSingle(),
        ]);
        if (profileError) throw profileError;
        if (postsError) throw postsError;

        const resolvedPosts = (posts ?? []) as Post[];
        let totalLikes = 0;
        if (resolvedPosts.length) {
          const { count } = await supabase.from('post_likes').select('*', { count: 'exact', head: true }).in('post_id', resolvedPosts.map(post => post.id));
          totalLikes = count ?? 0;
        }
        if (!alive) return;
        const fallbackName = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'VORQYNE-felhasználó';
        const resolvedUsername = profile?.username || user.email?.split('@')[0] || 'felhasználó';
        setDisplayName(profile?.display_name || fallbackName);
        setUsername('@' + String(resolvedUsername).replace(/^@/, ''));
        setBio(profile?.bio || user.user_metadata?.bio || 'Oszd meg a történeteidet a VORQYNE közösségével.');
        setAvatarUrl(profile?.avatar_url || null);
        setRole(profile?.role || 'member');
        setMyPosts(resolvedPosts);
        setFollowers(String(followerCount ?? 0));
        setFollowing(String(followingCount ?? 0));
        setLikes(String(totalLikes));
        setCoinBalance(wallet ? Number(wallet.balance) : 0);
        setUnlimitedCoins(Boolean((wallet as any)?.unlimited));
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
    return () => { alive = false; };
  }, []));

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

  const menu = [
    { icon: 'person-outline', label: 'Saját profil', detail: 'Profiladatok és bemutatkozás', action: () => router.push('/profile-edit'), coin: false },
    { icon: 'wallet-outline', label: 'COIN egyenleg', detail: coinBalance === null ? 'Bejelentkezés szükséges' : unlimitedCoins ? '∞ COIN' : coinBalance.toLocaleString('hu-HU') + ' COIN', action: () => router.push('/wallet'), coin: true },
    { icon: 'cash-outline', label: 'Egyenleg kiutalása', detail: 'Kiutalás bankszámlára, saját devizanemben', action: () => router.push('/payouts'), coin: false },
    { icon: 'gift-outline', label: 'LIVE ajándékok', detail: 'LIVE ajándékok az élőzőnek', action: () => router.push('/gifts'), coin: false },
    { icon: 'bar-chart-outline', label: 'Bevételeim', detail: 'Alkotói központ és kimutatások', action: () => router.push('/creator-center'), coin: false },
    { icon: 'settings-outline', label: 'Beállítások', detail: 'Fiók, adatvédelem és megjelenés', action: () => router.push('/settings'), coin: false },
    { icon: 'notifications-outline', label: 'Értesítések', detail: unreadNotifications ? unreadNotifications + ' olvasatlan' : 'Nincs új értesítés', action: () => router.push('/notifications'), coin: false },
  ] as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#05040D' }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 126 }} showsVerticalScrollIndicator={false}>
        <View pointerEvents="none" style={{ position: 'absolute', top: -90, left: -150, width: 500, height: 210, borderTopWidth: 3, borderTopColor: '#F02BAF', borderTopLeftRadius: 280, borderTopRightRadius: 280, transform: [{ rotate: '-18deg' }], shadowColor: '#F02BAF', shadowOpacity: 0.6, shadowRadius: 20 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 20, paddingVertical: 8 }}>
          <TouchableOpacity onPress={() => router.push('/notifications')} accessibilityRole="button" style={{ position: 'relative', padding: 5 }}>
            <Ionicons name="notifications-outline" size={25} color="white" />
            {unreadNotifications > 0 && <View style={{ position: 'absolute', top: 0, right: 0, width: 9, height: 9, borderRadius: 5, backgroundColor: '#FF36C2', borderWidth: 1, borderColor: '#05040D' }} />}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/settings')} accessibilityRole="button" style={{ padding: 5 }}>
            <Ionicons name="settings-outline" size={26} color="white" />
          </TouchableOpacity>
        </View>

        <LinearGradient colors={['#3B0A4D','#120A2E','#071B3D']} start={{x:0,y:0}} end={{x:1,y:1}} style={{marginHorizontal:-20,borderRadius:0,borderWidth:0,paddingTop:18,paddingBottom:24,paddingHorizontal:20,overflow:'hidden'}}>
          <Image source={stageArtwork as any} resizeMode="cover" style={{position:'absolute',top:0,left:0,right:0,bottom:0,opacity:.28}}/><View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#05040DAA'}}/><Text pointerEvents="none" style={{position:'absolute',right:-8,top:-28,color:'#FFFFFF14',fontSize:150,fontWeight:'900'}}>V</Text>
          <Text style={{color:'#FF7AD9',fontSize:9,fontWeight:'900',letterSpacing:3,textAlign:'center',marginBottom:14}}>CREATE · CONNECT · INSPIRE</Text>
          <View style={{flexDirection:'row',justifyContent:'center',gap:6,marginBottom:16}}>{[0,1,2,3,4,5,6,7,8,9].map(i=><View key={i} style={{width:18,height:5,borderRadius:3,backgroundColor:'#FFFFFF22'}}/>)}</View>
        <View style={{ alignItems: 'center' }}>
          <View style={{width:150,height:150,alignItems:'center',justifyContent:'center'}}>
            <View style={{ width: 116, height: 116, borderRadius: 58, backgroundColor: '#090816', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {avatarUrl ? <Image source={{ uri: avatarUrl }} style={{ width: 116, height: 116, borderRadius: 58 }} /> : <BrandMark size={75} />}
            </View>
            {frameId.startsWith('prem')&&[0,1,2,3,4,5,6,7].map(i=><Animated.View key={i} style={{position:'absolute',left:18+i*16,bottom:8,width:i%2?5:7,height:i%2?5:7,borderRadius:4,backgroundColor:i%3?'#F6C453':'#B8C4D6',opacity:sparkle.interpolate({inputRange:[0,0.5,1],outputRange:[0,0.9,0]}),transform:[{translateY:sparkle.interpolate({inputRange:[0,1],outputRange:[0,-46-i*4]})},{translateX:sparkle.interpolate({inputRange:[0,1],outputRange:[0,(i%2?10:-10)]})}]}}/>)}
            {frameId.startsWith('prem')&&[0,1,2,3,4,5,6,7,8,9].map(i=><Animated.View key={i} style={{position:'absolute',left:8+i*15,bottom:4,width:i%2?4:6,height:i%2?4:6,borderRadius:3,backgroundColor:i%3?'#F6C453':'#B8C4D6',opacity:sparkle.interpolate({inputRange:[0,0.5,1],outputRange:[0,0.95,0]}),transform:[{translateY:sparkle.interpolate({inputRange:[0,1],outputRange:[0,-70-i*5]})},{translateX:sparkle.interpolate({inputRange:[0,1],outputRange:[0,(i%2?12:-12)]})}]}}/>)}
            {!!frameId&&<ExpoImage source={frameId.startsWith('prem')?frameArtwork:frameId.startsWith('adv')?frameAdv:frameId.startsWith('mid')?frameMid:frameBasic} contentFit="contain" style={{position:'absolute',width:196,height:196}}/>}
          </View>
          {userId && <View style={{ position: 'absolute', top: 86, right: '31%', width: 27, height: 27, borderRadius: 14, backgroundColor: '#168CEB', borderWidth: 2, borderColor: '#05040D', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="checkmark" size={17} color="white" /></View>}
          <Text style={{ color: C.white, fontSize: 26, fontWeight: '900', marginTop: 13, textAlign: 'center' }}>{profileLoading ? 'Profil betöltése…' : displayName}</Text>
          <Text style={{ color: '#C8BCD6', fontSize: 15, marginTop: 4 }}>{username}</Text>
          {role === 'owner' && <Text style={{ color: '#F5CF74', fontSize: 10, fontWeight: '900', letterSpacing: 1.4, marginTop: 7 }}>VORQYNE · OWNER</Text>}
          <Text style={{ color: '#C4B9D2', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 10, maxWidth: 300 }}>{bio}</Text>
        </View>
        </LinearGradient>

        <View style={{ flexDirection: 'row', marginTop: 21, marginBottom: 18, paddingVertical: 15, borderWidth: 1, borderRadius: 24, backgroundColor: '#120A24', borderColor: '#FFFFFF14' }}>
          {[
            { value: following, label: 'Követés' },
            { value: followers, label: 'Követő' },
            { value: likes, label: 'Lájk' },
          ].map((item, index) => (
            <View key={item.label} style={{ flex: 1, alignItems: 'center', borderRightWidth: index === 2 ? 0 : 1, borderColor: '#B43CA966' }}>
              <Text style={{ color: index === 0 ? '#FF5BCB' : index === 1 ? '#7DD3FC' : '#FFDA78', fontSize: 22, fontWeight: '900' }}>{item.value}</Text>
              <Text style={{ color: '#B9AEC8', fontSize: 11, marginTop: 4 }}>{item.label}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity onPress={() => userId ? router.push('/profile-edit') : router.push('/login')} activeOpacity={0.85} style={{ marginBottom: 18, borderRadius: 25, overflow: 'hidden', shadowColor: '#E82DBB', shadowOpacity: 0.3, shadowRadius: 13 }}>
          <LinearGradient colors={['#F12AB4', '#B527D7', '#663BEB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ minHeight: 48, borderRadius: 25, borderWidth: 1, borderColor: '#FFB6E9', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: 'white', fontWeight: '900', fontSize: 13 }}>{userId ? 'PROFIL SZERKESZTÉSE' : 'BEJELENTKEZÉS'}</Text>
          </LinearGradient>
        </TouchableOpacity>

        <View style={{flexDirection:'row',gap:8,marginBottom:16}}>
          {[['Megosztás','#FF5BCB',()=>Share.share({message:'VORQYNE · @'+(username||'nagyakos')})],['LIVE indítás','#FF3D78',()=>router.push('/live-studio')],['Statisztika','#38BDF8',()=>router.push('/stats')]].map(([label,color,action]:any)=><TouchableOpacity key={label} onPress={action} style={{flex:1,minHeight:42,borderRadius:22,borderWidth:1,borderColor:color,backgroundColor:'#0B0718',alignItems:'center',justifyContent:'center'}}><Text style={{color,fontSize:11,fontWeight:'900'}}>{label}</Text></TouchableOpacity>)}
        </View>
        <Text style={{color:'#FF7AD9',fontSize:13,fontWeight:'900',textAlign:'center',marginBottom:10}}>Tartalmak</Text>
        <Text style={{color:'white',fontSize:12,fontWeight:'800',marginBottom:8}}>Feltöltött videók · @nagyakos</Text>
        <View style={{flexDirection:'row',gap:8,marginBottom:16}}>{vorqynePosters.map((poster,i)=>(<TouchableOpacity key={i} onPress={()=>router.push('/home')} style={{flex:1}}><Image source={poster as any} style={{width:'100%',height:150,borderRadius:14}} resizeMode="cover"/><Text style={{color:'white',fontSize:10,fontWeight:'800',marginTop:5}}>{['VORQYNE Movie','Éjszakai város','LIVE ének'][i]}</Text></TouchableOpacity>))}</View>
        <View style={{flexDirection:'row',gap:10,marginBottom:16}}>
          <TouchableOpacity onPress={()=>router.push('/live')} style={{flex:1,minHeight:82,borderRadius:18,borderWidth:1,borderColor:'#FF3D78',backgroundColor:'#160A1E',padding:13}}><Text style={{color:'#FF6B9A',fontWeight:'900'}}>● LIVE</Text><Text style={{color:'white',fontWeight:'800',marginTop:8}}>Élő közösség</Text></TouchableOpacity>
          <TouchableOpacity onPress={()=>router.push('/gifts')} style={{flex:1,minHeight:82,borderRadius:18,borderWidth:1,borderColor:'#8A4EFF',backgroundColor:'#0D0A24',padding:13}}><Text style={{color:'#C4B5FD',fontWeight:'900'}}>▶ ÚJ</Text><Text style={{color:'white',fontWeight:'800',marginTop:8}}>LIVE ajándékok</Text></TouchableOpacity>
        </View>

        <LinearGradient colors={['#F02BAF', '#803BFF', '#1D7DFF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 1.4, borderRadius: 25, shadowColor: '#E72CC5', shadowOpacity: 0.25, shadowRadius: 15 }}>
          <View style={{ borderRadius: 24, backgroundColor: '#0A0815', overflow: 'hidden', paddingHorizontal: 16, paddingVertical: 5 }}>
            {menu.map((item, index) => (
              <TouchableOpacity key={item.label} onPress={item.action} activeOpacity={0.82} accessibilityRole="button" style={{ minHeight: 62, flexDirection: 'row', alignItems: 'center', borderBottomWidth: index === menu.length - 1 ? 0 : 1, borderColor: '#6E4A8655', gap: 13 }}>
                {item.coin ? <CoinMark size={28} /> : <Ionicons name={item.icon as any} size={25} color={item.label === 'LIVE ajándékok' ? '#F14AC7' : '#F6F1FB'} />}
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.white, fontSize: 14, fontWeight: '800' }}>{item.label}</Text>
                  <Text style={{ color: '#AFA3BD', fontSize: 10, marginTop: 3 }}>{item.detail}</Text>
                </View>
                {item.coin && coinBalance !== null && <Text style={{ color: '#FFDA78', fontSize: 12, fontWeight: '900', marginRight: 6 }}>{unlimitedCoins ? '∞' : coinBalance.toLocaleString('hu-HU')}</Text>}
                <Ionicons name="chevron-forward" size={19} color="#E7C7F5" />
              </TouchableOpacity>
            ))}
          </View>
        </LinearGradient>

        <View style={{ marginTop: 22, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: C.white, fontSize: 19, fontWeight: '900' }}>Videóim</Text>
          <Text style={{ color: '#B4A8C2', fontSize: 11 }}>{myPosts.length} bejegyzés</Text>
        </View>
        {postsLoading ? <ActivityIndicator color="#F04FA8" style={{ margin: 20 }} /> : myPosts.length === 0 ? (
          <View style={{ padding: 18, borderRadius: 19, backgroundColor: '#0E0A1A', borderWidth: 1, borderColor: '#5D426F' }}>
            <Text style={{ color: '#C4B9D2', textAlign: 'center', fontSize: 12 }}>A közzétett videóid itt jelennek majd meg.</Text>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {myPosts.map(post => (
              <TouchableOpacity key={post.id} onPress={() => router.push({ pathname: '/video-player', params: { url: post.media_url, caption: post.caption || '' } })} activeOpacity={0.88} style={{ width: '31.5%', height: 150, marginBottom: 9, borderRadius: 13, backgroundColor: '#090816', borderWidth: 1, borderColor: '#9947BD', overflow: 'hidden' }}>
                {post.media_type === 'image' ? <Image source={{ uri: post.media_url }} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : (
                  <LinearGradient colors={['#211035', '#090C1D']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play-circle-outline" size={35} color="#F5B7F0" /></LinearGradient>
                )}
                <LinearGradient colors={['transparent', '#03040DEB']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 56, justifyContent: 'flex-end', padding: 7 }}>
                  <Text numberOfLines={2} style={{ color: 'white', fontWeight: '700', fontSize: 10 }}>{post.caption || 'VORQYNE-tartalom'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        )}

      </ScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
