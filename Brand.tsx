import React from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Defs,
  Ellipse,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { C } from '@/lib/theme';

/**
 * Shared VORQYNE glass-neon emblem.
 * Keeping the mark as vector artwork makes it crisp at every screen density.
 */
export function BrandMark({ size = 54 }: { size?: number }) {
  return (
    <View
      accessible
      accessibilityLabel="VORQYNE embléma"
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={size} height={size} viewBox="0 0 128 128">
        <Defs>
          <SvgLinearGradient id="vorqyneOrbit" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FF62DB" />
            <Stop offset="48%" stopColor="#A44BFF" />
            <Stop offset="100%" stopColor="#27D9FF" />
          </SvgLinearGradient>
          <SvgLinearGradient id="vorqyneGlass" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFE8FF" />
            <Stop offset="22%" stopColor="#E85DFF" />
            <Stop offset="53%" stopColor="#963DFA" />
            <Stop offset="78%" stopColor="#397EFF" />
            <Stop offset="100%" stopColor="#64F2FF" />
          </SvgLinearGradient>
          <SvgLinearGradient id="vorqyneShine" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.12" />
          </SvgLinearGradient>
        </Defs>

        <Ellipse cx="64" cy="64" rx="54" ry="54" fill="#090513" fillOpacity="0.2" />
        <Path
          d="M17 49 C25 20 44 9 64 9 C84 9 103 20 111 49"
          fill="none"
          stroke="url(#vorqyneOrbit)"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.68"
        />
        <Path
          d="M12 82 C27 105 47 118 64 118 C81 118 101 105 116 82"
          fill="none"
          stroke="url(#vorqyneOrbit)"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.9"
        />
        <Path
          d="M28 27 L45 27 L64 77 L83 27 L100 27 L73 94 C70 102 67 106 64 106 C61 106 58 102 55 94 Z"
          fill="none"
          stroke="#D64BFF"
          strokeWidth="16"
          strokeOpacity="0.19"
          strokeLinejoin="round"
        />
        <Path
          d="M28 27 L45 27 L64 77 L83 27 L100 27 L73 94 C70 102 67 106 64 106 C61 106 58 102 55 94 Z"
          fill="url(#vorqyneGlass)"
          stroke="#FCEEFF"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <Path
          d="M45 28 L64 77 L83 28"
          fill="none"
          stroke="url(#vorqyneShine)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.76"
        />
        <Path
          d="M56 94 C59 101 62 104 64 104 C66 104 69 101 72 94"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.8"
        />
        <Ellipse cx="17" cy="83" rx="2.2" ry="2.2" fill="#FF85E9" />
        <Ellipse cx="111" cy="83" rx="2.2" ry="2.2" fill="#5EEBFF" />
      </Svg>
    </View>
  );
}

export function Wordmark({
  small = false,
  compact = false,
}: {
  small?: boolean;
  compact?: boolean;
}) {
  const fontSize = compact ? 12 : small ? 19 : 30;
  const letterSpacing = compact ? 2 : small ? 2.8 : 4.1;

  return (
    <View style={{ alignItems: 'center' }}>
      <Text
        style={{
          color: '#FBF8FF',
          fontSize,
          lineHeight: fontSize * 1.24,
          fontWeight: '600',
          letterSpacing,
          textShadowColor: '#B94EFF',
          textShadowOffset: { width: 0, height: 0 },
          textShadowRadius: compact ? 5 : small ? 8 : 13,
        }}
      >
        VORQYNE<Text style={{ fontSize: Math.max(6, fontSize * 0.28), fontWeight: '500' }}>™</Text>
      </Text>
      {!small && !compact && (
        <Text
          style={{
            color: '#D9CBEA',
            fontSize: 8.5,
            fontWeight: '600',
            letterSpacing: 2.5,
            marginTop: 6,
          }}
        >
          CREATE · CONNECT · INSPIRE
        </Text>
      )}
    </View>
  );
}

export function CoinMark({ size = 24 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <LinearGradient
        colors={['#FFF0A8', '#F6BD43', '#B97718']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: size * 0.78,
          height: size * 0.78,
          borderRadius: size * 0.2,
          transform: [{ rotate: '45deg' }],
          borderWidth: 1.4,
          borderColor: '#FFE7A3',
          shadowColor: '#D99B2B',
          shadowOpacity: 0.5,
          shadowRadius: size * 0.22,
          shadowOffset: { width: 0, height: 1 },
          elevation: 4,
        }}
      />
      <Text
        style={{
          position: 'absolute',
          color: '#542B16',
          fontSize: size * 0.62,
          fontWeight: '900',
          fontStyle: 'italic',
          lineHeight: size * 0.75,
          textShadowColor: '#FFF0A8',
          textShadowRadius: 2,
        }}
      >
        V
      </Text>
    </View>
  );
}
