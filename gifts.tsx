import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, Text, Alert, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard, Chip, GlowButton } from '@/components/PremiumUI';
import { supabase } from './supabase';

type Gift = { id: string; name: string; emoji?: string; coin_cost: number; rarity?: string };
type GiftStyle = { icon: string; accent: string; deep: string; detail: string };
const giftStyles: Record<string, GiftStyle> = {
  aether: { icon: 'aperture', accent: '#D9A7FF', deep: '#542C87', detail: 'sparkles' },
  prisma: { icon: 'diamond', accent: '#70E8FF', deep: '#145B91', detail: 'flash' },
  ignis: { icon: 'flame', accent: '#FF8B54', deep: '#8D2E38', detail: 'sunny' },
  velocity: { icon: 'rocket', accent: '#76D7FF', deep: '#174B82', detail: 'speedometer' },
  noctis: { icon: 'moon', accent: '#C8B8FF', deep: '#30265F', detail: 'sparkles' },
  nexus: { icon: 'planet', accent: '#78F0D3', deep: '#155D60', detail: 'git-network' },
};
const fallback: Gift[] = [
  { id: 'aether', name: 'AETHER', coin_cost: 120, rarity: 'premium' },
  { id: 'prisma', name: 'PRISMA', coin_cost: 250, rarity: 'premium' },
  { id: 'ignis', name: 'IGNIS', coin_cost: 900, rarity: 'epic' },
  { id: 'velocity', name: 'VELOCITY', coin_cost: 1800, rarity: 'epic' },
  { id: 'noctis', name: 'NOCTIS', coin_cost: 5000, rarity: 'legendary' },
  { id: 'nexus', name: 'NEXUS', coin_cost: 9000, rarity: 'legendary' },
];
const tabs = [{ label: 'Népszerű', key: 'all' }, { label: 'Prémium', key: 'premium' }, { label: 'Epikus', key: 'epic' }, { label: 'Legendás', key: 'legendary' }];

function GiftArtwork({ id }: { id: string }) {
  const style = giftStyles[id] || { icon: 'sparkles', accent: C.purple, deep: '#34205A', detail: 'star' };
  return <LinearGradient colors={[style.deep, '#121827', '#0D1020']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 78, height: 78, borderRadius: 25, borderWidth: 1.5, borderColor: style.accent + '99', alignItems: 'center', justifyContent: 'center', shadowColor: style.accent, shadowOpacity: 0.35, shadowRadius: 12, elevation: 5 }}>
    <View style={{ position: 'absolute', width: 58, height: 58, borderRadius: 29, borderWidth: 1, borderColor: style.accent + '55' }} />
    <Ionicons name={style.icon as any} size={39} color={style.accent} />
    <View style={{ position: 'absolute', top: 9, right: 9, width: 21, height: 21, borderRadius: 11, backgroundColor: '#0B0D18', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: style.accent + '88' }}>
      <Ionicons name={style.detail as any} size={12} color={style.accent} />
    </View>
  </LinearGradient>;
}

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
    <H title="Ajándékbolt" sub="Egyedi VORQYNE-ajándékok az élő alkotóknak." />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 15 }}>
      <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: C.gold, alignItems: 'center', justifyContent: 'center', backgroundColor: '#2A2112' }}><Text style={{ color: C.gold, fontWeight: '900', fontSize: 17 }}>V</Text></View>
      <Text style={{ color: C.white, fontSize: 21, fontWeight: '900' }}>{balance === null ? '—' : balance.toLocaleString('hu-HU')} COIN</Text>
      <Text style={{ color: C.muted, fontSize: 11 }}>Egyenleg</Text>
      <TouchableOpacity onPress={() => router.push('/wallet')} style={{ marginLeft: 'auto' }}><Ionicons name="wallet-outline" size={23} color={C.cyan}/></TouchableOpacity>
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
    <GlowButton title="COIN TÁRCA" icon="wallet" onPress={() => router.push('/wallet')} />
  </Screen></SafeAreaView>;
}
