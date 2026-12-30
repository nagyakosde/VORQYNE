import React from 'react';
import { View, Text, Image } from 'react-native';
import { productLogo } from './components/ProductLogo';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { C } from '@/lib/theme';

/**
 * Shared VORQYNE glass-neon emblem.
 * Keeping the mark as vector artwork makes it crisp at every screen density.
 */
export function BrandMark({ size = 54 }: { size?: number }) {
  return <Image source={productLogo} accessibilityLabel="VORQYNE embléma" style={{ width: size, height: size }} resizeMode="contain" />;
}

export function Wordmark({
  small = false,
  compact = false,
}: {
  small?: boolean;
  compact?: boolean;
}) {
  const fontSize = compact ? 17 : small ? 22 : 30;
  const width = Math.ceil(fontSize * 5.55);
  const height = Math.ceil(fontSize * 1.28);
  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} accessibilityLabel="VORQYNE">
        <Defs>
          <SvgLinearGradient id="vorqyneWordmark" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#FF2E93" />
            <Stop offset="0.45" stopColor="#9D4EDD" />
            <Stop offset="1" stopColor="#00E5FF" />
          </SvgLinearGradient>
        </Defs>
        <SvgText x={width / 2} y={fontSize} textAnchor="middle" fontSize={fontSize} fontWeight="900" letterSpacing={compact ? 0.4 : 1} fill="url(#vorqyneWordmark)">VORQYNE</SvgText>
      </Svg>
      {!small && !compact && (
        <Text style={{ color: '#D9CBEA', fontSize: 8.5, fontWeight: '600', letterSpacing: 2.5, marginTop: 2 }}>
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
