import React from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { usePathname, router } from 'expo-router';
import { PremiumIcon, type PremiumIconName } from './PremiumIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useT, type TKey } from '@/lib/i18n/translations';
import { C } from '@/lib/theme';
import { useAppTheme } from '@/lib/appTheme';

// Gemini dizájn: lebegő üveg dokk, középen dupla neon-arany + gomb.
const items: { path: string; labelKey: TKey; icon: PremiumIconName }[] = [
  { path: '/home', labelKey: 'home', icon: 'home' },
  { path: '/explore', labelKey: 'explore', icon: 'compass' },
  { path: '/create', labelKey: 'create', icon: 'plus' },
  { path: '/videos', labelKey: 'videos', icon: 'play' },
  { path: '/profile', labelKey: 'profile', icon: 'profile' },
];

export function PrimaryNav() {
  useAppTheme();
  const t = useT();
  const pathname = usePathname();
  return (
    <View style={{ position: 'absolute', left: 14, right: 14, bottom: Platform.OS === 'ios' ? 12 : 30, height: 68, zIndex: 30 }}>
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(20,24,48,0.92)', 'rgba(10,14,30,0.94)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 34, borderWidth: 1, borderColor: 'rgba(157,78,221,0.55)', shadowColor: '#9D4EDD', shadowOpacity: 0.45, shadowRadius: 18, elevation: 10 }}
      />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 8 }}>
        {items.map(item => {
          const selected = item.path === '/explore' ? pathname === '/explore' : item.path === '/home' ? pathname === '/home' || pathname === '/' : item.path === '/profile' ? pathname === '/profile' || pathname === '/profile-menu' || pathname === '/profile-video' : pathname === item.path;
          const center = item.path === '/create';
          return (
            <TouchableOpacity
              key={item.path}
              onPress={() => router.replace(item.path as any)}
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel={t(item.labelKey)}
              accessibilityState={{ selected }}
              style={{ flex: 1, height: 66, alignItems: 'center', justifyContent: 'center' }}
            >
              {center ? (
                <LinearGradient
                  colors={['#00E5FF', '#9D4EDD', '#FF2E93']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', marginTop: -22, borderWidth: 2, borderColor: '#F5C563', shadowColor: '#FF2E93', shadowOpacity: 0.75, shadowRadius: 18, elevation: 12 }}
                >
                  <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#0D1126', alignItems: 'center', justifyContent: 'center' }}>
                    <PremiumIcon name="plus" size={30} tone="white" />
                  </View>
                </LinearGradient>
              ) : (
                <View style={{ alignItems: 'center', justifyContent: 'center', height: 56, width: 60, borderRadius: 28, backgroundColor: selected ? 'rgba(245,197,99,0.18)' : 'transparent', borderWidth: selected ? 1 : 0, borderColor: 'rgba(245,197,99,0.55)' }}>
                  <PremiumIcon name={item.icon} size={27} active={selected} tone="pink" />
                  <Text numberOfLines={1} style={{ color: selected ? '#F5C563' : C.muted, fontSize: 10, fontWeight: selected ? '900' : '600', marginTop: 3 }}>{t(item.labelKey)}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
