import React, { useEffect, useRef } from 'react';
import { Animated, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { xpProgress } from '@/lib/levelSystem';

// Rétegelt XP-sáv: csak profilban jelenik meg (saját + más alkotó profilja).
// Küldetések gomb kizárólag saját profilon; más küldetése nem látható.
export function XpBar({ xp = 0, ownProfile = false }: { xp?: number; ownProfile?: boolean }) {
  const p = xpProgress(xp);
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: p.percent, duration: 700, useNativeDriver: false }).start();
  }, [anim, p.percent]);
  const width = anim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });
  return (
    <View style={{ marginHorizontal: 16, marginTop: 14, borderRadius: 22, borderWidth: 1, borderColor: '#B98A3E', backgroundColor: C.panel, padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ color: '#F2DCA8', fontWeight: '900', letterSpacing: 1, flex: 1 }}>{ownProfile ? 'SZINTEM' : 'SZINTJE'}</Text>
        {ownProfile && (
          <TouchableOpacity onPress={() => router.push({ pathname: '/leaderboard', params: { tab: 'Küldetések' } } as any)} accessibilityRole="button" accessibilityLabel="Küldetések megnyitása" style={{ paddingVertical: 4, paddingHorizontal: 6 }}>
            <Text style={{ color: C.muted, fontWeight: '800' }}>Küldetések ›</Text>
          </TouchableOpacity>
        )}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
        <Text style={{ color: '#F2DCA8', fontWeight: '900', fontSize: 16 }}>LV {p.level}</Text>
        <Text style={{ color: C.muted, fontWeight: '900', fontSize: 16 }}>{p.level >= 100 ? 'MAX' : `LV ${p.nextLevel}`}</Text>
      </View>
      <View style={{ height: 26, borderRadius: 999, borderWidth: 1, borderColor: '#B98A3E', backgroundColor: '#23272F', overflow: 'hidden', marginTop: 6, justifyContent: 'center' }}>
        <Animated.View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width }}>
          <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
        </Animated.View>
        {[10,20,30,40,50,60,70,80,90].map(s => (
          <View key={s} pointerEvents="none" style={{ position: 'absolute', left: `${s}%`, top: 3, bottom: 3, width: 1, backgroundColor: 'rgba(18,22,29,0.45)' }} />
        ))}
        <Text style={{ textAlign: 'center', color: '#FFFFFF', fontWeight: '900', fontSize: 12, textShadowColor: '#000000', textShadowRadius: 4 }}>
          {p.level >= 100 ? `${p.totalXp.toLocaleString('hu-HU')} XP · 100%` : `${p.currentXp.toLocaleString('hu-HU')} / ${p.neededXp.toLocaleString('hu-HU')} XP · ${p.percent}%`}
        </Text>
      </View>
      <Text style={{ color: C.muted, textAlign: 'center', marginTop: 8, fontSize: 12 }}>
        Összesen {p.totalXp.toLocaleString('hu-HU')} XP{p.level < 100 ? ` · LV ${p.nextLevel}-ig még ${p.remainingXp.toLocaleString('hu-HU')} XP` : ' · maximum szint'}
      </Text>
    </View>
  );
}
export default XpBar;
