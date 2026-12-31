import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { ownerNeonAuraArtwork, ownerNeonAuraGlow } from './OwnerFrameArtwork';

// OWNER Neon Aura: Ákos Gemini referencia artworkje ténylegesen beépítve,
// fehér háttér és belső fehér kör átlátszóra eltávolítva. Bal magenta,
// fent lila, jobb kék, lent cián; szikrák és füstös fénycsíkok az
// eredeti képről. Belső gyűrű stabil, csak a külső glow-réteg forog
// végtelenül (360° / 12 mp, lineáris, varrat/vágás/ismétlés nélkül)
// és pulzál. Verified badge nincs beleégetve, külön overlay marad.
export default function OwnerNeonAuraFrame({ size = 44 }: { size?: number }) {
  const rotate = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => { if (alive) setReducedMotion(!!value); })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => setReducedMotion(!!value));
    return () => { alive = false; sub?.remove?.(); };
  }, []);

  useEffect(() => {
    if (reducedMotion) { rotate.setValue(0); pulse.setValue(0.5); return; }
    const spin = Animated.loop(
      Animated.timing(rotate, { toValue: 1, duration: 12000, easing: Easing.linear, useNativeDriver: true }),
    );
    const breathing = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    spin.start(); breathing.start();
    return () => { spin.stop(); breathing.stop(); };
  }, [reducedMotion, rotate, pulse]);

  // Artwork belső átlátszó köre a kép ~53%-a, így 1.9x méretnél
  // pontosan az avatar köré illeszkedik, glow kívülre terjed.
  const box = Math.round(size * 1.9);
  const offset = (size - box) / 2;
  const rotation = rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.95] });

  return (
    <View
      pointerEvents="none"
      accessibilityLabel="OWNER neon keret"
      style={{ position: 'absolute', left: offset, top: offset, width: box, height: box, overflow: 'visible' }}
    >
      <ExpoImage
        source={ownerNeonAuraArtwork as any}
        contentFit="contain"
        style={{ position: 'absolute', left: 0, top: 0, width: box, height: box, backgroundColor: 'transparent' }}
      />
      <Animated.View
        style={{
          position: 'absolute', left: 0, top: 0, width: box, height: box,
          opacity: glowOpacity, transform: [{ rotate: rotation }], overflow: 'visible',
        }}
      >
        <ExpoImage
          source={ownerNeonAuraGlow as any}
          contentFit="contain"
          style={{ width: box, height: box, backgroundColor: 'transparent' }}
        />
      </Animated.View>
    </View>
  );
}
