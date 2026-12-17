import React from 'react';
import { View, Text, Image } from 'react-native';
import { productLogo } from './components/ProductLogo';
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
  return <Image source={productLogo} accessibilityLabel="VORQYNE embléma" style={{ width: size, height: size }} resizeMode="contain" />;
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
