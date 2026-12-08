import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, Text, Alert, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard, Chip, GlowButton } from '@/components/PremiumUI';
import { supabase } from './supabase';
import { GiftArtwork } from '@/components/GiftArtwork';

type Gift = { id: string; name: string; emoji?: string; coin_cost: number; rarity?: string };
const fallback: Gift[] = [
  { id: 'aether', name: 'AETHER', coin_cost: 120, rarity: 'premium' },
  { id: 'prisma', name: 'PRISMA', coin_cost: 250, rarity: 'premium' },
  { id: 'ignis', name: 'IGNIS', coin_cost: 900, rarity: 'epic' },
  { id: 'velocity', name: 'VELOCITY', coin_cost: 1800, rarity: 'epic' },
  { id: 'noctis', name: 'NOCTIS', coin_cost: 5000, rarity: 'legendary' },
  { id: 'nexus', name: 'NEXUS', coin_cost: 9000, rarity: 'legendary' },
];
const tabs = [{ label: 'Népszerű', key: 'all' }, { label: 'Prémium', key: 'premium' }, { label: 'Epikus', key: 'epic' }, { label: 'Legendás', key: 'legendary' }];

export default function Gifts() {
  const [active, setActive] = useState('all');
  const [gifts, setGifts] = useState<Gift[]>(fallback);
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const visible = useMemo(() => active === 'all' ? gifts : gifts.filter(g => g.rarity === active), [active, gifts]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (auth.user) {
        const { data: wallet } = await supabase.from('coin_wallets').select('balance').eq('user_id', auth.user.id).maybeSingle();
        if (alive && wallet) setBalance(Number(wallet.balance));
      }
      const { data, error } = await supabase.from('gifts').select('id,name,emoji,coin_cost,rarity').eq('active', true).order('sort_order');
      if (alive && !error && data?.length) setGifts(data as Gift[]);
      if (alive) setLoading(false);
    })();
    return () => { alive = false; };
  }, []);

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}><Screen>
    <View style={{flexDirection:'row',alignItems:'center',gap:7,marginTop:8,marginBottom:6}}><Ionicons name="chevron-back" size={22} color="white"/><Text onPress={() => router.canGoBack() ? router.back() : router.replace('/profile')} style={{color:'white',fontWeight:'800'}}>Vissza</Text></View>
    <H title="Ajándékbolt" sub="Egyedi VORQYNE-ajándékok az élő alkotóknak." />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 15 }}>
      <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: C.gold, alignItems: 'center', justifyContent: 'center', backgroundColor: '#2A2112' }}><Text style={{ color: C.gold, fontWeight: '900', fontSize: 17 }}>V</Text></View>
      <Text style={{ color: C.white, fontSize: 21, fontWeight: '900' }}>{balance === null ? '—' : balance.toLocaleString('hu-HU')} COIN</Text>
      <Text style={{ color: C.muted, fontSize: 11 }}>Egyenleg</Text>
      <TouchableOpacity onPress={() => router.push('/coin-purchase')} style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12, backgroundColor: '#352052' }}><Ionicons name="add-circle-outline" size={18} color={C.cyan}/><Text style={{ color: C.cyan, fontSize: 11, fontWeight: '900' }}>FELTÖLTÉS</Text></TouchableOpacity>
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{tabs.map(t => <Chip key={t.key} label={t.label} active={active === t.key} onPress={() => setActive(t.key)} />)}</View>
    {loading ? <ActivityIndicator color={C.purple} style={{ margin: 24 }} /> : visible.length === 0 ? <GlassCard><Text style={{ color: C.muted, textAlign: 'center' }}>Ebben a kategóriában még nincs elérhető ajándék.</Text></GlassCard> :
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 8 }}>
        {visible.map(g => <TouchableOpacity key={g.id} onPress={() => Alert.alert(g.name, g.coin_cost.toLocaleString('hu-HU') + ' COIN értékű VORQYNE-ajándék. LIVE közvetítésből választható ki.')} activeOpacity={0.85} style={{ width: '48%', alignItems: 'center', minHeight: 160, justifyContent: 'center', backgroundColor: '#151B2BCC', borderColor: '#6C5A91', borderWidth: 1, borderRadius: 20, padding: 15, marginBottom: 12 }}>
          <GiftArtwork id={g.id} />
          <Text style={{ color: C.white, fontWeight: '900', marginTop: 10 }}>{g.name}</Text>
          <Text style={{ color: C.gold, fontWeight: '900', marginTop: 5 }}>◉ {g.coin_cost.toLocaleString('hu-HU')} COIN</Text>
        </TouchableOpacity>)}
      </View>}
    <GlowButton title="COIN FELTÖLTÉSE" icon="add-circle" onPress={() => router.push('/coin-purchase')} />
  </Screen></SafeAreaView>;
}
