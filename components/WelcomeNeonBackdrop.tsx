import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

type RingProps = {
  width: number;
  height: number;
  color: string;
  rotation: string;
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
};

function NeonRing({ width, height, color, rotation, left, right, top, bottom }: RingProps) {
  const position = { position: 'absolute' as const, width, height, borderRadius: 999, transform: [{ rotate: rotation }] as const };
  return (
    <>
      <View
        style={[
          position,
          { left, right, top, bottom, borderWidth: 17, borderColor: color, opacity: 0.13,
            shadowColor: color, shadowOpacity: 0.7, shadowRadius: 28, elevation: 7 },
        ]}
      />
      <View
        style={[
          position,
          { left, right, top, bottom, borderWidth: 3, borderColor: color, opacity: 0.72,
            shadowColor: color, shadowOpacity: 0.85, shadowRadius: 13, elevation: 4 },
        ]}
      />
    </>
  );
}

export default function WelcomeNeonBackdrop() {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}
    >
      <LinearGradient
        colors={['#090513', '#080514', '#070510', '#0A0618']}
        locations={[0, 0.32, 0.7, 1]}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
      />

      <LinearGradient
        colors={['transparent', '#D91BC8', '#8A27F0', 'transparent']}
        locations={[0, 0.36, 0.67, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute', width: 300, height: 520, left: -205, top: -105,
          borderRadius: 260, opacity: 0.48, transform: [{ rotate: '29deg' }],
        }}
      />
      <LinearGradient
        colors={['transparent', '#165DFF', '#1BC8F2', 'transparent']}
        locations={[0, 0.38, 0.68, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute', width: 270, height: 460, left: -210, top: 280,
          borderRadius: 230, opacity: 0.4, transform: [{ rotate: '-22deg' }],
        }}
      />
      <LinearGradient
        colors={['transparent', '#E522D0', '#8B31F3', 'transparent']}
        locations={[0, 0.35, 0.7, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute', width: 330, height: 540, right: -230, top: 130,
          borderRadius: 270, opacity: 0.4, transform: [{ rotate: '23deg' }],
        }}
      />
      <LinearGradient
        colors={['transparent', '#1B64FF', '#E323CB', 'transparent']}
        locations={[0, 0.34, 0.7, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute', width: 330, height: 490, right: -245, bottom: -180,
          borderRadius: 245, opacity: 0.42, transform: [{ rotate: '-26deg' }],
        }}
      />

      <NeonRing left={-255} top={-115} width={480} height={390} color="#E62BD2" rotation="27deg" />
      <NeonRing right={-285} top={285} width={480} height={500} color="#3159F8" rotation="-23deg" />
      <NeonRing left={-275} bottom={80} width={500} height={410} color="#DB24D3" rotation="-25deg" />
      <NeonRing right={-285} bottom={-215} width={520} height={430} color="#1B9BFF" rotation="22deg" />

      <LinearGradient
        colors={['rgba(7,5,16,0.03)', 'rgba(7,5,16,0.58)', 'rgba(7,5,16,0.14)']}
        locations={[0, 0.52, 1]}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
      />
    </View>
  );
}
