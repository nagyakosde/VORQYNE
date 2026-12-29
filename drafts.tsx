import {useTr} from '@/lib/i18n/translations';
import React from 'react';
import { SafeAreaView, View, Text } from 'react-native';
import { router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard, GlowButton } from '@/components/PremiumUI';
import { PrimaryNav } from '@/components/PrimaryNav';

export default function Drafts() { const tr=useTr();
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, marginBottom: 18 }}>
        <Ionicons name="chevron-back" size={25} color={C.white} onPress={() => router.back()} />
        <Text style={{ color: C.white, fontSize: 18, fontWeight: '900', marginLeft: 8 }}>Piszkozatok</Text>
      </View>
      <H title="Mentett tartalmak" sub="A félbehagyott alkotásaid egy helyen." />
      <GlassCard style={{ alignItems: 'center', paddingVertical: 30 }}>
        <View style={{ width: 76, height: 76, borderRadius: 24, backgroundColor: '#223C52', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="folder-open-outline" size={36} color={C.purple} />
        </View>
        <Text style={{ color: C.white, fontSize: 19, fontWeight: '900', marginTop: 16 }}>{tr("Még nincsenek piszkozataid")}</Text>
        <Text style={{ color: C.muted, fontSize: 13, textAlign: 'center', lineHeight: 20, marginTop: 8 }}>{tr("A mentés funkció előkészítve. Amint elmented az első tartalmadat, itt fogod megtalálni.")}</Text>
      </GlassCard>
      <GlowButton title="ÚJ TARTALOM LÉTREHOZÁSA" icon="add" onPress={() => router.replace('/create')} />
    </Screen>
    <PrimaryNav/>
  </SafeAreaView>;
}
