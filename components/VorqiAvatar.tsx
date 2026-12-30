import {C} from '@/lib/theme';
import React, { useEffect, useRef } from 'react';
import { Animated, Image, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
  state = 'idle',
  size = 96,
  style,
}: {
  state?: VorqiAvatarState;
  size?: number;
  style?: ViewStyle;
}) {
  // Gemini dizájn: pulzáló cián-magenta-lila gyűrű JS animációval,
  // natív nézet nélkül. Állapotok: idle / listening / thinking.
  const pulse = useRef(new Animated.Value(0)).current;
  const orbit = useRef(new Animated.Value(0)).current;
  const listening = state === 'listening' || state === 'speaking';
  const thinking = state === 'thinking' || state === 'typing';
  const active = listening || thinking;
  useEffect(() => {
    const halfCycle = listening ? 700 : thinking ? 900 : 1600; // idle: 3.2s Gemini ciklus
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: halfCycle, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: halfCycle, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [listening, thinking, pulse]);
  useEffect(() => {
    if (!thinking) { orbit.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(orbit, { toValue: 1, duration: 1800, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [thinking, orbit]);
  const ring = Math.max(2, size * 0.035);
  const dot = Math.max(5, size * 0.075);
  return (
    <VorqiErrorBoundary fallback={<View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor:C.panel2 }, style]} />}>
      <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, shadowColor: thinking ? '#EC4899' : '#9D4EDD', shadowOpacity: 0.85, shadowRadius: size * 0.16, elevation: 10, transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, listening ? 1.055 : thinking ? 1.035 : 1.018] }) }] }, style]}>
        <LinearGradient colors={['#22D3EE', '#9D4EDD', '#EC4899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: size / 2, padding: ring }}>
          <View style={{ flex: 1, borderRadius: size / 2, padding: Math.max(1, size * 0.018), backgroundColor: '#070B19' }}>
            <Image
              source={vorqiAvatarArtwork as any}
              resizeMode="cover"
              accessibilityLabel="VORQI avatar"
              style={{ width: '100%', height: '100%', borderRadius: size / 2 } as any}
            />
          </View>
        </LinearGradient>
        {thinking ? (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, transform: [{ rotate: orbit.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
            <View style={{ position: 'absolute', top: -dot / 3, left: size / 2 - dot / 2, width: dot, height: dot, borderRadius: dot / 2, backgroundColor: '#22D3EE', shadowColor: '#22D3EE', shadowOpacity: 1, shadowRadius: 8 }} />
            <View style={{ position: 'absolute', bottom: -dot / 3, left: size / 2 - dot / 2, width: dot, height: dot, borderRadius: dot / 2, backgroundColor: '#EC4899', shadowColor: '#EC4899', shadowOpacity: 1, shadowRadius: 8 }} />
          </Animated.View>
        ) : null}
        {listening ? <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -4, left: -4, right: -4, bottom: -4, borderRadius: size / 2 + 4, borderWidth: 1.5, borderColor: 'rgba(34,211,238,0.75)', opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.9] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.045] }) }] }} /> : null}
      </Animated.View>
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
            backgroundColor: ['#22D3EE','#9D4EDD','#EC4899'][i % 3],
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
