import React, { useEffect, useRef } from 'react';
import { Animated, Image, View } from 'react-native';

const artwork: Record<string, any> = {
  aether: require('../assets/gifts/aether.jpg'),
  prisma: require('../assets/gifts/prisma.jpg'),
  ignis: require('../assets/gifts/ignis.jpg'),
  velocity: require('../assets/gifts/velocity.jpg'),
  noctis: require('../assets/gifts/noctis.jpg'),
  nexus: require('../assets/gifts/nexus.jpg'),
};

const styles: Record<string, { accent: string; rarity: string }> = {
  aether: { accent: '#C77DFF', rarity: 'PREMIUM' },
  prisma: { accent: '#78DFFF', rarity: 'PREMIUM' },
  ignis: { accent: '#FF8B42', rarity: 'EPIC' },
  velocity: { accent: '#36B8FF', rarity: 'EPIC' },
  noctis: { accent: '#A99AFF', rarity: 'LEGENDARY' },
  nexus: { accent: '#D05CFF', rarity: 'LEGENDARY' },
};

export function GiftArtwork({ id, size = 96 }: { id: string; size?: number }) {
  const key = artwork[id] ? id : 'aether';
  const style = styles[key];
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
        width: size, height: size,
        alignItems: 'center', justifyContent: 'center',
        transform: [{ scale }],
        shadowColor: style.accent, shadowOpacity: 0.58,
        shadowRadius: size * 0.2, shadowOffset: { width: 0, height: 0 },
        elevation: 10,
      }}
    >
      <Image
        source={artwork[key]}
        resizeMode="cover"
        style={{ width: '100%', height: '100%', borderRadius: size * 0.16 }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute', left: 2, right: 2, top: 2, bottom: 2,
          borderRadius: size * 0.16, borderWidth: 1,
          borderColor: style.accent + '70',
        }}
      />
    </Animated.View>
  );
}

export function giftAccent(id: string) {
  return styles[id]?.accent ?? '#C77DFF';
}

export function giftRarity(id: string) {
  return styles[id]?.rarity ?? 'PREMIUM';
}
