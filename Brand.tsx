import React from 'react';
import { View, Text, Image } from 'react-native';
import { productLogo } from './components/ProductLogo';
import { vorqyneCoinArtwork } from './components/VorqyneCoinArtwork';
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
  return <Image source={vorqyneCoinArtwork} accessibilityLabel="VORQYNE COIN" style={{ width: size, height: size }} resizeMode="contain" />;
}
