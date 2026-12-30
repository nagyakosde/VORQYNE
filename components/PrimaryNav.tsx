import React from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { usePathname, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT, type TKey } from '@/lib/i18n/translations';
import { useAppTheme } from '@/lib/appTheme';
import { BlurView } from 'expo-blur';
import { TOKENS, DOCK_HEIGHT, dockBottomOffset } from '@/lib/tokens';

// Egységes BottomDock minden képernyőn (Gemini P1, 2026-12-30):
// egyetlen középső + gomb (neon gradiens gyűrű, sötét közép), Profil jobb alsó.
const items: { path: string; labelKey: TKey; icon: string; activeIcon: string; activeColor: string }[] = [
  { path: '/home', labelKey: 'home', icon: 'home-outline', activeIcon: 'home', activeColor: '#F59E0B' },
  { path: '/explore', labelKey: 'explore', icon: 'compass-outline', activeIcon: 'compass', activeColor: '#22D3EE' },
  { path: '/create', labelKey: 'create', icon: 'add', activeIcon: 'add', activeColor: '#FFFFFF' },
  { path: '/videos', labelKey: 'videos', icon: 'film-outline', activeIcon: 'film', activeColor: '#F59E0B' },
  { path: '/profile', labelKey: 'profile', icon: 'person-outline', activeIcon: 'person', activeColor: '#F59E0B' },
];

export function BottomDock() {
  useAppTheme();
  const t = useT();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const bottom = dockBottomOffset(insets.bottom);
  return (
    <View style={{ position: 'absolute', left: 16, right: 16, bottom, height: DOCK_HEIGHT, zIndex: 30 }}>
      <BlurView pointerEvents="none" tint="dark" intensity={16} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 32, overflow: 'hidden' }} />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(13,19,38,0.72)', 'rgba(7,11,25,0.88)']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 32, borderWidth: 1, borderColor: TOKENS.colors.border, shadowColor: TOKENS.colors.accentCyan, shadowOpacity: TOKENS.glow.shadowOpacity, shadowRadius: TOKENS.glow.shadowRadius, shadowOffset: { width: 0, height: 6 }, elevation: TOKENS.glow.elevation }}
      />
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 34, right: 34, height: 1, backgroundColor: 'rgba(34,211,238,0.55)' }} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }}>
        {items.map(item => {
          const selected = item.path === '/explore' ? pathname === '/explore' : item.path === '/home' ? pathname === '/home' || pathname === '/' : item.path === '/profile' ? pathname === '/profile' || pathname === '/profile-menu' || pathname === '/profile-video' : pathname === item.path;
          const center = item.path === '/create';
          return (
            <TouchableOpacity key={item.path} onPress={() => router.replace(item.path as any)} activeOpacity={0.82} accessibilityRole="button" accessibilityLabel={t(item.labelKey)} accessibilityState={{ selected }} style={{ flex: 1, height: 64, alignItems: 'center', justifyContent: 'center' }}>
              {center ? (
                  <LinearGradient colors={TOKENS.gradients.neon as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginTop: -20, padding: 2, shadowColor: TOKENS.colors.accentMagenta, shadowOpacity: TOKENS.glow.shadowOpacity, shadowRadius: TOKENS.glow.shadowRadius, elevation: TOKENS.glow.elevation }}>
                    <View style={{ flex: 1, width: '100%', borderRadius: 28, backgroundColor: TOKENS.colors.card, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="add" size={34} color="#FFFFFF" />
                    </View>
                  </LinearGradient>
              ) : (
                <View style={{ alignItems: 'center', justifyContent: 'center', height: 52, width: 56, borderRadius: 26, backgroundColor: selected ? (item.path === '/profile' ? 'rgba(245,158,11,0.14)' : 'rgba(255,255,255,0.06)') : 'transparent', borderWidth: selected ? 1 : 0, borderColor: item.path === '/profile' ? 'rgba(245,158,11,0.28)' : 'rgba(185,194,220,0.18)' }}>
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

// Kompatibilitási név a meglévő képernyőkhöz; ugyanaz az egyetlen dokk.
export const PrimaryNav = BottomDock;
