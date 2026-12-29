import {C} from '@/lib/theme';
import React, { useEffect, useRef } from 'react';
import { Animated, Image, View, ViewStyle } from 'react-native';
import { vorqiAvatarArtwork } from './VorqiAvatarArtwork';
import type { VorqiAvatarState } from '@/lib/vorqi';

/**
 * VORQI avatar és hanghullám JS-ből rajzolva. A natív nézetek
 * (modules/vorqi) mountolása a 0.4.0 APK-ban natív összeomlást
 * okozott, ezért nem használjuk őket; a natív modul függvényei
 * (csevegés, hang) ettől függetlenül működnek. Logót nem rajzolunk újra.
 */

/** Hibahatár: VORQI hiba esetén a tartalék jelenik meg, az app nem omlik. */
export class VorqiErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { /* VORQI hiba nem viheti el a feedet */ }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function VorqiAvatarView({
  size = 96,
  style,
}: {
  state?: VorqiAvatarState;
  size?: number;
  style?: ViewStyle;
}) {
  // Avatar képelemként, natív nézet nélkül (a natív nézet mountolása
  // a 0.4.0 APK-ban natív összeomlást okozott). Jóváhagyott előnézet
  // alapján, 2026-12-24.
  return (
    <VorqiErrorBoundary fallback={<View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor:C.panel2 }, style]} />}>
      <Image
        source={vorqiAvatarArtwork as any}
        resizeMode="contain"
        accessibilityLabel="VORQI avatar"
        style={[{ width: size, height: size }, style] as any}
      />
    </VorqiErrorBoundary>
  );
}

const BAR_HEIGHTS = [0.35, 0.65, 1, 0.55, 0.85, 0.45, 0.7];

export function VorqiWaveView({
  phase = 'idle',
  compact = false,
  style,
}: {
  phase?: string;
  compact?: boolean;
  style?: ViewStyle;
}) {
  const anim = useRef(new Animated.Value(0)).current;
  const active = phase === 'listening' || phase === 'speaking';
  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 420, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 420, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, anim]);

  const maxH = compact ? 22 : 56;
  const barW = compact ? 4 : 7;
  return (
    <View
      style={[
        { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: compact ? 3 : 6, height: maxH + 8 },
        style,
      ]}
    >
      {BAR_HEIGHTS.map((h, i) => (
        <Animated.View
          key={i}
          style={{
            width: barW,
            height: maxH * h,
            borderRadius: 99,
            backgroundColor: i % 2 ? '#FF55B8' : '#52E5F2',
            opacity: active ? 1 : 0.45,
            transform: [
              {
                scaleY: active
                  ? anim.interpolate({ inputRange: [0, 1], outputRange: [0.55 + (i % 3) * 0.15, 1.15 - (i % 3) * 0.12] })
                  : 1,
              },
            ],
          }}
        />
      ))}
    </View>
  );
}
