import React from 'react';
import { View, Text, SafeAreaView, StatusBar, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from '@/components/Brand';
import { GlowButton } from '@/components/PremiumUI';

export default function Welcome() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#05030D' }}>
      <StatusBar barStyle="light-content" backgroundColor="#05030D" />
      <LinearGradient
        colors={['#10091F', '#05030D', '#090516']}
        locations={[0, 0.55, 1]}
        style={{ flex: 1, paddingHorizontal: 30, justifyContent: 'center', alignItems: 'center' }}
      >
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', width: '100%' }}>
          <BrandMark size={104} />
          <View style={{ marginTop: 16 }}>
            <Wordmark />
          </View>
          <Text style={{ color: '#E8DFF5', fontSize: 16, textAlign: 'center', marginTop: 22, lineHeight: 24 }}>
            Oszd meg a pillanataidat
            {'\n'}a világgal!
          </Text>
        </View>

        <View style={{ width: '100%', paddingBottom: 34 }}>
          <GlowButton title="BEJELENTKEZÉS" icon="person-outline" onPress={() => router.push('/login')} />
          <TouchableOpacity
            onPress={() => router.push('/register')}
            activeOpacity={0.86}
            style={{
              minHeight: 54, borderRadius: 28, borderWidth: 1,
              borderColor: '#6E4B91', backgroundColor: '#100D1C',
              alignItems: 'center', justifyContent: 'center',
              flexDirection: 'row', marginTop: 12,
            }}
          >
            <Text style={{ color: C.white, fontWeight: '800', fontSize: 14, letterSpacing: 0.4 }}>＋  Regisztráció</Text>
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 18 }}>
            <View style={{ height: 1, width: 42, backgroundColor: '#55436D' }} />
            <Text style={{ color: '#9B91AA', fontSize: 11, marginHorizontal: 12 }}>Vagy folytatás</Text>
            <View style={{ height: 1, width: 42, backgroundColor: '#55436D' }} />
          </View>

          <TouchableOpacity onPress={() => router.replace('/home')} activeOpacity={0.8} style={{ alignItems: 'center', paddingTop: 18 }}>
            <Text style={{ color: '#BFA0E8', fontSize: 12, fontWeight: '800', letterSpacing: 1 }}>DEMÓ MEGTEKINTÉSE</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}
