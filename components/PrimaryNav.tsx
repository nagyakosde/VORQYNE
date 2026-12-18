import React from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { usePathname, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const items = [
  { path: '/home', label: 'Főoldal', icon: 'home-outline', activeIcon: 'home' },
  { path: '/explore', label: 'Felfedezés', icon: 'compass-outline', activeIcon: 'compass' },
  { path: '/create', label: 'Létrehozás', icon: 'add', activeIcon: 'add' },
  { path: '/videos', label: 'Videók', icon: 'play-circle-outline', activeIcon: 'play-circle' },
  { path: '/profile', label: 'Profil', icon: 'person-outline', activeIcon: 'person' },
] as const;

export function PrimaryNav() {
  const pathname = usePathname();
  return (
    <View style={{ position: 'absolute', left: 12, right: 12, bottom: Platform.OS === 'ios' ? 10 : 30, height: 64, borderRadius: 26, overflow: 'hidden', zIndex: 30 }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 14, right: 14, height: 1.5, backgroundColor: '#F02BAF', shadowColor: '#F02BAF', shadowOpacity: 0.9, shadowRadius: 9, elevation: 5 }} />
      <LinearGradient
        colors={['#0B0718', '#05040D']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 6, paddingTop: 5, paddingBottom: Platform.OS === 'ios' ? 9 : 0 }}
      >
        {items.map(item => {
          const selected = item.label === 'Felfedezés' ? pathname === '/explore' : item.label === 'Főoldal' ? pathname === '/home' || pathname === '/' : item.label === 'Profil' ? pathname === '/profile' || pathname === '/profile-menu' : pathname === item.path;
          const center = item.path === '/create';
          return (
            <TouchableOpacity
              key={item.label}
              onPress={() => router.replace(item.path as any)}
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected }}
              style={{ flex: 1, height: 62, alignItems: 'center', justifyContent: 'center' }}
            >
              {center ? (
                <LinearGradient
                  colors={['#FF4BC4', '#E326C8', '#713DFF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginTop: -6, shadowColor: '#F02BAF', shadowOpacity: 0.7, shadowRadius: 18, elevation: 10 }}
                >
                  <Ionicons name="add" size={28} color="white" />
                </LinearGradient>
              ) : (
                <View style={{ alignItems: 'center', justifyContent: 'center', height: 52, width: 58 }}>
                  <Ionicons name={selected ? item.activeIcon as any : item.icon as any} size={25} color={selected ? '#FF8AD9' : '#F6F1FB'} />
                  <Text numberOfLines={1} style={{ color: selected ? 'white' : '#D8CFE8', fontSize: 10, fontWeight: selected ? '800' : '600', marginTop: 4 }}>{item.label}</Text>
                  {selected && <View style={{ position: 'absolute', top: 1, right: 10, width: 6, height: 6, borderRadius: 3, backgroundColor: '#FF38C2', shadowColor: '#FF38C2', shadowOpacity: 0.9, shadowRadius: 7 }} />}
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </LinearGradient>
    </View>
  );
}
