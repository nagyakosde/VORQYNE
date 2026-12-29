import React from 'react';
import { View, Text } from 'react-native';
import { PremiumIonicon } from './PremiumIcons';
import { groupForLevel } from '../lib/levelSystem';
// Kicsi szintjelvény név mellett: LV szám · csoportnév. Nem kattintható.
export function LevelBadge({ level = 0, compact = false }: { level?: number; compact?: boolean }) {
  const lv = Math.max(0, Math.min(100, Math.round(level || 0)));
  const g = groupForLevel(lv);
  return (
    <View pointerEvents="none" accessibilityLabel={`Szint ${lv}, ${g.name}`} accessible
      style={{ flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2, backgroundColor: 'rgba(35,39,47,0.88)', overflow: 'hidden', shadowColor: g.color, shadowOpacity: 0.35, shadowRadius: 6, elevation: 3 }}>
      <View pointerEvents="none" style={{position:'absolute',left:4,top:1,width:7,height:7,borderRadius:99,backgroundColor:'rgba(190,230,255,0.35)'}} />
      <View pointerEvents="none" style={{position:'absolute',right:6,bottom:1,width:5,height:5,borderRadius:99,backgroundColor:'rgba(255,255,255,0.35)'}} />
      <PremiumIonicon name="level-badge" size={13} />
      <Text style={{ color: g.color, fontSize: 10, fontWeight: '900' }}>{compact ? `LV ${lv}` : `LV ${lv} · ${g.name}`}</Text>
    </View>
  );
}
export default LevelBadge;
