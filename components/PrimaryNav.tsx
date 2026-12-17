import React from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { usePathname, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const items = [
  { path: '/home', label: 'Főoldal', icon: 'home-outline', activeIcon: 'home' },
  { path: '/explore', label: 'Felfedezés', icon: 'compass-outline', activeIcon: 'compass' },
  { path: '/create', label: 'Létrehozás', icon: 'add', activeIcon: 'add' },
  { path: '/home', label: 'Videók', icon: 'play-square-outline', activeIcon: 'play-square' },
  { path: '/live', label: 'Közösség', icon: 'people-outline', activeIcon: 'people' },
] as const;

export function PrimaryNav() {
  const pathname = usePathname();
  return (
    <View style={{ position: 'absolute', left: 12, right: 12, bottom: Platform.OS === 'ios' ? 10 : 24, height: 82, borderRadius: 34, overflow: 'hidden', zIndex: 30 }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 14, right: 14, height: 1.5, backgroundColor: '#F02BAF', shadowColor: '#F02BAF', shadowOpacity: 0.9, shadowRadius: 9, elevation: 5 }} />
      <LinearGradient
        colors={['#0B0718', '#05040D']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 10, paddingTop: 5, paddingBottom: Platform.OS === 'ios' ? 9 : 0 }}
      >
        {items.map(item => {
          const selected = item.label === 'Felfedezés' ? pathname === '/explore' : item.label === 'Főoldal' ? pathname === '/home' || pathname === '/' : pathname === item.path && item.label !== 'Videók';
          const center = item.path === '/create';
          return (
            <TouchableOpacity
              key={item.label}
              onPress={() => router.replace(item.path as any)}
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected }}
              style={{ flex: 1, height: 72, alignItems: 'center', justifyContent: 'center' }}
            >
              {center ? (
                <LinearGradient
                  colors={['#FF4BC4', '#E326C8', '#713DFF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', marginTop: -24, shadowColor: '#F02BAF', shadowOpacity: 0.7, shadowRadius: 18, elevation: 10 }}
                >
                  <Ionicons name="add" size={35} color="white" />
                </LinearGradient>
              ) : (
                <View style={{ alignItems: 'center', justifyContent: 'center', height: 58, width: 62 }}>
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
