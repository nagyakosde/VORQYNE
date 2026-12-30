import React, { useEffect, useRef } from 'react';
import { Animated, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { xpProgress } from '@/lib/levelSystem';

// Rétegelt XP-sáv: csak profilban jelenik meg (saját + más alkotó profilja).
// Küldetések gomb kizárólag saját profilon; más küldetése nem látható.
export function XpBar({ xp = 0, ownProfile = false, role }: { xp?: number; ownProfile?: boolean; role?: string | null }) {
  const p = xpProgress(xp);
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: p.percent, duration: 700, useNativeDriver: false }).start();
  }, [anim, p.percent]);
  const width = anim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });
  // OWNER-nek nincs szintje/XP-sávja, csak OWNER jelzése. Ismeretlen
  // (még betöltődő) szerepnél sem mutatunk SZINTEM LV 0 kártyát.
  if (!role || role === 'owner') return null;
  return (
    <View style={{ marginHorizontal: 16, marginTop: 14, borderRadius: 24, backgroundColor: C.panel, padding: 14, shadowColor: '#6EC1FF', shadowOpacity: 0.22, shadowRadius: 16, elevation: 5, overflow: 'hidden' }}>
      {[{l:18,t:10,r:26,o:.16},{l:72,t:34,r:14,o:.22},{l:150,t:8,r:10,o:.18},{l:238,t:28,r:20,o:.13},{l:305,t:12,r:12,o:.2}].map((b,i)=>(
        <View key={i} pointerEvents="none" style={{position:'absolute',left:b.l,top:b.t,width:b.r,height:b.r,borderRadius:b.r/2,backgroundColor:`rgba(190,230,255,${b.o})`,borderWidth:1,borderColor:'rgba(255,255,255,0.35)'}} />
      ))}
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
      <View style={{ height: 28, borderRadius: 999, backgroundColor: 'rgba(35,39,47,0.82)', shadowColor: '#BFE0EE', shadowOpacity: 0.35, shadowRadius: 10, elevation: 4, overflow: 'hidden', marginTop: 6, justifyContent: 'center' }}>
        <Animated.View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width }}>
          <LinearGradient colors={['#FFF3D6', '#F2DCA8', '#DDBB72']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
          {[8,26,44,62,80].map((l,i)=>(<View key={i} pointerEvents="none" style={{position:'absolute',left:`${l}%`,top:i%2?5:11,width:i%2?7:10,height:i%2?7:10,borderRadius:99,backgroundColor:'rgba(255,255,255,0.55)',borderWidth:1,borderColor:'rgba(255,255,255,0.75)'}} />))}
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
