import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, SafeAreaView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard, Chip } from '@/components/PremiumUI';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from './supabase';

const cats = [['flame', 'Trendek'], ['pricetag', 'Hashtagek'], ['people', 'Alkotók'], ['radio', 'LIVE']];
type Profile = { id: string; username: string | null; display_name: string };
export default function Explore() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState('Trendek');

  useEffect(() => {
    let alive = true;
    const search = async () => {
      if (query.trim().length < 2) { setResults([]); setLoading(false); return; }
      setLoading(true);
      const term = query.trim().replace(/[,%]/g, '');
      const { data } = await supabase.from('profiles').select('id,username,display_name')
        .or('username.ilike.%' + term + '%,display_name.ilike.%' + term + '%').limit(20);
      if (alive) { setResults((data ?? []) as Profile[]); setLoading(false); }
    };
    search();
    return () => { alive = false; };
  }, [query]);

  function choose(label: string) {
    setActive(label);
    if (label === 'LIVE') router.push('/live');
    if (label === 'Alkotók') setQuery('');
  }

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}><Screen>
    <H title="Felfedezés" sub="Találd meg a következő kedvenc alkotódat." />
    <View style={{ height: 48, borderRadius: 15, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, marginBottom: 16 }}><Ionicons name="search" size={19} color={C.muted}/><TextInput value={query} onChangeText={setQuery} placeholder="Keresés (videó, felhasználó)" placeholderTextColor={C.muted} style={{ color: C.white, marginLeft: 9, flex: 1 }}/></View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{cats.map(([ic, label]) => <TouchableOpacity key={label} onPress={() => choose(label)} style={{ alignItems: 'center', backgroundColor: active === label ? '#352252' : C.panel2, borderRadius: 15, padding: 12, width: '23%', borderWidth: 1, borderColor: active === label ? C.purple : C.line }}><Ionicons name={ic as any} size={22} color={C.purple}/><Text style={{ color: C.white, fontSize: 10, marginTop: 6 }}>{label}</Text></TouchableOpacity>)}</View>
    {loading && <ActivityIndicator color={C.purple} style={{ margin: 18 }} />}
    {query.trim().length >= 2 && !loading && results.map(profile => <TouchableOpacity key={profile.id} onPress={() => router.push({ pathname: '/creator-profile', params: { userId: profile.id } })} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, marginTop: 8, backgroundColor: C.panel, borderRadius: 14 }}><Ionicons name="person-circle-outline" size={32} color={C.purple}/><View style={{ marginLeft: 10 }}><Text style={{ color: C.white, fontWeight: '800' }}>{profile.display_name}</Text><Text style={{ color: C.muted, fontSize: 11 }}>@{profile.username || 'alkoto'}</Text></View></TouchableOpacity>)}
    <GlassCard style={{ marginTop: 18, backgroundColor: '#2A1745' }}><Text style={{ color: C.pink, fontWeight: '900' }}>VORQYNE KÖZÖSSÉG</Text><Text style={{ color: C.white, fontSize: 23, fontWeight: '900', marginTop: 7 }}>Fedezz fel új alkotókat</Text><Text style={{ color: C.muted }}>Videók, témák és élő közvetítések egy helyen.</Text></GlassCard>
    <H title="Népszerű témák" /><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{['Autók', 'Utazás', 'Gaming', 'Zene', 'Technológia', 'Sport', 'Életmód', 'Kreativitás'].map(x => <Chip key={x} label={x} active={active === x} onPress={() => setActive(x)} />)}</View>
    <H title="Alkotói közösség" sub="Keress rá egy felhasználónévre vagy névre a profilok megnyitásához." />
    {query.trim().length >= 2 && !loading && results.length === 0 && <Text style={{ color: C.muted, marginTop: 6 }}>Nincs találat erre a keresésre.</Text>}
  </Screen></SafeAreaView>;
}
