import React from 'react';
import { SafeAreaView, View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { GlassCard } from '@/components/PremiumUI';

export default function MessageRequestsScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, padding: 18 }}>
      <TouchableOpacity onPress={() => router.replace('/private-messages')} style={{ height: 46, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name="chevron-back" size={23} color={C.white} />
        <Text style={{ color: C.white, fontWeight: '800' }}>Üzenetek</Text>
      </TouchableOpacity>
      <View style={{ marginTop: 28, marginBottom: 20 }}>
        <Text style={{ color: C.purple, fontSize: 10, fontWeight: '900', letterSpacing: 2.8 }}>VORQYNE / PRIVATE</Text>
        <Text style={{ color: C.white, fontSize: 29, fontWeight: '900', marginTop: 8 }}>Üzenetkérelmek</Text>
        <Text style={{ color: C.muted, fontSize: 13, lineHeight: 20, marginTop: 7 }}>Itt kezelheted azokat az új megkereséseket, amelyek még nem kerültek a beszélgetéseid közé.</Text>
      </View>
      <LinearGradient colors={['#20394F', '#17152B', '#101426']} style={{ height: 185, borderRadius: 25, borderWidth: 1, borderColor: '#5581A8', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <View style={{ width: 76, height: 76, borderRadius: 25, backgroundColor: '#C9A24B33', borderWidth: 1, borderColor: '#C5DAED88', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="mail-unread-outline" size={34} color="#C5DAED" />
        </View>
        <Text style={{ color: C.white, fontSize: 16, fontWeight: '900', marginTop: 14 }}>Kérelmek helye</Text>
        <Text style={{ color: '#C8BEDA', fontSize: 11, marginTop: 5 }}>Nincsenek megjeleníthető kérelmek.</Text>
      </LinearGradient>
      <GlassCard style={{ marginTop: 16, padding: 16, flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        <Ionicons name="lock-closed-outline" size={18} color={C.cyan} />
        <Text style={{ color: C.muted, fontSize: 11, lineHeight: 17, flex: 1 }}>A kérelemlista és az elfogadás/elutasítás csak a privát üzenetek backend-tábláinak és jogosultsági szabályainak elkészülte után lesz aktív. Itt nem jelenítünk meg kitalált kérelmeket.</Text>
      </GlassCard>
      <View style={{ flex: 1 }} />
      <TouchableOpacity onPress={() => router.replace('/private-messages')} style={{ height: 52, borderRadius: 16, backgroundColor: '#182633', borderWidth: 1, borderColor: '#5581A8', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
        <Ionicons name="chatbubbles-outline" size={18} color={C.cyan} />
        <Text style={{ color: C.white, fontWeight: '900' }}>Vissza a beszélgetésekhez</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
