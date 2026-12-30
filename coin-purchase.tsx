import React, { useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard } from '@/components/PremiumUI';
import { CoinMark } from './Brand';
import { loadWellbeing, spendingLimitWarning } from '@/lib/wellbeing';
import { loadAgeBand, canLiveOrPurchase, ADULT_ONLY_MESSAGE } from '@/lib/ageAssurance';

const packages = [
  { id: 'starter', coins: 100, price: '1,19 €', title: 'STARTER', subtitle: 'Első feltöltéshez' },
  { id: 'plus', coins: 550, price: '5,49 €', title: 'PLUS', subtitle: 'Több ajándékhoz', discount: '-10%' },
  { id: 'creator', coins: 1200, price: '10,99 €', title: 'CREATOR', subtitle: 'Alkotóknak', discount: '-15%' },
  { id: 'pro', coins: 2500, price: '21,99 €', title: 'PRO', subtitle: 'Nagyobb támogatáshoz', discount: '-20%' },
];

export default function CoinPurchase() {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState('plus');
  const chosen = packages.find(p => p.id === selected)!;
  async function continuePurchase() {
    if (!canLiveOrPurchase(await loadAgeBand())) { Alert.alert('18+ funkció', ADULT_ONLY_MESSAGE); return; }
    const priceEur = Number(chosen.price.replace(' €', '').replace(',', '.'));
    const settings = await loadWellbeing().catch(() => null);
    const warning = settings ? spendingLimitWarning(settings, priceEur) : null;
    if (warning) { Alert.alert('Költési limit', warning); return; }
    Alert.alert(
      'Vásárlás visszaigazolása',
      `${chosen.coins.toLocaleString('hu-HU')} COIN · fizetendő összeg: ${chosen.price}. A fizetés még nincs bekötve, ezért most nem történik terhelés. Valódi vásárlás csak egyértelmű visszaigazolás és szerveroldali jóváírás után indulhat.`,
      [{ text: 'Mégse', style: 'cancel' }, { text: 'Értem' }]
    );
  }
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 12 }}>
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="chevron-back" size={25} color="white" /></TouchableOpacity>
        <View style={{flexDirection:'row',alignItems:'center',gap:7}}><CoinMark size={24}/><Text style={{color:C.white,fontWeight:'900'}}>COIN</Text></View>
      </View>
      <H title="COIN" sub="Töltsd fel a COIN egyenlegedet LIVE-ajándékokhoz. Ez külön rendszer a pénzbeli érték nélküli VORQYNE COIN extrától." />
      <LinearGradient colors={[C.panel2,C.panel,C.bg2]} style={{borderRadius:22,borderWidth:1,borderColor:'#679ECF',padding:18,marginBottom:18}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
          <View style={{width:56,height:56,borderRadius:18,backgroundColor:'#C9A24B33',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#C5DAED88'}}><Ionicons name="layers" size={28} color="#C5DAED"/></View>
          <View style={{flex:1}}><Text style={{color:'#C5DAED',fontSize:10,fontWeight:'900',letterSpacing:1.2}}>COIN</Text><Text style={{color:C.white,fontSize:18,fontWeight:'900',marginTop:4}}>Egyenlegfeltöltés</Text></View>
        </View>
      </LinearGradient>
      <Text style={{ color:C.white, fontSize: 16, fontWeight: '900', marginBottom: 10 }}>Válassz COIN-csomagot</Text>
      {packages.map(p => <TouchableOpacity key={p.id} onPress={() => setSelected(p.id)} activeOpacity={0.85} style={{ marginBottom: 10, borderRadius: 17, borderWidth: 1, borderColor: selected === p.id ? C.purple : C.line, backgroundColor: selected === p.id ? C.panel2 : C.panel, padding: 14, flexDirection: 'row', alignItems: 'center' }}>
        <CoinMark size={29}/>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ color:C.white, fontWeight: '900', letterSpacing:.5 }}>{p.coins.toLocaleString('hu-HU')} COIN</Text>
          <Text style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>{p.title} · {p.subtitle}</Text>
        </View>
        <View style={{alignItems:'flex-end'}}>
          <Text style={{ color: '#FCD34D', fontSize: 16, fontWeight: '900' }}>{p.price}</Text>
          {p.discount ? <Text style={{color:'#F59E0B',fontSize:9,fontWeight:'900',marginTop:3}}>{p.discount}</Text> : null}
        </View>
        <Ionicons name={selected === p.id ? 'radio-button-on' : 'radio-button-off'} size={19} color={selected === p.id ? C.purple : C.muted} style={{ marginLeft: 9 }} />
      </TouchableOpacity>)}
      <TouchableOpacity onPress={continuePurchase} activeOpacity={0.9} style={{ marginTop: 8 }}>
        <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} style={{ minHeight: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9 }}>
          <Ionicons name="lock-closed" size={17} color="white" />
          <Text style={{ color:C.white, fontWeight: '900', letterSpacing:.5 }}>TOVÁBB A FIZETÉSHEZ · {chosen.price}</Text>
        </LinearGradient>
      </TouchableOpacity>
      <Text style={{ color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 11, textAlign: 'center' }}>A megjelenített árak a látványterv szerinti tervezett csomagárak. Valódi fizetés csak a fizetési szolgáltató bekötése után indítható.</Text>
      <TouchableOpacity onPress={() => router.push('/wallet')} style={{ alignItems: 'center', padding: 14 }}><Text style={{ color: '#C5DAED', fontWeight: '800' }}>Tranzakciós előzmények megtekintése</Text></TouchableOpacity>
    </Screen>
  </SafeAreaView>;
}

// Safe-area: fejlec statuszsor alatt.
