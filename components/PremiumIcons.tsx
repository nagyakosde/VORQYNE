import React, { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

// Ákos által jóváhagyott prémium ikon-készlet (2026-12-26): közel 3D
// üveg/neon hatású vektoros ikonok, keret nélkül, lágy fénnyel.
// Ajándék ikon szándékosan nincs benne: ajándék csak LIVE adásban küldhető.

export type PremiumIconName =
  | 'heart'
  | 'comment'
  | 'bookmark'
  | 'share'
  | 'edit'
  | 'search'
  | 'home'
  | 'compass'
  | 'play'
  | 'profile'
  | 'plus';

type Props = {
  name: PremiumIconName;
  size?: number;
  active?: boolean;
  tone?: 'pink' | 'cyan' | 'purple' | 'white';
};

const toneStops: Record<NonNullable<Props['tone']>, [string, string, string]> = {
  pink: ['#FF7AD9', '#F02BAF', '#8B3DFF'],
  cyan: ['#7DEBFF', '#2E9CF6', '#8B3DFF'],
  purple: ['#D8B4FE', '#8B3DFF', '#2E7CF6'],
  white: ['#FFFFFF', '#F3EFFF', '#C9B8FF'],
};

const glassStops: [string, string, string] = ['#F0ABFC', '#A855F7', '#6366F1'];

function shape(name: PremiumIconName, fill: string, detail: string) {
  switch (name) {
    case 'heart':
      return <Path d="M24 41C10.5 31.5 5 23.5 5 15.8 5 9.4 9.6 5 15.2 5c3.8 0 7.2 2.3 8.8 5.8C25.6 7.3 29 5 32.8 5 38.4 5 43 9.4 43 15.8 43 23.5 37.5 31.5 24 41Z" fill={fill} />;
    case 'comment':
      return (
        <>
          <Path d="M11 5h26a7 7 0 0 1 7 7v17a7 7 0 0 1-7 7H23l-11 8v-8h-1a7 7 0 0 1-7-7V12a7 7 0 0 1 7-7Z" fill={fill} />
          <Circle cx="16" cy="20.5" r="2.7" fill={detail} />
          <Circle cx="24" cy="20.5" r="2.7" fill={detail} />
          <Circle cx="32" cy="20.5" r="2.7" fill={detail} />
        </>
      );
    case 'bookmark':
      return <Path d="M14 4h20a2 2 0 0 1 2 2v38l-12-8.4L12 44V6a2 2 0 0 1 2-2Z" fill={fill} />;
    case 'share':
      return <Path d="M37 6l9 11-9 11v-7.2C26.5 21.6 18.6 27.4 13 40c-.7-14.5 7-25.4 24-26.6V6Z" fill={fill} />;
    case 'edit':
      return (
        <>
          <Rect x="6" y="12" width="30" height="30" rx="8" fill={fill} opacity="0.45" />
          <Path d="M35.5 4.5 43.5 12.5 25 31l-11 2.4L16.4 22.4Z" fill={fill} />
          <Path d="M31.8 8.2l8 8-3.4 3.4-8-8Z" fill={detail} opacity="0.85" />
        </>
      );
    case 'search':
      return (
        <>
          <Circle cx="21" cy="21" r="13" fill="none" stroke={fill} strokeWidth="5.5" />
          <Path d="M31.5 31.5 42 42" stroke={fill} strokeWidth="6" strokeLinecap="round" />
        </>
      );
    case 'home':
      return <Path d="M24 4 45 22h-6.5v19a2 2 0 0 1-2 2H29V29.5H19V43h-7.5a2 2 0 0 1-2-2V22H3Z" fill={fill} />;
    case 'compass':
      return (
        <>
          <Circle cx="24" cy="24" r="19" fill={fill} opacity="0.4" />
          <Circle cx="24" cy="24" r="19" fill="none" stroke={fill} strokeWidth="3" />
          <Path d="M33 15 27.5 27.5 15 33l5.5-12.5Z" fill={fill} />
          <Circle cx="24" cy="24" r="2.6" fill={detail} />
        </>
      );
    case 'play':
      return (
        <>
          <Circle cx="24" cy="24" r="19" fill={fill} opacity="0.4" />
          <Circle cx="24" cy="24" r="19" fill="none" stroke={fill} strokeWidth="3" />
          <Path d="M20 15.5 35.5 24 20 32.5Z" fill={fill} />
        </>
      );
    case 'profile':
      return (
        <>
          <Circle cx="24" cy="15.5" r="8.5" fill={fill} />
          <Path d="M7 43c1.8-9.5 8.6-14 17-14s15.2 4.5 17 14Z" fill={fill} />
        </>
      );
    case 'plus':
      return <Path d="M21 7h6v14h14v6H27v14h-6V27H7v-6h14Z" fill={fill} />;
  }
}

export function PremiumIcon({ name, size = 30, active = false, tone = 'pink' }: Props) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `pi${rawId}`;
  const haloId = `ph${rawId}`;
  const stops = active || tone === 'white' || name === 'heart' ? toneStops[tone] : glassStops;
  const detail = '#FFFFFF';
  return (
    <View
      pointerEvents="none"
      style={{
        width: size,
        height: size,
        shadowColor: active ? stops[1] : '#8B3DFF',
        shadowOpacity: active ? 0.75 : 0.45,
        shadowRadius: 7,
        shadowOffset: { width: 0, height: 0 },
      }}
    >
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={stops[0]} />
            <Stop offset="0.55" stopColor={stops[1]} />
            <Stop offset="1" stopColor={stops[2]} />
          </LinearGradient>
          <RadialGradient id={haloId} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={stops[1]} stopOpacity={active ? 0.5 : 0.3} />
            <Stop offset="1" stopColor={stops[1]} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="24" cy="24" r="23" fill={`url(#${haloId})`} />
        <G opacity={active || tone === 'white' ? 1 : 0.88}>{shape(name, `url(#${gradId})`, detail)}</G>
        <Ellipse cx="17" cy="12" rx="9" ry="5" fill="#FFFFFF" opacity={name === 'search' ? 0.25 : 0.38} transform="rotate(-24 17 12)" />
      </Svg>
    </View>
  );
}
