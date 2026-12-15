import React from 'react';
import { View, TouchableOpacity, Platform } from 'react-native';
import { usePathname, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const items = [
  { path: '/home', label: 'Kezdőlap', icon: 'home-outline', activeIcon: 'home' },
  { path: '/explore', label: 'Felfedezés', icon: 'compass-outline', activeIcon: 'compass' },
  { path: '/create', label: 'Létrehozás', icon: 'add', activeIcon: 'add' },
  { path: '/live', label: 'LIVE', icon: 'radio-outline', activeIcon: 'radio' },
  { path: '/profile', label: 'Profil', icon: 'person-outline', activeIcon: 'person' },
] as const;

export function PrimaryNav() {
  const pathname = usePathname();
  return (
    <View style={{ position: 'absolute', left: 12, right: 12, bottom: Platform.OS === 'ios' ? 10 : 12, height: 72, borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: '#A855F766', zIndex: 30 }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 14, right: 14, height: 1.5, backgroundColor: '#F02BAF', shadowColor: '#F02BAF', shadowOpacity: 0.9, shadowRadius: 9, elevation: 5 }} />
      <LinearGradient
        colors={['#080611F2', '#03040BF8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 10, paddingTop: 5, paddingBottom: Platform.OS === 'ios' ? 9 : 0 }}
      >
        {items.map(item => {
          const selected = pathname === item.path || (item.path === '/home' && pathname === '/');
          const center = item.path === '/create';
          return (
            <TouchableOpacity
              key={item.path}
              onPress={() => router.replace(item.path as any)}
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected }}
              style={{ width: center ? 68 : 54, height: 60, alignItems: 'center', justifyContent: 'center' }}
            >
              {center ? (
                <LinearGradient
                  colors={['#FF4BC4', '#E326C8', '#713DFF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ width: 58, height: 52, borderRadius: 18, borderWidth: 1.5, borderColor: '#FFB7EB', alignItems: 'center', justifyContent: 'center', marginTop: -13, shadowColor: '#F02BAF', shadowOpacity: 0.65, shadowRadius: 16, elevation: 10 }}
                >
                  <Ionicons name="add" size={35} color="white" />
                </LinearGradient>
              ) : (
                <View style={{ alignItems: 'center', justifyContent: 'center', height: 42, width: 48 }}>
                  <Ionicons name={selected ? item.activeIcon as any : item.icon as any} size={26} color={selected ? '#FF5BCB' : '#F6F1FB'} />
                  {selected && <View style={{ position: 'absolute', bottom: -7, width: 25, height: 2, borderRadius: 2, backgroundColor: '#FF38C2', shadowColor: '#FF38C2', shadowOpacity: 0.9, shadowRadius: 7 }} />}
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </LinearGradient>
    </View>
  );
}
