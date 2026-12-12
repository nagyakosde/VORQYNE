import React from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';

export function BrandMark({ size = 54 }: { size?: number }) {
  const strokeWidth = size * 0.19;
  const strokeHeight = size * 0.76;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: size * 1.08,
          height: size * 0.34,
          top: size * 0.42,
          borderRadius: size,
          backgroundColor: '#B92CFF22',
          shadowColor: '#D72DFF',
          shadowOpacity: 0.75,
          shadowRadius: size * 0.24,
          elevation: 8,
        }}
      />
      <LinearGradient
        colors={['#FF4BC4', '#E02DCA', '#9A45FF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute',
          left: size * 0.27,
          top: size * 0.11,
          width: strokeWidth,
          height: strokeHeight,
          borderRadius: strokeWidth,
          transform: [{ rotate: '-27deg' }],
          shadowColor: '#F32BC1',
          shadowOpacity: 0.75,
          shadowRadius: size * 0.16,
          elevation: 7,
        }}
      />
      <LinearGradient
        colors={['#B64AFF', '#7055FF', '#278BFF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute',
          right: size * 0.27,
          top: size * 0.11,
          width: strokeWidth,
          height: strokeHeight,
          borderRadius: strokeWidth,
          transform: [{ rotate: '27deg' }],
          shadowColor: '#4673FF',
          shadowOpacity: 0.75,
          shadowRadius: size * 0.16,
          elevation: 7,
        }}
      />
    </View>
  );
}

export function Wordmark({ small = false }: { small?: boolean }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text
        style={{
          color: C.white,
          fontSize: small ? 20 : 32,
          fontWeight: '900',
          letterSpacing: small ? 2.4 : 4.2,
          textShadowColor: '#C333FF',
          textShadowRadius: small ? 7 : 12,
        }}
      >
        VORQYNE<Text style={{ fontSize: small ? 8 : 10 }}>™</Text>
      </Text>
      {!small && (
        <Text style={{ color: '#D9CBEA', fontSize: 9, letterSpacing: 3.1, marginTop: 6 }}>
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
