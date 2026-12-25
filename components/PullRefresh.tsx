import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Updates from 'expo-updates';

// VORQYNE pull-to-refresh: lefele túlhúzás a képernyő tetején.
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

export function VorqyneRefreshControl({
  refreshing,
  onRefresh,
  progressViewOffset = 0,
}: {
  refreshing: boolean;
  onRefresh: () => void;
  progressViewOffset?: number;
}) {
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={['#FF2EAA', '#A855F7', '#38BDF8']}
      tintColor="#FF2EAA"
      title="Frissítés…"
      titleColor="#E9DFF7"
      progressBackgroundColor="#160B28"
      progressViewOffset={progressViewOffset}
    />
  );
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
  const refreshControl = <VorqyneRefreshControl refreshing={refreshing} onRefresh={onRefresh} />;
  return { refreshing, onRefresh, refreshControl };
}

// Videófeedhez (nincs görgethető lista): lebegő, keret nélküli prémium jelző.
export function PullRefreshIndicator({ visible, refreshing }: { visible: boolean; refreshing: boolean }) {
  if (!visible && !refreshing) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 72,
        alignSelf: 'center',
        zIndex: 30,
        borderRadius: 999,
        overflow: 'hidden',
        shadowColor: '#A855F7',
        shadowOpacity: 0.55,
        shadowRadius: 14,
        elevation: 8,
      }}
    >
      <LinearGradient
        colors={['#FF2EAA', '#A855F7', '#2563EB']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 9 }}
      >
        <ActivityIndicator size="small" color="white" />
        <Text style={{ color: 'white', fontWeight: '900', fontSize: 12 }}>
          {refreshing ? 'Frissítés…' : 'Engedd el a frissítéshez'}
        </Text>
      </LinearGradient>
    </View>
  );
}
