import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewProps } from 'react-native';
import * as Updates from 'expo-updates';

// VORQYNE pull-to-refresh: lefele túlhúzás a képernyő tetején.
// FONTOS: nem használjuk a natív RefreshControlt (Android SwipeRefreshLayout),
// mert Ákos S23-án a tartalom teljes sötétségbe borult tőle a Felfedezés és
// Profil képernyőn (0.4.8/0.4.9), miközben a működő 0.4.6 óta csak ez került
// be a Felfedezésre. A túlhúzást saját érintés-érzékeléssel mérjük, a
// ScrollView tartalma így érintetlenül megjelenik.
// Ugyanakkor az appfrissítést (OTA) is ellenőrzi: ha van új, letölti és
// alkalmazza, így nem kell az appot kézzel újraindítani. Ha nincs új OTA,
// csak a képernyő tartalma frissül, hibaüzenet nélkül.
export async function checkAndApplyAppUpdate(): Promise<void> {
  try {
    if (__DEV__ || !Updates.isEnabled) return;
    const result = await Updates.checkForUpdateAsync();
    if (!result.isAvailable) return;
    await Updates.fetchUpdateAsync();
    await Updates.reloadAsync();
  } catch {
    // Nincs elérhető frissítés vagy hálózati hiba: csendben maradunk,
    // a tartalomfrissítés ettől még megtörténik.
  }
}

// Közös állapotkezelés: tartalom-újratöltés + OTA-ellenőrzés egy lehúzással.
export function usePullRefresh(reloadContent: () => Promise<void> | void) {
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);
  const onRefresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setRefreshing(true);
    try {
      await Promise.allSettled([Promise.resolve(reloadContent()), checkAndApplyAppUpdate()]);
    } finally {
      busy.current = false;
      setRefreshing(false);
    }
  }, [reloadContent]);
  return { refreshing, onRefresh };
}

type Props = ScrollViewProps & {
  refreshing: boolean;
  onRefresh: () => void;
  children: React.ReactNode;
};

// ScrollView saját túlhúzás-érzékeléssel: csak a lista tetején, lefele
// húzva aktiválódik, prémium neon jelzővel, keret nélkül.
export function PullRefreshScrollView({ refreshing, onRefresh, children, onScroll, ...rest }: Props) {
  const offsetY = useRef(0);
  const startY = useRef<number | null>(null);
  const triggered = useRef(false);

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offsetY.current = event.nativeEvent.contentOffset.y;
    onScroll?.(event);
  }, [onScroll]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        {...rest}
        style={[{ flex: 1 }, rest.style]}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onTouchStart={(event) => {
          startY.current = offsetY.current <= 0 ? event.nativeEvent.pageY : null;
          triggered.current = false;
        }}
        onTouchMove={(event) => {
          if (startY.current === null || triggered.current || refreshing) return;
          const dy = event.nativeEvent.pageY - startY.current;
          if (offsetY.current <= 0 && dy > 90) {
            triggered.current = true;
            onRefresh();
          }
        }}
        onTouchEnd={() => { startY.current = null; }}
        onTouchCancel={() => { startY.current = null; }}
      >
        {children}
      </ScrollView>
      {refreshing && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 14, left: 0, right: 0, alignItems: 'center', zIndex: 40 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#160B28', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, shadowColor: '#A855F7', shadowOpacity: 0.5, shadowRadius: 12, elevation: 8 }}>
            <ActivityIndicator size="small" color="#FF2EAA" />
            <Text style={{ color: '#E9DFF7', fontSize: 12, fontWeight: '800' }}>Frissítés…</Text>
          </View>
        </View>
      )}
    </View>
  );
}
