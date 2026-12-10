import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

type ArtworkStyle = {
  icon: string;
  accent: string;
  deep: string;
  detail: string;
  halo: string;
  rarity: string;
};

const styles: Record<string, ArtworkStyle> = {
  aether: { icon: 'planet', accent: '#D9A7FF', deep: '#542C87', detail: 'sparkles', halo: '#A855F7', rarity: 'PREMIUM' },
  prisma: { icon: 'diamond', accent: '#70E8FF', deep: '#145B91', detail: 'flash', halo: '#38BDF8', rarity: 'PREMIUM' },
  ignis: { icon: 'flame', accent: '#FF9A5C', deep: '#8D2E38', detail: 'sunny', halo: '#F97316', rarity: 'EPIC' },
  velocity: { icon: 'rocket', accent: '#76D7FF', deep: '#174B82', detail: 'speedometer', halo: '#2563EB', rarity: 'EPIC' },
  noctis: { icon: 'moon', accent: '#C8B8FF', deep: '#30265F', detail: 'paw', halo: '#8B5CF6', rarity: 'LEGENDARY' },
  nexus: { icon: 'aperture', accent: '#78F0D3', deep: '#155D60', detail: 'git-network', halo: '#14B8A6', rarity: 'LEGENDARY' },
};

export function GiftArtwork({ id, size = 78 }: { id: string; size?: number }) {
  const s = styles[id] || styles.aether;
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const rotation = Animated.loop(Animated.timing(spin, {
      toValue: 1,
      duration: id === 'velocity' || id === 'nexus' ? 6500 : 11000,
      easing: Easing.linear,
      useNativeDriver: true,
    }));
    const breathing = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1050, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 1050, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    rotation.start();
    breathing.start();
    return () => { rotation.stop(); breathing.stop(); };
  }, [id, pulse, spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const reverseRotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });
  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.08] });
  const iconScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.04] });
  const radius = Math.round(size * 0.32);

  return (
    <View
      accessibilityLabel={s.rarity + ' VORQYNE ajándék: ' + id}
      style={{
        width: size, height: size, borderRadius: radius,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: s.halo, shadowOpacity: 0.68,
        shadowRadius: size * 0.25, shadowOffset: { width: 0, height: 0 },
        elevation: 10,
      }}
    >
      <LinearGradient
        colors={[s.deep, '#171329', '#080B16']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute', width: size, height: size, borderRadius: radius,
          borderWidth: 1.5, borderColor: s.accent + 'DD',
          overflow: 'hidden',
        }}
      />
      <Animated.View style={{
        position: 'absolute', width: size * 0.9, height: size * 0.9,
        borderRadius: size, borderWidth: Math.max(1, size * 0.018),
        borderColor: s.accent + '88', transform: [{ rotate }],
      }}>
        <View style={{
          position: 'absolute', top: size * 0.02, left: '44%',
          width: size * 0.12, height: size * 0.12, borderRadius: size,
          backgroundColor: s.accent, shadowColor: s.accent, shadowOpacity: 1,
          shadowRadius: size * 0.12, elevation: 5,
        }} />
      </Animated.View>
      <Animated.View style={{
        position: 'absolute', width: size * 0.68, height: size * 0.68,
        borderRadius: size, borderWidth: 1, borderColor: '#FFFFFF30',
        transform: [{ rotate: reverseRotate }, { scale: glowScale }],
      }} />
      <Animated.View style={{
        width: size * 0.72, height: size * 0.72, borderRadius: size,
        alignItems: 'center', justifyContent: 'center',
        transform: [{ scale: iconScale }],
      }}>
        <LinearGradient
          colors={[s.accent + '44', s.deep + '88', '#080B16AA']}
          style={{
            position: 'absolute', width: '100%', height: '100%',
            borderRadius: size, borderWidth: 1, borderColor: s.accent + '66',
          }}
        />
        <Ionicons name={s.icon as any} size={size * 0.43} color={s.accent} />
      </Animated.View>
      <View style={{
        position: 'absolute', top: size * 0.08, right: size * 0.08,
        width: size * 0.25, height: size * 0.25, borderRadius: size,
        backgroundColor: '#080B16', borderWidth: 1, borderColor: s.accent + 'CC',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <Ionicons name={s.detail as any} size={size * 0.14} color={s.accent} />
      </View>
      <View style={{
        position: 'absolute', bottom: size * 0.11, left: size * 0.13,
        width: size * 0.07, height: size * 0.07, borderRadius: size,
        backgroundColor: '#FFFFFF', opacity: 0.9,
        shadowColor: s.accent, shadowOpacity: 1, shadowRadius: size * 0.1,
      }} />
    </View>
  );
}

export function giftAccent(id: string) {
  return styles[id]?.accent ?? '#B78CFF';
}

export function giftRarity(id: string) {
  return styles[id]?.rarity ?? 'PREMIUM';
}
