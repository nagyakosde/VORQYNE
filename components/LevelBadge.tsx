import React from 'react';
import { View, Text } from 'react-native';
import { PremiumIonicon } from './PremiumIcons';
import { groupForLevel } from '../lib/levelSystem';
// Kicsi szintjelvény név mellett: LV szám · csoportnév. Nem kattintható.
export function LevelBadge({ level = 1, compact = false }: { level?: number; compact?: boolean }) {
  const lv = Math.max(1, Math.min(100, Math.round(level || 1)));
  const g = groupForLevel(lv);
  return (
    <View pointerEvents="none" accessibilityLabel={`Szint ${lv}, ${g.name}`} accessible
      style={{ flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1, backgroundColor: '#23272F', borderWidth: 1, borderColor: g.color }}>
      <PremiumIonicon name="level-badge" size={13} />
      <Text style={{ color: g.color, fontSize: 10, fontWeight: '900' }}>{compact ? `LV ${lv}` : `LV ${lv} · ${g.name}`}</Text>
    </View>
  );
}
export default LevelBadge;
