import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const styles: Record<string, { icon: string; accent: string; deep: string; detail: string }> = {
  aether: { icon: 'aperture', accent: '#D9A7FF', deep: '#542C87', detail: 'sparkles' },
  prisma: { icon: 'diamond', accent: '#70E8FF', deep: '#145B91', detail: 'flash' },
  ignis: { icon: 'flame', accent: '#FF8B54', deep: '#8D2E38', detail: 'sunny' },
  velocity: { icon: 'rocket', accent: '#76D7FF', deep: '#174B82', detail: 'speedometer' },
  noctis: { icon: 'paw', accent: '#C8B8FF', deep: '#30265F', detail: 'moon' },
  nexus: { icon: 'planet', accent: '#78F0D3', deep: '#155D60', detail: 'git-network' },
};

export function GiftArtwork({ id, size = 78 }: { id: string; size?: number }) {
  const s = styles[id] || styles.aether;
  const radius = Math.round(size * 0.32);
  return (
    <LinearGradient
      colors={[s.deep, '#171329', '#090D19']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        width: size, height: size, borderRadius: radius,
        borderWidth: 1.4, borderColor: s.accent + 'CC',
        alignItems: 'center', justifyContent: 'center',
        shadowColor: s.accent, shadowOpacity: 0.48,
        shadowRadius: size * 0.2, shadowOffset: { width: 0, height: 0 },
        elevation: 7, overflow: 'hidden',
      }}
    >
      <View style={{ position: 'absolute', width: size * 0.76, height: size * 0.76, borderRadius: size, borderWidth: 1, borderColor: s.accent + '55' }} />
      <View style={{ position: 'absolute', width: size * 0.58, height: size * 0.58, borderRadius: size, borderWidth: 1, borderColor: '#FFFFFF22' }} />
      <Ionicons name={s.icon as any} size={size * 0.49} color={s.accent} />
      <View style={{ position: 'absolute', top: size * 0.1, right: size * 0.1, width: size * 0.25, height: size * 0.25, borderRadius: size, backgroundColor: '#080B16', borderWidth: 1, borderColor: s.accent + 'AA', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={s.detail as any} size={size * 0.14} color={s.accent} />
      </View>
      <View style={{ position: 'absolute', bottom: size * 0.08, left: size * 0.12, width: size * 0.12, height: size * 0.12, borderRadius: size, backgroundColor: s.accent, opacity: 0.8 }} />
    </LinearGradient>
  );
}

export function giftAccent(id: string) {
  return styles[id]?.accent ?? '#B78CFF';
}
