import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, SafeAreaView, TouchableOpacity, ActivityIndicator, Image, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';
import { Screen } from '@/components/PremiumUI';
import { BrandMark, Wordmark } from '@/components/Brand';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from './supabase';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { PrimaryNav } from '@/components/PrimaryNav';
import { loginFilmstripFrameSources } from '@/components/LoginFilmstripFrames';
import { filmstripArtwork } from '@/components/PremiumArtwork';

const filters = [
  { icon: 'flame-outline', label: 'Trend' },
  { icon: 'play-outline', label: 'Videók' },
  { icon: 'radio-outline', label: 'LIVE' },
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

  const featured = [
    { icon: 'bag-handle-outline', title: 'VORQYNE Webshop', sub: 'Póló, bögre, matrica, ajándék', colors: ['#F02BAF', '#38BDF8'] as const, action: () => router.push('/shop') },
    { icon: 'disc-outline', title: 'Keretek és szerencsekerék', sub: 'Ingyenes pörgetés 24 óránként', colors: ['#F6C453', '#F02BAF'] as const, action: () => router.push('/frames') },
    { icon: 'trending-up-outline', title: 'Felkapott', sub: 'Most népszerű', colors: ['#E91FBA', '#F46A88'] as const, action: () => setActive('Trend') },
    { icon: 'pricetag-outline', title: 'Hashtagek', sub: 'Fedezd fel a trendeket', colors: ['#237BFF', '#43DDF3'] as const, action: () => setActive('Kategóriák') },
    { icon: 'people-outline', title: 'Alkotók', sub: 'Népszerű profilok', colors: ['#812DFF', '#2C78FF'] as const, action: () => setActive('Alkotók') },
    { icon: 'radio-outline', title: 'Élő adások', sub: 'Csatlakozz a LIVE-okhoz', colors: ['#FF4D83', '#D624BC'] as const, action: () => router.push('/live') },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#05040D' }}>
      <Screen>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 17 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <BrandMark size={39} />
            <View style={{ marginLeft: 8 }}><Wordmark small /></View>
          </View>
          <TouchableOpacity onPress={() => router.push('/settings')} accessibilityRole="button" style={{ width: 43, height: 43, borderRadius: 14, borderWidth: 1, borderColor: '#D83FC6', backgroundColor: '#110C20', alignItems: 'center', justifyContent: 'center', shadowColor: '#F02BAF', shadowOpacity: 0.23, shadowRadius: 11 }}>
            <Ionicons name="options-outline" size={22} color="#FF7AD7" />
          </TouchableOpacity>
        </View>

        <View style={{ minHeight: 57, borderRadius: 30, backgroundColor: '#100D1D', borderWidth: 1.2, borderColor: '#A86AC8', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 17, marginBottom: 17, shadowColor: '#D82FC2', shadowOpacity: 0.14, shadowRadius: 12 }}>
          <Ionicons name="search" size={23} color="#F25AC6" />
          <TextInput value={query} onChangeText={setQuery} placeholder={searchHint} placeholderTextColor="#AFA3BD" autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={{ color: C.white, marginLeft: 12, flex: 1, fontSize: 14, minHeight: 54 }} />
          {!!query && <TouchableOpacity onPress={() => setQuery('')} accessibilityRole="button"><Ionicons name="close-circle" size={20} color="#B5A2C7" /></TouchableOpacity>}
        </View>

        <LinearGradient colors={['#3B0A4D','#120A2E','#071B3D']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:30,borderWidth:1,borderColor:'#F02BAF88',padding:16,marginBottom:18,overflow:'hidden',shadowColor:'#F02BAF',shadowOpacity:.35,shadowRadius:22}}>
          <Image source={filmstripArtwork as any} resizeMode="cover" style={{position:'absolute',top:0,left:0,right:0,bottom:0,opacity:.58}}/><View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#05040D88'}}/><Text pointerEvents="none" style={{position:'absolute',right:-6,top:-34,color:'#FFFFFF14',fontSize:150,fontWeight:'900'}}>V</Text>
          <Text style={{color:'#FF7AD9',fontSize:9,fontWeight:'900',letterSpacing:3}}>CREATE · CONNECT · INSPIRE</Text>
          <Text style={{color:'white',fontSize:27,fontWeight:'900',letterSpacing:-.8,marginTop:8}}>Fedezd fel a pillanatot</Text>
          <Text style={{color:'#CFC4E4',fontSize:12,marginTop:6}}>Alkotók, LIVE közösség és trendek egy színpadon.</Text>
          <View style={{flexDirection:'row',gap:7,marginTop:15,transform:[{rotate:'-2deg'}]}}>
            {loginFilmstripFrameSources.slice(0,5).map((src,i)=><Image key={i} source={src as any} resizeMode="cover" style={{flex:1,height:74,borderRadius:14,borderWidth:1,borderColor:i%2?'#259AFF':'#F02BAF'}}/>)}
          </View>
          <View style={{flexDirection:'row',gap:6,marginTop:12}}>{[0,1,2,3,4,5,6,7,8,9].map(i=><View key={i} style={{flex:1,height:5,borderRadius:3,backgroundColor:i%3===0?'#F02BAF':i%3===1?'#8A4EFF':'#259AFF'}}/>)}</View>
        </LinearGradient>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 48, marginBottom: 18 }} contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
          {filters.map(item => {
            const selected = active === item.label;
            return (
              <TouchableOpacity key={item.label} onPress={() => chooseFilter(item.label)} accessibilityRole="button" accessibilityState={{ selected }} activeOpacity={0.84}
                style={{ minHeight: 39, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: selected ? '#FF65CC' : '#544064', backgroundColor: selected ? '#DA28A8' : '#0D1020', flexDirection: 'row', alignItems: 'center', gap: 7, shadowColor: selected ? '#F02BAF' : 'transparent', shadowOpacity: selected ? 0.4 : 0, shadowRadius: 12 }}>
                <Ionicons name={item.icon as any} size={16} color="white" />
                <Text style={{ color: 'white', fontSize: 12, fontWeight: '800' }}>{item.label}</Text>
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
              searched && results.length === 0 ? <View style={{ padding: 22, borderRadius: 18, borderWidth: 1, borderColor: '#5D426F', backgroundColor: '#100C1C' }}><Text style={{ color: '#B9ACCA', textAlign: 'center' }}>Nem találtunk ilyen alkotót. Próbálj másik nevet.</Text></View> :
              results.map(profile => (
                <TouchableOpacity key={profile.id} onPress={() => router.push({ pathname: '/creator-profile', params: { userId: profile.id } })} activeOpacity={0.8}
                  style={{ flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 9, backgroundColor: '#111020', borderRadius: 18, borderWidth: 1, borderColor: '#68447A' }}>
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
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
              {featured.map(item => (
                <TouchableOpacity key={item.title} onPress={item.action} activeOpacity={0.86}
                  style={{ width: '48%', minHeight: 113, borderRadius: 21, borderWidth: 1.2, borderColor: item.colors[0], backgroundColor: '#111020', padding: 13, flexDirection: 'row', alignItems: 'center', shadowColor: item.colors[0], shadowOpacity: 0.2, shadowRadius: 12, elevation: 3 }}>
                  <LinearGradient colors={[item.colors[0] + '55', item.colors[1] + '20']} style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: item.colors[0] + '99', alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name={item.icon as any} size={24} color={item.colors[1]} />
                  </LinearGradient>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={{ color: C.white, fontSize: 14, fontWeight: '900' }}>{item.title}</Text>
                    <Text style={{ color: '#B7AFC4', fontSize: 10, marginTop: 5, lineHeight: 14 }}>{item.sub}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ marginTop: 23, marginBottom: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: C.white, fontSize: 21, fontWeight: '900' }}>Népszerű kategóriák</Text>
              <TouchableOpacity onPress={() => setActive('Kategóriák')}><Text style={{ color: '#F14CC3', fontSize: 13, fontWeight: '800' }}>Összes ›</Text></TouchableOpacity>
            </View>

            <LinearGradient colors={['#3B0A4D','#120A2E','#071B3D']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:30,borderWidth:1,borderColor:'#F02BAF88',padding:16,marginBottom:18,overflow:'hidden',shadowColor:'#F02BAF',shadowOpacity:.35,shadowRadius:22}}>
          <Image source={filmstripArtwork as any} resizeMode="cover" style={{position:'absolute',top:0,left:0,right:0,bottom:0,opacity:.58}}/><View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#05040D88'}}/><Text pointerEvents="none" style={{position:'absolute',right:-6,top:-34,color:'#FFFFFF14',fontSize:150,fontWeight:'900'}}>V</Text>
          <Text style={{color:'#FF7AD9',fontSize:9,fontWeight:'900',letterSpacing:3}}>CREATE · CONNECT · INSPIRE</Text>
          <Text style={{color:'white',fontSize:27,fontWeight:'900',letterSpacing:-.8,marginTop:8}}>Fedezd fel a pillanatot</Text>
          <Text style={{color:'#CFC4E4',fontSize:12,marginTop:6}}>Alkotók, LIVE közösség és trendek egy színpadon.</Text>
          <View style={{flexDirection:'row',gap:7,marginTop:15,transform:[{rotate:'-2deg'}]}}>
            {loginFilmstripFrameSources.slice(0,5).map((src,i)=><Image key={i} source={src as any} resizeMode="cover" style={{flex:1,height:74,borderRadius:14,borderWidth:1,borderColor:i%2?'#259AFF':'#F02BAF'}}/>)}
          </View>
          <View style={{flexDirection:'row',gap:6,marginTop:12}}>{[0,1,2,3,4,5,6,7,8,9].map(i=><View key={i} style={{flex:1,height:5,borderRadius:3,backgroundColor:i%3===0?'#F02BAF':i%3===1?'#8A4EFF':'#259AFF'}}/>)}</View>
        </LinearGradient>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingBottom: 6 }}>
              {topics.map(item => (
                <TouchableOpacity key={item.label} onPress={() => setTopic(topic === item.label ? '' : item.label)} activeOpacity={0.84}
                  style={{ width: 86, minHeight: 90, borderRadius: 17, backgroundColor: '#100C20', borderWidth: 1, borderColor: topic === item.label ? item.color : item.color + '99', alignItems: 'center', justifyContent: 'center', shadowColor: item.color, shadowOpacity: 0.16, shadowRadius: 10 }}>
                  <LinearGradient colors={[item.color + '40', '#080A17']} style={{ width: 43, height: 43, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: item.color + '88' }}>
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
                <View style={{ padding: 18, borderRadius: 20, borderWidth: 1, borderColor: '#59436F', backgroundColor: '#0E0A1A' }}>
                  <Text style={{ color: '#F4EFFF', fontWeight: '800', fontSize: 13 }}>Még nincsenek nyilvános trendvideók.</Text>
                  <Text style={{ color: '#AFA4BE', fontSize: 11, marginTop: 5 }}>A közzétett alkotások itt jelennek meg.</Text>
                  <TouchableOpacity onPress={() => router.push('/create')} style={{ alignSelf: 'flex-start', marginTop: 12, backgroundColor: '#D82BAA', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 11 }}>Első videó készítése</Text></TouchableOpacity>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                  {posts.map(post => (
                    <TouchableOpacity key={post.id} onPress={() => router.push({ pathname: '/video-player', params: { url: post.media_url, caption: post.caption || '' } })} activeOpacity={0.86}
                      style={{ width: '31.5%', height: 155, borderRadius: 17, borderWidth: 1.2, borderColor: '#B837D5', backgroundColor: '#090A17', overflow: 'hidden', marginBottom: 9, shadowColor: '#E12CC7', shadowOpacity: 0.17, shadowRadius: 10 }}>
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
      </Screen>
      <PrimaryNav />
    </SafeAreaView>
  );
}
