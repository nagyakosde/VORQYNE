import React, { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const creatorStyles = [
  { skin: '#E8B99D', hair: '#2A1930', shirt: '#7436CE', eye: '#34212C', glow: ['#3A125F', '#122142', '#07121F'] as const },
  { skin: '#C98969', hair: '#171A2B', shirt: '#116E8B', eye: '#211A25', glow: ['#102B57', '#112039', '#07121F'] as const },
  { skin: '#F0C6A7', hair: '#6A3028', shirt: '#9B2E79', eye: '#392126', glow: ['#581B55', '#251546', '#081322'] as const },
];

type Props = { onPress: () => void };

export default function CreatorVideoPreview({ onPress }: Props) {
  const [person] = useState(() => creatorStyles[Math.floor(Math.random() * creatorStyles.length)]);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      accessibilityRole="button"
      accessibilityLabel="Alkotói videó előnézete, megnyitás a felfedezéshez"
      style={{ width: 218, height: 264, alignSelf: 'center', borderRadius: 27, borderWidth: 1, borderColor: '#EF45C5', shadowColor: '#D52AEF', shadowOpacity: 0.35, shadowRadius: 20, elevation: 12 }}
    >
      <LinearGradient
        colors={person.glow}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ flex: 1, borderRadius: 26, overflow: 'hidden' }}
      >
        <View style={{ position: 'absolute', width: 190, height: 190, borderRadius: 95, backgroundColor: '#A52BFF22', top: 26, alignSelf: 'center' }} />
        <View style={{ position: 'absolute', width: 180, height: 112, bottom: -27, alignSelf: 'center', backgroundColor: person.shirt, borderTopLeftRadius: 92, borderTopRightRadius: 92, borderWidth: 1, borderColor: '#FFFFFF30' }} />
        <View style={{ position: 'absolute', width: 142, height: 168, top: 28, alignSelf: 'center', backgroundColor: person.hair, borderTopLeftRadius: 82, borderTopRightRadius: 82, borderBottomLeftRadius: 48, borderBottomRightRadius: 48 }} />
        <View style={{ position: 'absolute', width: 30, height: 38, top: 150, alignSelf: 'center', backgroundColor: person.skin, borderRadius: 12 }} />
        <View style={{ position: 'absolute', width: 96, height: 120, top: 58, alignSelf: 'center', backgroundColor: person.skin, borderRadius: 46, borderBottomLeftRadius: 38, borderBottomRightRadius: 38 }} />
        <View style={{ position: 'absolute', width: 104, height: 37, top: 54, alignSelf: 'center', backgroundColor: person.hair, borderTopLeftRadius: 48, borderTopRightRadius: 48, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }} />
        <View style={{ position: 'absolute', width: 19, height: 91, top: 79, left: 47, backgroundColor: person.hair, borderRadius: 13, transform: [{ rotate: '7deg' }] }} />
        <View style={{ position: 'absolute', width: 19, height: 91, top: 79, right: 47, backgroundColor: person.hair, borderRadius: 13, transform: [{ rotate: '-7deg' }] }} />
        <View style={{ position: 'absolute', top: 107, left: 82, width: 7, height: 5, borderRadius: 4, backgroundColor: person.eye }} />
        <View style={{ position: 'absolute', top: 107, right: 82, width: 7, height: 5, borderRadius: 4, backgroundColor: person.eye }} />
        <View style={{ position: 'absolute', top: 101, left: 77, width: 17, height: 3, borderRadius: 3, backgroundColor: person.hair }} />
        <View style={{ position: 'absolute', top: 101, right: 77, width: 17, height: 3, borderRadius: 3, backgroundColor: person.hair }} />
        <View style={{ position: 'absolute', top: 119, alignSelf: 'center', width: 10, height: 14, borderRightWidth: 1.5, borderBottomWidth: 1.5, borderColor: '#9B624F', borderBottomRightRadius: 8 }} />
        <View style={{ position: 'absolute', top: 139, alignSelf: 'center', width: 25, height: 9, borderBottomWidth: 2, borderColor: '#9E4F58', borderRadius: 15 }} />
        <View style={{ position: 'absolute', top: 13, left: 13, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, backgroundColor: '#080714B8', borderWidth: 1, borderColor: '#C45AFF70' }}>
          <Text style={{ color: '#F7EFFF', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 }}>VORQYNE VIDEO</Text>
        </View>
        <View style={{ position: 'absolute', top: 13, right: 13, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 20, backgroundColor: '#080714B8' }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#FF4A9D' }} />
          <Text style={{ color: 'white', fontSize: 8, fontWeight: '900', letterSpacing: 0.8 }}>PREVIEW</Text>
        </View>
        <View style={{ position: 'absolute', top: 119, alignSelf: 'center', width: 47, height: 47, borderRadius: 24, backgroundColor: '#100A24B8', borderWidth: 1, borderColor: '#FFFFFFB0', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="play" size={23} color="white" style={{ marginLeft: 3 }} />
        </View>
        <LinearGradient
          colors={['#08071500', '#080715E8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 76, justifyContent: 'flex-end', paddingHorizontal: 14, paddingBottom: 13 }}
        >
          <Text style={{ color: 'white', fontWeight: '900', fontSize: 13 }}>@vorqyne.creator</Text>
          <Text style={{ color: '#DCCDF4', fontSize: 10, marginTop: 3 }}>Új alkotók · Új történetek</Text>
        </LinearGradient>
      </LinearGradient>
    </TouchableOpacity>
  );
}
