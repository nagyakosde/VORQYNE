import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { C } from '@/lib/theme';
import { H, GlassCard, Chip, GlowButton } from '@/components/PremiumUI';
import { supabase } from './supabase';
import { CoinMark } from './Brand';
import { GiftArtwork, giftAccent, giftRarity } from '@/components/GiftArtwork';
import { NORMAL_GIFTS, mergeGiftCatalogue } from './lib/normalGifts';

type Gift = { id: string; name: string; emoji?: string; coin_cost: number; rarity?: string };
const fallback: Gift[] = [
  ...NORMAL_GIFTS,
  { id: 'aether', name: 'AETHER', coin_cost: 120, rarity: 'premium' },
  { id: 'prisma', name: 'PRISMA', coin_cost: 250, rarity: 'premium' },
  { id: 'ignis', name: 'IGNIS', coin_cost: 900, rarity: 'epic' },
  { id: 'velocity', name: 'VELOCITY', coin_cost: 1800, rarity: 'epic' },
  { id: 'noctis', name: 'NOCTIS', coin_cost: 5000, rarity: 'legendary' },
  { id: 'nexus', name: 'NEXUS', coin_cost: 9000, rarity: 'legendary' },
];
const tabs = [{ label: 'Népszerű', key: 'all' }, { label: 'Normál', key: 'basic' }, { label: 'Prémium', key: 'premium' }, { label: 'Epikus', key: 'epic' }, { label: 'Legendás', key: 'legendary' }];

