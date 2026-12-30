import {useAppTheme} from '@/lib/appTheme';
import React from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { GlassCard } from '@/components/PremiumUI';
import { PrimaryNav } from '@/components/PrimaryNav';
import { BrandMark } from '@/components/Brand';
import { PullRefreshScrollView } from '@/components/PullRefresh';
import { useT, useTr} from '@/lib/i18n/translations';

export default function MessagesScreen() {
 useAppTheme();
  const t = useT(); const tr=useTr();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <PullRefreshScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <BrandMark size={31} />
            <View>
              <Text style={{ color: C.muted, fontSize: 9, fontWeight: '900', letterSpacing: 2.6 }}>VORQYNE / CONNECT</Text>
              <Text style={{ color: C.white, fontSize: 25, fontWeight: '900', letterSpacing: -0.7, marginTop: 2 }}>{t('messages')}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => router.push('/message-requests')} accessibilityRole="button" style={{ width: 44, height: 44, borderRadius: 15, backgroundColor:C.panel2, borderWidth: 1, borderColor: '#51789B', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="mail-unread-outline" size={20} color={C.cyan} />
          </TouchableOpacity>
        </View>

        <LinearGradient colors={['#203E59', '#1A1830', '#101426']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 25, borderWidth: 1, borderColor: '#C9A24B77', padding: 18, overflow: 'hidden', marginBottom: 18 }}>
          <View style={{ position: 'absolute', width: 170, height: 170, borderRadius: 85, right: -65, top: -75, backgroundColor: '#C9A24B22' }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.cyan }} />
            <Text style={{ color: '#C5DAED', fontSize: 9, fontWeight: '900', letterSpacing: 2 }}>PRIVATE CONNECTIONS</Text>
          </View>
          <Text style={{ color: C.white, fontSize: 21, fontWeight: '900', marginTop: 12, lineHeight: 27 }}>{tr("Beszélgess azokkal, akik inspirálnak.")}</Text>
          <Text style={{ color: '#C8BEDA', fontSize: 12, lineHeight: 19, marginTop: 7 }}>{tr("A privát üzenetek és a beszélgetéskérelmek külön, átlátható helyen kapnak helyet.")}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 17 }}>
            <View style={{ flex: 1, borderRadius: 13, padding: 11, backgroundColor: '#FFFFFF0D', borderWidth: 1, borderColor: '#FFFFFF18' }}>
              <Ionicons name="chatbubbles-outline" size={18} color={C.cyan} />
              <Text style={{ color: C.white, fontSize: 11, fontWeight: '800', marginTop: 7 }}>{tr("Beszélgetések")}</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/message-requests')} activeOpacity={0.82} style={{ flex: 1, borderRadius: 13, padding: 11, backgroundColor: '#FFFFFF0D', borderWidth: 1, borderColor: '#FFFFFF18' }}>
              <Ionicons name="mail-unread-outline" size={18} color={C.purple} />
              <Text style={{ color: C.white, fontSize: 11, fontWeight: '800', marginTop: 7 }}>{tr("Üzenetkérelmek")}</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 }}>
          <Text style={{ color: C.white, fontSize: 17, fontWeight: '900' }}>{tr("Legutóbbi beszélgetések")}</Text>
          <Text style={{ color: C.muted, fontSize: 10 }}>{tr("PRIVÁT")}</Text>
        </View>
        <GlassCard style={{ padding: 22, alignItems: 'center', borderColor: '#425E76' }}>
          <LinearGradient colors={['#5F99CC', '#3672A6', '#1F9EB7']} style={{ width: 76, height: 76, borderRadius: 25, alignItems: 'center', justifyContent: 'center', padding: 1 }}>
            <View style={{ flex: 1, width: '100%', borderRadius: 24, backgroundColor:C.panel2, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="chatbubble-ellipses-outline" size={34} color="#C5DAED" />
            </View>
          </LinearGradient>
          <Text style={{ color: C.white, fontSize: 16, fontWeight: '900', marginTop: 16 }}>{tr("Még nincs beszélgetésed")}</Text>
          <Text style={{ color: C.muted, fontSize: 12, lineHeight: 19, textAlign: 'center', marginTop: 7 }}>{tr("Ha elindul egy privát beszélgetés, itt jelenik meg. Nem mutatunk kitalált üzeneteket vagy tesztprofilokat.")}</Text>
          <TouchableOpacity onPress={() => router.push('/explore')} activeOpacity={0.86} style={{ marginTop: 18, borderRadius: 14, overflow: 'hidden' }}>
            <LinearGradient colors={['#3A414D', '#23272F', '#12161D']} style={{ paddingHorizontal: 18, height: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Ionicons name="compass-outline" size={17} color="white" />
              <Text style={{ color:C.white, fontWeight: '900', fontSize: 12 }}>{tr("Alkotók felfedezése")}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </GlassCard>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 15, paddingHorizontal: 4 }}>
          <Ionicons name="shield-checkmark-outline" size={16} color={C.cyan} />
          <Text style={{ color: C.muted, fontSize: 10, lineHeight: 15, flex: 1 }}>{tr("A beszélgetések adatvédelmi és jogosultsági védelme a háttérrendszer elkészülte után kapcsolható élesre.")}</Text>
        </View>
      </PullRefreshScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
