import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard, Chip, GlowButton } from '@/components/PremiumUI';
import { supabase } from './supabase';
import { GiftArtwork, giftAccent, giftRarity } from '@/components/GiftArtwork';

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
    <LinearGradient colors={['#302052', '#17152B', '#101523']} start={{x:0,y:0}} end={{x:1,y:1}} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 15, padding: 13, borderRadius: 18, borderWidth: 1, borderColor: '#A78BFA66' }}>
      <View style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: C.gold, alignItems: 'center', justifyContent: 'center', backgroundColor: '#2A2112' }}><Text style={{ color: C.gold, fontWeight: '900', fontSize: 18 }}>V</Text></View>
      <View><Text style={{ color: C.white, fontSize: 19, fontWeight: '900' }}>{balance === null ? '—' : balance.toLocaleString('hu-HU')} COIN</Text><Text style={{ color: C.muted, fontSize: 10 }}>Elérhető egyenleg</Text></View>
      <TouchableOpacity onPress={() => router.push('/coin-purchase')} style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 9, borderRadius: 12, backgroundColor: '#7139C7' }}><Ionicons name="add-circle-outline" size={17} color="white"/><Text style={{ color: 'white', fontSize: 10, fontWeight: '900' }}>FELTÖLTÉS</Text></TouchableOpacity>
    </LinearGradient>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{tabs.map(t => <Chip key={t.key} label={t.label} active={active === t.key} onPress={() => setActive(t.key)} />)}</View>
    {loading ? <ActivityIndicator color={C.purple} style={{ margin: 24 }} /> : visible.length === 0 ? <GlassCard><Text style={{ color: C.muted, textAlign: 'center' }}>Ebben a kategóriában még nincs elérhető ajándék.</Text></GlassCard> :
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 8 }}>
        {visible.map(g => {
          const accent = giftAccent(g.id);
          return <TouchableOpacity key={g.id} onPress={() => router.push({ pathname: '/gift-details', params: { giftId: g.id } })} activeOpacity={0.88} style={{ width: '48%', minHeight: 178, alignItems: 'center', justifyContent: 'center', backgroundColor: '#121629', borderColor: accent + '99', borderWidth: 1, borderRadius: 21, padding: 14, marginBottom: 12, shadowColor: accent, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: {width:0,height:0}, elevation: 4 }}>
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 70, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: accent + '12' }} />
            <GiftArtwork id={g.id} size={86} />
            <Text style={{ color: C.white, fontWeight: '900', marginTop: 10, letterSpacing: 0.7 }}>{g.name}</Text>
            <Text style={{ color: accent, fontSize: 9, fontWeight: '900', letterSpacing: 1, marginTop: 3 }}>{giftRarity(g.id)}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 7, backgroundColor: '#080B16', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: accent + '55' }}>
              <View style={{ width: 17, height: 17, borderRadius: 9, borderWidth: 1.2, borderColor: C.gold, backgroundColor: "#2A2112", alignItems: "center", justifyContent: "center" }}><Text style={{ color: C.gold, fontSize: 10, fontWeight: "900" }}>V</Text></View>
              <Text style={{ color: C.gold, fontWeight: '900', fontSize: 11 }}>{g.coin_cost.toLocaleString('hu-HU')} COIN</Text>
            </View>
          </TouchableOpacity>;
        })}
      </View>}
    <GlowButton title="COIN FELTÖLTÉSE" icon="add-circle" onPress={() => router.push('/coin-purchase')} />
    <GlowButton title="AJÁNDÉK EFFEKTEK MEGTEKINTÉSE" icon="sparkles" secondary onPress={() => router.push('/gift-effects')} />
  </Screen></SafeAreaView>;
}
