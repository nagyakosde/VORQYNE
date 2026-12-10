import React, { useEffect, useRef } from 'react';
import { Animated, Image, View } from 'react-native';

const atlas = require('../assets/gifts/gift-atlas.jpg');
const positions: Record<string, { column: number; row: number; accent: string; rarity: string }> = {
  aether: { column: 0, row: 0, accent: '#C77DFF', rarity: 'PREMIUM' },
  prisma: { column: 1, row: 0, accent: '#78DFFF', rarity: 'PREMIUM' },
  ignis: { column: 2, row: 0, accent: '#FF8B42', rarity: 'EPIC' },
  velocity: { column: 0, row: 1, accent: '#36B8FF', rarity: 'EPIC' },
  noctis: { column: 1, row: 1, accent: '#A99AFF', rarity: 'LEGENDARY' },
  nexus: { column: 2, row: 1, accent: '#D05CFF', rarity: 'LEGENDARY' },
};

export function GiftArtwork({ id, size = 96 }: { id: string; size?: number }) {
  const key = positions[id] ? id : 'aether';
  const style = positions[key];
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1500, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 1500, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1.025] });
  return (
    <Animated.View
      accessibilityRole="image"
      accessibilityLabel={style.rarity + ' VORQYNE ajándék: ' + key}
      style={{
        width: size, height: size, overflow: 'hidden',
        alignItems: 'center', justifyContent: 'center',
        transform: [{ scale }],
        shadowColor: style.accent, shadowOpacity: 0.58,
        shadowRadius: size * 0.2, shadowOffset: { width: 0, height: 0 },
        elevation: 10,
      }}
    >
      <Image
        source={atlas}
        resizeMode="stretch"
        style={{
          position: 'absolute', width: size * 3, height: size * 2,
          left: -style.column * size, top: -style.row * size,
        }}
      />
      <View pointerEvents="none" style={{
        position: 'absolute', left: 2, right: 2, top: 2, bottom: 2,
        borderRadius: size * 0.16, borderWidth: 1, borderColor: style.accent + '70',
      }} />
    </Animated.View>
  );
}

export function giftAccent(id: string) {
  return positions[id]?.accent ?? '#C77DFF';
}

export function giftRarity(id: string) {
  return positions[id]?.rarity ?? 'PREMIUM';
}
