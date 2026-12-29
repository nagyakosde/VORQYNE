import React from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { usePathname, router } from 'expo-router';
import { PremiumIcon, type PremiumIconName } from './PremiumIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useT, type TKey } from '@/lib/i18n/translations';
import { C } from '@/lib/theme';
import { useAppTheme } from '@/lib/appTheme';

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
    <View style={{ position: 'absolute', left: 12, right: 12, bottom: Platform.OS === 'ios' ? 10 : 30, height: 64, zIndex: 30 }}>
      <LinearGradient
        pointerEvents="none"
        colors={[C.nav2, C.nav]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 26, shadowColor: '#000000', shadowOpacity: 0.45, shadowRadius: 16, elevation: 8 }}
      />
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 22, right: 22, height: 1, backgroundColor: C.line }} />
      <View
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 6, paddingTop: 5, paddingBottom: Platform.OS === 'ios' ? 9 : 0 }}
      >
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
              style={{ flex: 1, height: 62, alignItems: 'center', justifyContent: 'center' }}
            >
              {center ? (
                <LinearGradient
                  colors={['#3A414D', '#23272F', '#12161D']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginTop: -14, shadowColor: '#C9A24B', shadowOpacity: 0.6, shadowRadius: 16, elevation: 10 }}
                >
                  <PremiumIcon name="plus" size={28} tone="white" />
                </LinearGradient>
              ) : (
                <View style={{ alignItems: 'center', justifyContent: 'center', height: 52, width: 58, borderRadius: 16, backgroundColor: selected ? 'rgba(227,185,92,0.22)' : 'transparent' }}>
                  <PremiumIcon name={item.icon} size={27} active={selected} tone="pink" />
                  <Text numberOfLines={1} style={{ color: selected ? C.pink : C.muted, fontSize: 10, fontWeight: selected ? '800' : '600', marginTop: 4 }}>{t(item.labelKey)}</Text>
                  {selected && <View style={{ position: 'absolute', top: 5, right: 8, width: 6, height: 6, borderRadius: 3, backgroundColor: '#E3B95C', shadowColor: '#E3B95C', shadowOpacity: 0.9, shadowRadius: 7 }} />}
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