export default function Gifts() {
  // Ákos döntése: ajándék csak LIVE adásban küldhető. Régi videós
  // hivatkozás (postId paraméter) nem nyit ajándékküldést sima videóhoz.
  const params = useLocalSearchParams<{ postId?: string }>();
  const [active, setActive] = useState('all');
  const [gifts, setGifts] = useState<Gift[]>(fallback);
  const [balance, setBalance] = useState<number | null>(null);
  const [unlimitedCoins, setUnlimitedCoins] = useState(false);
  const [loading, setLoading] = useState(false);
  const refreshInFlight = useRef(false);
  const visible = useMemo(() => active === 'all' ? gifts : gifts.filter(g => g.rarity === active), [active, gifts]);

  const refreshStore = useCallback(async () => {
    if (refreshInFlight.current) return;
    refreshInFlight.current = true;
    try {
      const work = (async () => {
        const { data: auth } = await supabase.auth.getUser();
        if (auth.user) {
          const { data: wallet, error: walletError } = await supabase.from('coin_wallets').select('*').eq('user_id', auth.user.id).maybeSingle();
          if (!walletError) {
            setBalance(wallet ? Number(wallet.balance) : 0);
            setUnlimitedCoins(!!wallet?.unlimited);
          }
        } else {
          setBalance(null);
          setUnlimitedCoins(false);
        }
        const { data, error } = await supabase.from('gifts').select('id,name,emoji,coin_cost,rarity').eq('active', true).order('sort_order');
        if (!error && data?.length) setGifts(mergeGiftCatalogue(data as Gift[]) as Gift[]);
      })();
      // The catalogue fallback is already rendered. Never let a slow network
      // request leave the gift shop blank or blocked.
      await Promise.race([work, new Promise(resolve => setTimeout(resolve, 5000))]);
    } finally {
      refreshInFlight.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    void refreshStore().catch(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [refreshStore]);

  useFocusEffect(useCallback(() => {
    void refreshStore().catch(() => undefined);
  }, [refreshStore]));

  if (params.postId) {
    return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1, paddingHorizontal: 18, paddingTop: 7 }}>
        <TouchableOpacity accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} style={{flexDirection:'row',alignItems:'center',gap:7,marginTop:8,marginBottom:6,alignSelf:'flex-start',paddingVertical:8,paddingRight:14}}><Ionicons name="chevron-back" size={22} color="white"/><Text style={{color:'white',fontWeight:'800'}}>Vissza</Text></TouchableOpacity>
        <H title="LIVE ajándékok" sub="Ajándék csak LIVE adásban küldhető az élőzőnek, sima videóhoz nem." />
        <GlassCard><Text style={{ color: C.muted, textAlign: 'center' }}>Ez a hivatkozás még egy videóhoz tartozott. Nyiss meg egy élő adást, és ott tudsz ajándékot küldeni.</Text></GlassCard>
        <GlowButton title="VISSZA A VIDEÓKHOZ" icon="play-circle" onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} />
      </View>
    </SafeAreaView>;
  }

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}><ScrollView style={{flex:1,backgroundColor:C.bg}} contentContainerStyle={{paddingHorizontal:18,paddingTop:7,paddingBottom:122}} showsVerticalScrollIndicator={false}>
    <TouchableOpacity accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/profile')} style={{flexDirection:'row',alignItems:'center',gap:7,marginTop:8,marginBottom:6,alignSelf:'flex-start',paddingVertical:8,paddingRight:14}}><Ionicons name="chevron-back" size={22} color="white"/><Text style={{color:'white',fontWeight:'800'}}>Vissza</Text></TouchableOpacity>
    <H title="LIVE ajándékok" sub="Ajándékok, amelyeket nézőként COIN-ért küldhetsz az élőzőnek." />
    <LinearGradient colors={['#302052', '#17152B', '#101523']} start={{x:0,y:0}} end={{x:1,y:1}} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 15, padding: 13, borderRadius: 18, borderWidth: 1, borderColor: '#A78BFA66' }}>
      <CoinMark size={34} />
      <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: C.white, fontSize: 19, fontWeight: '900' }}>{unlimitedCoins ? '∞' : balance === null ? '—' : balance.toLocaleString('hu-HU')} COIN</Text><Text style={{ color: C.muted, fontSize: 10 }}>Elérhető COIN egyenleg · LIVE ajándékokhoz</Text></View>
      <TouchableOpacity onPress={() => router.push('/coin-purchase')} style={{ marginLeft: 'auto', flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 9, borderRadius: 12, backgroundColor: '#7139C7' }}><Ionicons name="add-circle-outline" size={17} color="white"/><Text style={{ color: 'white', fontSize: 10, fontWeight: '900' }}>FELTÖLTÉS</Text></TouchableOpacity>
    </LinearGradient>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{tabs.map(t => <Chip key={t.key} label={t.label} active={active === t.key} onPress={() => setActive(t.key)} />)}</View>
    {loading ? <ActivityIndicator color={C.purple} style={{ margin: 24 }} /> : visible.length === 0 ? <GlassCard><Text style={{ color: C.muted, textAlign: 'center' }}>Ebben a kategóriában még nincs elérhető ajándék.</Text></GlassCard> :
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 8 }}>
        {visible.map(g => {
          const accent = giftAccent(g.id, g.name);
          return <TouchableOpacity key={g.id} onPress={() => router.push({ pathname: '/gift-details', params: { giftId: g.id } })} activeOpacity={0.88} style={{ width: '48%', minHeight: 184, alignItems: 'center', justifyContent: 'center', backgroundColor: '#121629', borderColor: accent + '99', borderWidth: 1, borderRadius: 21, padding: 11, marginBottom: 10, shadowColor: accent, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: {width:0,height:0}, elevation: 4 }}>
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 70, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: accent + '12' }} />
            <GiftArtwork id={g.id} name={g.name} size={88} />
            <Text numberOfLines={2} style={{ color: C.white, fontWeight: '900', marginTop: 7, letterSpacing: 0.4, textAlign: 'center' }}>{g.name}</Text>
            <Text style={{ color: accent, fontSize: 8, fontWeight: '900', letterSpacing: 1, marginTop: 2 }}>{giftRarity(g.id)}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 7, backgroundColor: '#080B16', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: accent + '55' }}>
              <CoinMark size={17} />
              <Text style={{ color: C.gold, fontWeight: '900', fontSize: 11 }}>{g.coin_cost.toLocaleString('hu-HU')} COIN</Text>
            </View>
          </TouchableOpacity>;
        })}
      </View>}
    <GlowButton title="COIN FELTÖLTÉSE" icon="add-circle" onPress={() => router.push('/coin-purchase')} />
  </ScrollView></SafeAreaView>;
}
