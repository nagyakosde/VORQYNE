import React from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { usePathname, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT, type TKey } from '@/lib/i18n/translations';
import { useAppTheme } from '@/lib/appTheme';

// Gemini referenciadokk: 16px oldalmargó, 64px magas lebegő üvegpill,
// középen 60px dupla neon-arany gyűrűs + gomb, vékony körvonal-ikonok.
const items: { path: string; labelKey: TKey; icon: string; activeIcon: string; activeColor: string }[] = [
  { path: '/home', labelKey: 'home', icon: 'home-outline', activeIcon: 'home', activeColor: '#F5C563' },
  { path: '/explore', labelKey: 'explore', icon: 'compass-outline', activeIcon: 'compass', activeColor: '#00E5FF' },
  { path: '/create', labelKey: 'create', icon: 'add', activeIcon: 'add', activeColor: '#FFFFFF' },
  { path: '/videos', labelKey: 'videos', icon: 'film-outline', activeIcon: 'film', activeColor: '#F5C563' },
  { path: '/profile', labelKey: 'profile', icon: 'person-outline', activeIcon: 'person', activeColor: '#F5C563' },
];

export function PrimaryNav() {
  useAppTheme();
  const t = useT();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const bottom = Math.max(14, insets.bottom + 6);
  return (
    <View style={{ position: 'absolute', left: 16, right: 16, bottom, height: 64, zIndex: 30 }}>
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(20,24,48,0.88)', 'rgba(10,14,30,0.92)']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 32, borderWidth: 1, borderColor: 'rgba(157,78,221,0.65)', shadowColor: '#9D4EDD', shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 12 }}
      />
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 34, right: 34, height: 1, backgroundColor: 'rgba(0,229,255,0.55)' }} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }}>
        {items.map(item => {
          const selected = item.path === '/explore' ? pathname === '/explore' : item.path === '/home' ? pathname === '/home' || pathname === '/' : item.path === '/profile' ? pathname === '/profile' || pathname === '/profile-menu' || pathname === '/profile-video' : pathname === item.path;
          const center = item.path === '/create';
          return (
            <TouchableOpacity key={item.path} onPress={() => router.replace(item.path as any)} activeOpacity={0.82} accessibilityRole="button" accessibilityLabel={t(item.labelKey)} accessibilityState={{ selected }} style={{ flex: 1, height: 64, alignItems: 'center', justifyContent: 'center' }}>
              {center ? (
                <LinearGradient colors={['#00E5FF', '#9D4EDD', '#FF2E93', '#F5C563']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginTop: -20, borderWidth: 2, borderColor: '#F5C563', shadowColor: '#FF2E93', shadowOpacity: 0.8, shadowRadius: 18, elevation: 14 }}>
                  <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: '#0D1126', borderWidth: 1, borderColor: 'rgba(0,229,255,0.8)', alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="add" size={34} color="#FFFFFF" />
                  </View>
                  <Text style={{ position: 'absolute', top: -4, right: 0, color: '#B9A7FF', fontSize: 16, fontWeight: '900' }}>✦</Text><Text style={{ position: 'absolute', bottom: -2, left: 2, color: '#00E5FF', fontSize: 11, fontWeight: '900' }}>✦</Text>
                </LinearGradient>
              ) : (
                <View style={{ alignItems: 'center', justifyContent: 'center', height: 58, width: 62, borderRadius: 29, backgroundColor: selected && item.path === '/profile' ? 'rgba(245,197,99,0.28)' : 'transparent' }}>
                  <Ionicons name={(selected ? item.activeIcon : item.icon) as any} size={25} color={selected ? item.activeColor : '#C7CEDD'} />
                  <Text numberOfLines={1} style={{ color: selected ? item.activeColor : '#AEB7C9', fontSize: 10, fontWeight: selected ? '800' : '600', marginTop: 2 }}>{t(item.labelKey)}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
