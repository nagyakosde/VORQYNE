import React from 'react';
import { View, Text } from 'react-native';
import { PremiumIonicon } from './PremiumIcons';
import { groupForLevel } from '../lib/levelSystem';
// Kicsi szintjelvény név mellett: prémium üvegbuborék ikon + LV szám · csoportnév.
// Csoportonként eltérő ikon (rétegelt modulok), korona nincs rajta:
// a korona kizárólag az OWNER jelzése. Nem kattintható.
const GROUP_ICON: Record<string, string> = {
  'Újonc': 'level-ujonc',
  'Felfedező': 'level-felfedezo',
  'Alkotó': 'level-alkoto',
  'Sztár': 'level-sztar',
  'Legenda': 'level-legenda',
  'VORQYNE Ikon': 'level-vorqyne-ikon',
};
export function LevelBadge({ level = 0, compact = false, role }: { level?: number; compact?: boolean; role?: string | null }) {
  // OWNER-nek nincs szintje/jelvénye, csak OWNER jelzése. Ismeretlen
  // (még betöltődő) szerepnél sem mutatunk LV 0-t: az OWNER profil
  // betöltésekor villanást okozott az S23-videón.
  if (!role || role === 'owner') return null;
  const lv = Math.max(0, Math.min(100, Math.round(level || 0)));
  const g = groupForLevel(lv);
  return (
    <View pointerEvents="none" accessibilityLabel={`Szint ${lv}, ${g.name}`} accessible
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingLeft: 2, paddingRight: 7, paddingVertical: 1, backgroundColor: 'rgba(35,39,47,0.88)', overflow: 'hidden', shadowColor: g.color, shadowOpacity: 0.35, shadowRadius: 6, elevation: 3 }}>
      <View pointerEvents="none" style={{position:'absolute',left:4,top:1,width:7,height:7,borderRadius:99,backgroundColor:'rgba(190,230,255,0.35)'}} />
      <View pointerEvents="none" style={{position:'absolute',right:6,bottom:1,width:5,height:5,borderRadius:99,backgroundColor:'rgba(255,255,255,0.35)'}} />
      <PremiumIonicon name={GROUP_ICON[g.name] || 'level-ujonc'} size={compact ? 18 : 22} />
      <Text style={{ color: g.color, fontSize: 10, fontWeight: '900' }}>{compact ? `LV ${lv}` : `LV ${lv} · ${g.name}`}</Text>
    </View>
  );
}
export default LevelBadge;
