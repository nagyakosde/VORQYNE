import React, { useEffect, useRef } from 'react';
import { Animated, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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

const STATE_RING: Record<VorqiAvatarState, [string, string]> = {
  idle: ['#FF55B8', '#536DFF'],
  listening: ['#52E5F2', '#7B2CFF'],
  typing: ['#D86BFF', '#FF55B8'],
  speaking: ['#52E5F2', '#FF55B8'],
  done: ['#43E6B0', '#536DFF'],
};

export function VorqiAvatarView({
  state = 'idle',
  size = 96,
  style,
}: {
  state?: VorqiAvatarState;
  size?: number;
  style?: ViewStyle;
}) {
  const ring = STATE_RING[state] ?? STATE_RING.idle;
  const fallback = (
    <LinearGradient
      colors={ring}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ width: size, height: size, borderRadius: size / 2, padding: Math.max(2, size * 0.035) }, style]}
    >
      <View
        style={{
          flex: 1,
          borderRadius: size / 2,
          backgroundColor: '#120A2E',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: '#FBF9FF', fontWeight: '900', fontSize: Math.max(8, size * 0.17), letterSpacing: 0.5 }}>
          VORQI
        </Text>
        <View style={{ flexDirection: 'row', gap: Math.max(2, size * 0.045), marginTop: size * 0.05 }}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={{
                width: Math.max(3, size * 0.055),
                height: Math.max(3, size * 0.055),
                borderRadius: 99,
                backgroundColor: state === 'typing' ? '#FF55B8' : '#52E5F2',
                opacity: state === 'typing' ? 1 : 0.55,
              }}
            />
          ))}
        </View>
      </View>
    </LinearGradient>
  );
  // Natív avatar nézet szándékosan nincs az indulási útban: a 0.4.0
  // APK-ban a natív nézet mountolása natív összeomlást okozott
  // bejelentkezés után (S23, 2026-12-24). JS avatar marad, amíg a
  // natív nézet eszközön bizonyítva nem működik.
  return fallback;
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
