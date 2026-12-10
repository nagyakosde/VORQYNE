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
  const sparkle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const rotation = Animated.loop(Animated.timing(spin, {
      toValue: 1,
      duration: id === 'velocity' || id === 'nexus' ? 5200 : 10500,
      easing: Easing.linear,
      useNativeDriver: true,
    }));
    const breathing = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 950, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 950, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    const twinkle = Animated.loop(Animated.sequence([
      Animated.timing(sparkle, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(sparkle, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    rotation.start(); breathing.start(); twinkle.start();
    return () => { rotation.stop(); breathing.stop(); twinkle.stop(); };
  }, [id, pulse, spin, sparkle]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const reverseRotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });
  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.12] });
  const iconScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.06] });
  const sparkleOpacity = sparkle.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });
  const radius = Math.round(size * 0.32);
  const orbitWidth = id === 'prisma' ? size * 0.74 : size * 0.91;
  const orbitHeight = id === 'prisma' ? size * 0.74 : size * 0.56;

  return (
    <View
      accessibilityLabel={s.rarity + ' VORQYNE ajándék: ' + id}
      style={{
        width: size, height: size, borderRadius: radius,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: s.halo, shadowOpacity: 0.76,
        shadowRadius: size * 0.3, shadowOffset: { width: 0, height: 0 },
        elevation: 12,
      }}
    >
      <LinearGradient
        colors={[s.deep, '#171329', '#080B16']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute', width: size, height: size, borderRadius: radius,
          borderWidth: 1.5, borderColor: s.accent + 'EE', overflow: 'hidden',
        }}
      />
      <Animated.View style={{
        position: 'absolute', width: orbitWidth, height: orbitHeight,
        borderRadius: size, borderWidth: Math.max(1, size * 0.022),
        borderColor: s.accent + 'AA', transform: [{ rotate }],
      }}>
        <View style={{
          position: 'absolute', top: size * 0.015, left: '44%',
          width: size * 0.13, height: size * 0.13, borderRadius: size,
          backgroundColor: s.accent, shadowColor: s.accent, shadowOpacity: 1,
          shadowRadius: size * 0.15, elevation: 6,
        }} />
      </Animated.View>
      <Animated.View style={{
        position: 'absolute', width: size * 0.7, height: size * 0.7,
        borderRadius: size, borderWidth: 1, borderColor: '#FFFFFF42',
        transform: [{ rotate: reverseRotate }, { scale: glowScale }],
      }} />
      {id === 'prisma' && <View style={{ position:'absolute', width:size*.55, height:size*.55, borderWidth:1.5, borderColor:s.accent+'88', transform:[{rotate:'45deg'}], borderRadius:size*.08 }}/>}
      {id === 'velocity' && <View pointerEvents="none" style={{position:'absolute',left:size*.08,top:size*.25,width:size*.23,height:1.5,backgroundColor:s.accent,opacity:.8,transform:[{rotate:'-24deg'}]}}/>}
      {id === 'nexus' && <View pointerEvents="none" style={{position:'absolute',right:size*.1,bottom:size*.22,width:size*.14,height:size*.14,borderRadius:size,borderWidth:1.5,borderColor:s.accent}}/>}
      <Animated.View style={{
        width: size * 0.72, height: size * 0.72, borderRadius: size,
        alignItems: 'center', justifyContent: 'center',
        transform: [{ scale: iconScale }],
      }}>
        <LinearGradient
          colors={[s.accent + '55', s.deep + 'AA', '#080B16DD']}
          style={{
            position: 'absolute', width: '100%', height: '100%',
            borderRadius: size, borderWidth: 1.2, borderColor: s.accent + '88',
          }}
        />
        <Ionicons name={s.icon as any} size={size * 0.45} color={s.accent} />
      </Animated.View>
      <Animated.View style={{
        position: 'absolute', top: size * 0.07, right: size * 0.07,
        width: size * 0.27, height: size * 0.27, borderRadius: size,
        backgroundColor: '#080B16', borderWidth: 1.2, borderColor: s.accent,
        alignItems: 'center', justifyContent: 'center', opacity: sparkleOpacity,
      }}>
        <Ionicons name={s.detail as any} size={size * 0.15} color={s.accent} />
      </Animated.View>
      <Animated.View style={{
        position: 'absolute', bottom: size * 0.1, left: size * 0.12,
        width: size * 0.075, height: size * 0.075, borderRadius: size,
        backgroundColor: '#FFFFFF', opacity: sparkleOpacity,
        shadowColor: s.accent, shadowOpacity: 1, shadowRadius: size * 0.12,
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
