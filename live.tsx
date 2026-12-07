import React from 'react';
import { SafeAreaView, View, Text } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard, GlowButton } from '@/components/PremiumUI';

export default function Live() {
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <Screen>
      <H title="VORQYNE LIVE" sub="Élő közvetítések és alkotói stúdió." />
      <GlassCard style={{ backgroundColor: '#241126', borderColor: C.live }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <View style={{ backgroundColor: C.live, borderRadius: 5, paddingHorizontal: 8, paddingVertical: 4 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 10 }}>LIVE</Text></View>
          <Text style={{ color: C.white, fontWeight: '900' }}>Kiemelt bemutató</Text>
        </View>
        <Text style={{ fontSize: 22, color: C.white, fontWeight: '900', marginTop: 18 }}>Liora Veyne</Text>
        <Text style={{ color: C.muted, marginTop: 5 }}>Zene · Közösség · Beszélgetés</Text>
        <GlowButton title="CSATLAKOZÁS A LIVE-HOZ" onPress={() => router.push('/live-viewer')} />
      </GlassCard>
      <H title="Közvetítői eszközök" />
      <GlowButton title="LIVE stúdió megnyitása" icon="radio" onPress={() => router.push('/live-studio')} />
      <H title="Népszerű élő adások" />
      <GlassCard>
        <Text style={{ color: C.white, fontWeight: '800' }}>Gaming LIVE</Text>
        <Text style={{ color: C.muted, marginTop: 4 }}>Autók és technológia</Text>
      </GlassCard>
    </Screen>
  </SafeAreaView>;
}
