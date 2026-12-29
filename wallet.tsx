import {useTr} from '@/lib/i18n/translations';
import {useAppTheme} from '@/lib/appTheme';
import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, FlatList, ActivityIndicator, TouchableOpacity, Linking, Alert } from 'react-native';
import { router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard } from '@/components/PremiumUI';
import { supabase } from './supabase';
import { CoinMark } from './Brand';
import { PrimaryNav } from '@/components/PrimaryNav';

type CoinTx = { id: string; delta: number; transaction_type: string; description: string; created_at: string };
type PaymentTx = { id: string; amount_minor: number; currency: string; status: string; provider: string; description: string; created_at: string; receipt_url?: string | null };

const money = (minor: number, currency: string) => new Intl.NumberFormat('hu-HU', { style: 'currency', currency: currency || 'EUR' }).format(minor / 100);
const date = (value: string) => new Date(value).toLocaleString('hu-HU', { dateStyle: 'medium', timeStyle: 'short' });

export default function Wallet() { const tr=useTr();
 useAppTheme();
  const [balance, setBalance] = useState(0);
  const [coins, setCoins] = useState<CoinTx[]>([]);
  const [payments, setPayments] = useState<PaymentTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session?.user) { if (alive) { setSignedIn(false); setLoading(false); } return; }
      const uid = auth.session.user.id;
      const [wallet, coinRows, paymentRows] = await Promise.all([
        supabase.from('coin_wallets').select('balance').eq('user_id', uid).maybeSingle(),
        supabase.from('coin_transactions').select('id,delta,transaction_type,description,created_at').eq('user_id', auth.session.user.id).order('created_at', { ascending: false }).limit(100),
        supabase.from('payment_transactions').select('id,amount_minor,currency,status,provider,description,created_at,receipt_url').eq('user_id', auth.session.user.id).order('created_at', { ascending: false }).limit(100),
      ]);
      if (!alive) return;
      setBalance(Number(wallet.data?.balance ?? 0));
      setCoins((coinRows.data ?? []) as CoinTx[]);
      setPayments((paymentRows.data ?? []) as PaymentTx[]);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, []);

  const typeLabel = (type: string) => ({ purchase: 'COIN-vásárlás', gift_sent: 'Ajándék elküldése', gift_received: 'Ajándék fogadása', refund: 'Visszatérítés', adjustment: 'Egyenlegkorrekció' } as Record<string,string>)[type] || type;
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="chevron-back" size={25} color="white"/></TouchableOpacity>
        <TouchableOpacity onPress={() => router.push('/gifts')}><Ionicons name="gift-outline" size={23} color={C.purple}/></TouchableOpacity>
      </View>
      <H title="COIN-pénztárca" sub="Egyenleg, elköltött COIN-ok és pénzügyi bizonylatok." />
      <GlassCard style={{ backgroundColor: '#15232F', borderColor: '#C9A24B' }}>
        <Text style={{ color: '#C5DAED', fontSize: 11, fontWeight: '800' }}>{tr("ELÉRHETŐ EGYENLEG")}</Text>
        <View style={{ flexDirection:'row', alignItems:'center', gap:10, marginTop:5 }}><CoinMark size={30}/><Text style={{ color:C.white, fontSize: 30, fontWeight: '900' }}>{signedIn ? `${balance.toLocaleString('hu-HU')} COIN` : '— COIN'}</Text></View>
        <Text style={{color:C.muted,fontSize:11,lineHeight:17,marginTop:10}}>Ez a COIN a LIVE-ajándékok külön rendszere. A VORQYNE COIN extra ettől elkülönül: keretekre, szerencsekerékre és játékokra való, nincs pénzbeli értéke, készpénzre nem váltható.</Text>
        <TouchableOpacity onPress={() => router.push('/coin-purchase')} style={{ marginTop: 12, padding: 11, backgroundColor: '#23272F', borderRadius: 12, alignItems: 'center' }}><Text style={{ color:C.white, fontWeight: '900' }}>{tr("COIN feltöltése")}</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => router.push('/payouts')} style={{ marginTop: 10, padding: 11, borderWidth:1, borderColor:'#38BDF8', borderRadius: 12, alignItems: 'center' }}><Text style={{ color: '#7DD3FC', fontWeight: '900' }}>{tr("Egyenleg kiutalása")}</Text></TouchableOpacity>
      </GlassCard>
      <Text style={{ color:C.white, fontSize: 16, fontWeight: '900', marginTop: 18, marginBottom: 9 }}>{tr("COIN tranzakciók")}</Text>
      {loading ? <ActivityIndicator color={C.purple} style={{ margin: 20 }}/> : !signedIn ? <GlassCard><Text style={{ color: C.muted, lineHeight: 19 }}>{tr("A személyes COIN-egyenleg és tranzakciók megtekintéséhez jelentkezz be.")}</Text><Text onPress={() => router.replace('/')} style={{ color: '#C5DAED', fontWeight: '900', marginTop: 10 }}>{tr("Bejelentkezés")}</Text></GlassCard> : coins.length === 0 ? <GlassCard><Text style={{ color: C.muted }}>{tr("Még nincs COIN-tranzakciód.")}</Text></GlassCard> :
        <FlatList scrollEnabled={false} data={coins} keyExtractor={item => item.id} renderItem={({item}) =>
          <GlassCard style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }}>
            <View style={{ width: 35, height: 35, borderRadius: 12, backgroundColor: item.delta < 0 ? '#4B3D1D' : '#173C37', alignItems: 'center', justifyContent: 'center' }}><Ionicons name={item.delta < 0 ? 'arrow-up' : 'arrow-down'} size={18} color={item.delta < 0 ? '#FB7185' : '#5EEAD4'}/></View>
            <View style={{ flex: 1 }}><Text style={{ color:C.white, fontWeight: '800', fontSize: 12 }}>{typeLabel(item.transaction_type)}</Text><Text style={{ color: C.muted, fontSize: 10, marginTop: 3 }}>{item.description || 'COIN-mozgás'} · {date(item.created_at)}</Text></View>
            <Text style={{ color: item.delta < 0 ? '#FDA4AF' : '#5EEAD4', fontWeight: '900' }}>{item.delta > 0 ? '+' : ''}{item.delta.toLocaleString('hu-HU')}</Text>
          </GlassCard>} />}
      <Text style={{ color:C.white, fontSize: 16, fontWeight: '900', marginTop: 18, marginBottom: 9 }}>{tr("Pénzes vásárlások bizonylatai")}</Text>
      {loading ? <ActivityIndicator color={C.purple}/> : payments.length === 0 ? <GlassCard><Text style={{ color: C.muted, lineHeight: 19 }}>{tr("Még nincs rögzített pénzes vásárlás. A sikeres fizetések bizonylatai itt jelennek meg.")}</Text></GlassCard> :
        <FlatList scrollEnabled={false} data={payments} keyExtractor={item => item.id} renderItem={({item}) =>
          <GlassCard style={{ paddingVertical: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color:C.white, fontWeight: '900' }}>{money(item.amount_minor, item.currency)}</Text>
              <Text style={{ color: item.status === 'succeeded' ? '#5EEAD4' : '#FCD34D', fontSize: 10, fontWeight: '900' }}>{item.status === 'succeeded' ? 'SIKERES' : item.status.toUpperCase()}</Text>
            </View>
            <Text style={{ color: C.muted, fontSize: 11, marginTop: 5 }}>{item.description || 'COIN-vásárlás'} · {item.provider}</Text>
            <Text style={{ color: C.muted, fontSize: 10, marginTop: 3 }}>{date(item.created_at)}</Text>
            <Text style={{ color: '#C5DAED', fontSize: 10, marginTop: 5 }}>Bizonylat azonosító: {item.id}</Text>
            {item.receipt_url ? <Text onPress={() => Linking.openURL(item.receipt_url!).catch(() => Alert.alert('Bizonylat', tr("A bizonylat most nem nyitható meg.")))} style={{ color: '#C5DAED', fontWeight: '800', marginTop: 7 }}>{tr("Bizonylat megnyitása")}</Text> : null}
          </GlassCard>} />}
      <Text style={{ color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 12 }}>A pénzes vásárlások adatait a fizetési szolgáltató szerveroldali visszaigazolása rögzíti. A mobilalkalmazás önmagában nem állíthat be sikeres fizetést.</Text>
    </Screen>
    <PrimaryNav/>
  </SafeAreaView>;
}
