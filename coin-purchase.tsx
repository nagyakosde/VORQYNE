import React, { useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';
import { CoinMark } from './Brand';
import { Screen, H, GlassCard } from '@/components/PremiumUI';

const packages = [
  { id: 'starter', coins: 500, title: 'STARTER', subtitle: 'Első feltöltéshez' },
  { id: 'plus', coins: 1200, title: 'PLUS', subtitle: 'Több ajándékhoz' },
  { id: 'pro', coins: 3000, title: 'PRO', subtitle: 'Alkotóknak' },
  { id: 'elite', coins: 7500, title: 'ELITE', subtitle: 'Nagyobb támogatáshoz' },
];

export default function CoinPurchase() {
  const [selected, setSelected] = useState('plus');
  const chosen = packages.find(p => p.id === selected)!;
  function continuePurchase() {
    Alert.alert(
      'Fizetés még nincs bekötve',
      'A COIN-feltöltés külön oldala már elkészült, de biztonságos bankkártyás fizetési szolgáltató és szerveroldali visszaigazolás még nincs csatlakoztatva. Nem indítunk valódi terhelést, és nem írunk jóvá COIN-t fizetés nélkül.'
    );
  }
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="chevron-back" size={25} color="white" /></TouchableOpacity>
        <Ionicons name="wallet" size={23} color={C.cyan} />
      </View>
      <H title="COIN feltöltése" sub="Vásárolj COIN-egyenleget, majd használd fel a LIVE ajándékok küldésére." />
      <GlassCard style={{ borderColor: '#7650A8', backgroundColor: '#21152F' }}>
        <Text style={{ color: '#D8B4FE', fontSize: 11, fontWeight: '900' }}>VORQYNE COIN</Text>
        <Text style={{ color: 'white', fontSize: 16, fontWeight: '900', marginTop: 6 }}>Egyenlegfeltöltés</Text>
        <Text style={{ color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 5 }}>Ez az oldal kizárólag a COIN-vásárlásra szolgál. Az ajándékok kiválasztása külön, az Ajándékboltban történik.</Text>
      </GlassCard>
      <Text style={{ color: 'white', fontSize: 16, fontWeight: '900', marginTop: 20, marginBottom: 10 }}>Válassz feltöltési csomagot</Text>
      {packages.map(p => <TouchableOpacity key={p.id} onPress={() => setSelected(p.id)} activeOpacity={0.85} style={{ marginBottom: 10, borderRadius: 18, borderWidth: 1, borderColor: selected === p.id ? C.purple : C.line, backgroundColor: selected === p.id ? '#281A40' : C.panel, padding: 15, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: '#38235A', alignItems: 'center', justifyContent: 'center' }}><CoinMark size={26} /></View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ color: 'white', fontWeight: '900' }}>{p.title}</Text>
          <Text style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>{p.subtitle}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ color: '#FCD34D', fontSize: 17, fontWeight: '900' }}>{p.coins.toLocaleString('hu-HU')} COIN</Text>
          <Text style={{ color: C.muted, fontSize: 10 }}>Árazás beállítás alatt</Text>
        </View>
        <Ionicons name={selected === p.id ? 'radio-button-on' : 'radio-button-off'} size={20} color={selected === p.id ? C.purple : C.muted} style={{ marginLeft: 8 }} />
      </TouchableOpacity>)}
      <TouchableOpacity onPress={continuePurchase} activeOpacity={0.9} style={{ marginTop: 8 }}>
        <LinearGradient colors={['#A855F7', '#6D28D9']} style={{ minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9 }}>
          <Ionicons name="lock-closed" size={17} color="white" />
          <Text style={{ color: 'white', fontWeight: '900' }}>TOVÁBB A FIZETÉSHEZ</Text>
        </LinearGradient>
      </TouchableOpacity>
      <Text style={{ color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 10, textAlign: 'center' }}>A csomagok jelenleg látvány- és választási felületet jelentenek. Valódi fizetés csak a fizetési szolgáltató bekötése után indítható.</Text>
      <TouchableOpacity onPress={() => router.push('/wallet')} style={{ alignItems: 'center', padding: 14 }}><Text style={{ color: '#C4B5FD', fontWeight: '800' }}>Tranzakciós előzmények megtekintése</Text></TouchableOpacity>
    </Screen>
  </SafeAreaView>;
}
