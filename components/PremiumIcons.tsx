import React, { useId } from 'react';
import { View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, RadialGradient, Stop } from 'react-native-svg';
import { resolveIcon } from './icons/registry';
import { normalizeIconName } from './icons/aliases';
import { glassStops, toneStops } from './icons/tokens';
import type { IconTone, PremiumIconName } from './icons/types';

// Rétegelt ikonrendszer (Ákos kérése, 2026-12-29):
// - minden ikon külön modulban él: components/icons/<Nev>Icon.tsx
// - a név -> ikon térkép egyetlen helyen van: components/icons/registry.ts
// - ez a fájl csak a közös keretréteg (gradiens, halo, fényfolt);
//   ikon-geometria nincs benne, ezért egyetlen pici ikon módosításához
//   csak annak az ikonnak a fájlját kell érinteni, mást nem.
// A kinézet változatlanul a jóváhagyott modern három témás dizájn.

export type { PremiumIconName };

type Props = {
  name: PremiumIconName;
  size?: number;
  active?: boolean;
  tone?: IconTone;
};

export function PremiumIcon({ name, size = 30, active = false, tone = 'pink' }: Props) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `pi${rawId}`, haloId = `ph${rawId}`;
  const stops = active || tone === 'white' || name === 'heart' ? toneStops[tone] : glassStops;
  const Shape = resolveIcon(name);
  return (
    <View pointerEvents="none" style={{ width: size, height: size, shadowColor: active ? stops[1] : '#F5C563', shadowOpacity: active ? 0.75 : 0.45, shadowRadius: 7, shadowOffset: { width: 0, height: 0 } }}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={stops[0]} /><Stop offset="0.55" stopColor={stops[1]} /><Stop offset="1" stopColor={stops[2]} />
          </LinearGradient>
          <RadialGradient id={haloId} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={stops[1]} stopOpacity={active ? 0.5 : 0.3} /><Stop offset="1" stopColor={stops[1]} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="24" cy="24" r="23" fill={`url(#${haloId})`} />
        <G opacity={active || tone === 'white' ? 1 : 0.92}>
          <Shape fill={`url(#${gradId})`} detail="#FFFFFF" variant={name} />
        </G>
        <Ellipse cx="17" cy="12" rx="9" ry="5" fill="#FFFFFF" opacity={name === 'search' ? 0.25 : 0.32} transform="rotate(-24 17 12)" />
      </Svg>
    </View>
  );
}

// Drop-in csere az Ionicons helyett: minden régi ikonnév a registryn
// keresztül a saját külön moduljában élő prémium geometriát kapja.
export function PremiumIonicon({ name, size = 24, color, style, onPress }: { name: string; size?: number; color?: string; style?: ViewStyle; onPress?: () => void }) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `px${rawId}`;
  const key = normalizeIconName(String(name || 'sparkles'));
  const stops: [string, string, string] = color === '#FFFFFF' || color === 'white'
    ? ['#FFFFFF', '#F0D9A0', '#D9A83C'] : ['#F0D9A0', '#F5C563', '#8A6D2F'];
  const Shape = resolveIcon(key);
  return (
    <View pointerEvents={onPress ? 'auto' : 'none'} onTouchEnd={onPress} style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={stops[0]} /><Stop offset="0.55" stopColor={stops[1]} /><Stop offset="1" stopColor={stops[2]} />
          </LinearGradient>
        </Defs>
        <Shape fill={`url(#${gradId})`} detail={color === '#FFFFFF' || color === 'white' ? '#FFFFFF' : '#141830'} variant={key} />
      </Svg>
    </View>
  );
}
