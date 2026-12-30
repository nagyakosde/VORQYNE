import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

// Gemini háttér (Ákos referenciaképei, 2026-12-30): sötét kozmikus
// #070B19 -> #0D1326 alap, nagyon finom cián/lila fénnyel és csillagokkal.
// A korábbi kemény szélű türkiz kör S23-videón foltként látszott, ezért
// csak teljes felületű, alacsony opacitású színátmenetek maradnak.
const STARS: [number, number, number][] = [
  [8, 6, 2], [22, 14, 1.5], [38, 8, 2], [57, 18, 1.5], [74, 7, 2], [88, 16, 1.5],
  [14, 34, 1.5], [82, 38, 2], [30, 52, 1.5], [66, 58, 2], [12, 72, 2], [90, 76, 1.5],
  [45, 84, 1.5], [70, 92, 2], [5, 22, 1.5], [48, 28, 1.5], [95, 55, 2], [25, 66, 1.5], [55, 74, 1.5], [85, 88, 2], [18, 90, 1.5], [63, 42, 1.5],
];
export function AuroraBackdrop() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', backgroundColor: '#070B19' }}>
      <LinearGradient colors={['#0D1326', '#070B19', '#0D1326', '#120A24']} locations={[0, 0.38, 0.72, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      <LinearGradient colors={['rgba(34,211,238,0.20)', 'rgba(34,211,238,0)']} locations={[0, 0.62]} start={{ x: 1, y: 0 }} end={{ x: 0.25, y: 0.55 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      <LinearGradient colors={['rgba(157,77,221,0.22)', 'rgba(157,77,221,0)']} locations={[0, 0.65]} start={{ x: 0, y: 1 }} end={{ x: 0.7, y: 0.35 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      <LinearGradient colors={['rgba(236,72,153,0.12)', 'rgba(236,72,153,0)']} locations={[0, 0.55]} start={{ x: 1, y: 1 }} end={{ x: 0.35, y: 0.45 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      {STARS.map(([x, y, s], i) => (
        <View key={i} style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, width: s, height: s, borderRadius: s / 2, backgroundColor: '#FFFFFF', opacity: 0.55 }} />
      ))}
    </View>
  );
}
export default AuroraBackdrop;
