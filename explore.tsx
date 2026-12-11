import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, SafeAreaView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard, Chip } from '@/components/PremiumUI';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from './supabase';
import { PrimaryNav } from '@/components/PrimaryNav';

const categories = [
  { icon: 'flame', label: 'Trendek', color: '#FF6B9D' },
  { icon: 'pricetag', label: 'Hashtagek', color: '#B78AFF' },
  { icon: 'people', label: 'Alkotók', color: '#62DDF2' },
  { icon: 'radio', label: 'LIVE', color: '#FF547F' },
] as const;
const topics = ['Autók', 'Utazás', 'Gaming', 'Zene', 'Technológia', 'Sport', 'Életmód', 'Kreativitás'];
type Profile = { id: string; username: string | null; display_name: string };

export default function Explore() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [active, setActive] = useState('Trendek');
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
          .select('id,username,display_name')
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

  function chooseCategory(label: string) {
    setActive(label);
    if (label === 'LIVE') { router.push('/live'); return; }
    if (label === 'Alkotók') { setQuery(''); setTopic(''); }
    if (label === 'Hashtagek') { setQuery(''); setTopic(''); }
  }

  const searchHint = useMemo(() => active === 'Hashtagek'
    ? 'Hashtag keresése'
    : active === 'Alkotók' ? 'Alkotó keresése név vagy @név alapján'
    : 'Keresés videókra, alkotókra', [active]);

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <Screen>
      <View style={{ marginTop: 10, marginBottom: 22 }}>
        <Text style={{ color: '#C78CFF', fontSize: 10, fontWeight: '900', letterSpacing: 4, marginBottom: 9 }}>V O R Q Y N E  /  D I S C O V E R</Text>
        <Text style={{ color: C.white, fontSize: 34, fontWeight: '900', letterSpacing: -1.2 }}>Felfedezés</Text>
        <Text style={{ color: C.muted, fontSize: 14, marginTop: 7, lineHeight: 21 }}>Új alkotók. Új nézőpontok. A te következő kedvenced.</Text>
      </View>

      <View style={{ minHeight: 56, borderRadius: 19, backgroundColor: '#111528', borderWidth: 1, borderColor: '#51416F', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 18 }}>
        <Ionicons name="search" size={21} color="#C78CFF" />
        <TextInput value={query} onChangeText={setQuery} placeholder={searchHint} placeholderTextColor={C.muted}
          autoCapitalize="none" autoCorrect={false} returnKeyType="search"
          style={{ color: C.white, marginLeft: 12, flex: 1, fontSize: 14, minHeight: 54 }} />
        {!!query && <TouchableOpacity onPress={() => setQuery('')} accessibilityRole="button"><Ionicons name="close-circle" size={20} color={C.muted}/></TouchableOpacity>}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 20 }}>
        {categories.map(item => {
          const selected = active === item.label;
          return <TouchableOpacity key={item.label} onPress={() => chooseCategory(item.label)} activeOpacity={0.82}
            accessibilityRole="button" accessibilityState={{ selected }}
            style={{ flex: 1, minHeight: 91, alignItems: 'center', justifyContent: 'center', borderRadius: 19,
              backgroundColor: selected ? '#302044' : '#111426', borderWidth: 1,
              borderColor: selected ? item.color : '#37314F',
              shadowColor: selected ? item.color : 'transparent', shadowOpacity: selected ? .25 : 0, shadowRadius: 13 }}>
            <View style={{ width: 39, height: 39, borderRadius: 13, backgroundColor: item.color + '20', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
              <Ionicons name={item.icon as any} size={21} color={item.color}/>
            </View>
            <Text style={{ color: C.white, fontSize: 11, fontWeight: '800' }}>{item.label}</Text>
          </TouchableOpacity>;
        })}
      </View>

      {query.trim().length >= 2 ? <>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <Text style={{ color: C.white, fontWeight: '900', fontSize: 17 }}>Keresési találatok</Text>
          <Text style={{ color: C.muted, fontSize: 11 }}>{results.length} alkotó</Text>
        </View>
        {loading ? <ActivityIndicator color={C.purple} style={{ margin: 22 }} /> :
          searched && results.length === 0 ? <GlassCard><Text style={{ color: C.muted, textAlign: 'center' }}>Nem találtunk ilyen alkotót. Próbálj másik nevet.</Text></GlassCard> :
          results.map(profile => <TouchableOpacity key={profile.id}
            onPress={() => router.push({ pathname: '/creator-profile', params: { userId: profile.id } })}
            activeOpacity={0.8} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 9, backgroundColor: '#111528', borderRadius: 17, borderWidth: 1, borderColor: '#39324F' }}>
            <View style={{ width: 43, height: 43, borderRadius: 15, backgroundColor: '#392454', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="person" size={20} color="#D1A5FF"/>
            </View>
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={{ color: C.white, fontWeight: '900', fontSize: 14 }}>{profile.display_name}</Text>
              <Text style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>@{profile.username || 'alkoto'}</Text>
            </View>
            <Ionicons name="arrow-up-right-box" size={19} color={C.purple}/>
          </TouchableOpacity>)
        }
      </> : <>
        <GlassCard style={{ marginTop: 1, padding: 20, backgroundColor: '#24183A', borderColor: '#8759B8' }}>
          <Text style={{ color: '#F06BAF', fontWeight: '900', fontSize: 11, letterSpacing: 1.4 }}>VORQYNE COMMUNITY</Text>
          <Text style={{ color: C.white, fontSize: 24, fontWeight: '900', marginTop: 9, letterSpacing: -.5 }}>A következő kedvenced itt kezdődik.</Text>
          <Text style={{ color: '#C5B8D7', fontSize: 13, lineHeight: 19, marginTop: 7 }}>Fedezz fel közösségeket, alkotókat és élő pillanatokat.</Text>
          <TouchableOpacity onPress={() => chooseCategory('Alkotók')} activeOpacity={.85}
            style={{ alignSelf: 'flex-start', marginTop: 16, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 13, backgroundColor: '#7B3BC2', flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Text style={{ color: 'white', fontWeight: '900', fontSize: 11 }}>ALKOTÓK FELFEDEZÉSE</Text>
            <Ionicons name="arrow-forward" size={15} color="white"/>
          </TouchableOpacity>
        </GlassCard>

        <View style={{ marginTop: 13, marginBottom: 12 }}>
          <Text style={{ color: '#C78CFF', fontSize: 9, fontWeight: '900', letterSpacing: 3, marginBottom: 6 }}>EXPLORE YOUR INTERESTS</Text>
          <Text style={{ color: C.white, fontSize: 23, fontWeight: '900' }}>Népszerű témák</Text>
          <Text style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>Válassz témát a felfedezéshez.</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {topics.map(label => <Chip key={label} label={label} active={topic === label} onPress={() => setTopic(topic === label ? '' : label)} />)}
        </View>
        {!!topic && <GlassCard style={{ padding: 14, flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
          <Ionicons name="sparkles" size={19} color={C.purple}/>
          <Text style={{ color: C.white, marginLeft: 10, flex: 1, fontSize: 12 }}>Kiválasztott téma: <Text style={{ fontWeight: '900' }}>{topic}</Text></Text>
          <TouchableOpacity onPress={() => setTopic('')}><Ionicons name="close" size={19} color={C.muted}/></TouchableOpacity>
        </GlassCard>}
      </>}
    </Screen>
    <PrimaryNav />
  </SafeAreaView>;
}
