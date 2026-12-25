import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import type { GestureResponderEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollViewProps } from 'react-native';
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
//
// Javítás (2026-12-25, Ákos: „a lehúzós frissítés nem működik"):
// 1) A bolt képernyőjén egyáltalán nem volt bekötve a lehúzás, pedig ott
//    próbálta — most ott is él (shop.tsx).
// 2) Az érintést a burkoló View CAPTURE fázisában mérjük
//    (onTouchStartCapture/onTouchMoveCapture). A régi megoldás a ScrollView
//    saját onTouchStart/onTouchMove propjaira támaszkodott, de a képernyő
//    nagy részét gombok/kártyák (Pressable) fedik: az érintés responderje
//    ilyenkor a gyerek elem, a ScrollView mozgás-eseményei nem érkeznek meg,
//    így a 90 px-es küszöb sosem teljesült. Capture fázisban a szülő minden
//    érintést lát, mielőtt a gyerek megkapná.
// 3) A húzást nem csak az érintés kezdetétől mérjük: ha a felhasználó
//    görgetve ér fel a tetejére és ugyanazzal a mozdulattal tovább húz
//    lefele, azt is számoljuk (korábban ilyenkor startY null maradt).
// 4) Húzás közben látható jelző mutatja, hogy a gesztus él, és elengedéskor
//    (80 px felett) vagy hosszú húzásnál (150 px) azonnal frissít.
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

const PULL_TRIGGER_PX = 64;
const PULL_INSTANT_PX = 120;
const PULL_SHOW_PX = 16;

// ScrollView saját túlhúzás-érzékeléssel: csak a lista tetején, lefele
// húzva aktiválódik, prémium neon jelzővel, keret nélkül.
export const PullRefreshScrollView = React.forwardRef<React.ElementRef<typeof ScrollView>, Props>(function PullRefreshScrollView(
  { refreshing, onRefresh, children, onScroll, onScrollEndDrag, onMomentumScrollEnd, ...rest },
  ref,
) {
  const offsetY = useRef(0);
  const startX = useRef(0);
  const startY = useRef(0);
  const lastY = useRef<number | null>(null);
  const pull = useRef(0);
  const triggered = useRef(false);
  const horizontal = useRef(false);
  // 0 = rejtve, 1 = húzás folyamatban, 2 = elengedésre frissít
  const [pullStage, setPullStage] = useState(0);
  const pullStageRef = useRef(0);
  const setStage = useCallback((stage: number) => {
    if (pullStageRef.current !== stage) {
      pullStageRef.current = stage;
      setPullStage(stage);
    }
  }, []);

  const trackOffset = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offsetY.current = event.nativeEvent.contentOffset.y;
  }, []);

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    trackOffset(event);
    onScroll?.(event);
  }, [onScroll, trackOffset]);

  const resetPull = useCallback(() => {
    lastY.current = null;
    pull.current = 0;
    horizontal.current = false;
    setStage(0);
  }, [setStage]);

  const handleTouchStartCapture = useCallback((event: GestureResponderEvent) => {
    startX.current = event.nativeEvent.pageX;
    startY.current = event.nativeEvent.pageY;
    lastY.current = event.nativeEvent.pageY;
    pull.current = 0;
    triggered.current = false;
    horizontal.current = false;
  }, []);

  const lastMoveStamp = useRef('');
  const handleTouchMoveCapture = useCallback((event: GestureResponderEvent) => {
    if (lastY.current === null || triggered.current || refreshing) return;
    const stamp = `${event.timeStamp}-${event.nativeEvent.pageY}`;
    if (lastMoveStamp.current === stamp) return;
    lastMoveStamp.current = stamp;
    const { pageX, pageY } = event.nativeEvent;
    const dyStep = pageY - lastY.current;
    lastY.current = pageY;
    // Vízszintes húzás (pl. kategória-chip sor) nem frissítés.
    if (!horizontal.current && Math.abs(pageX - startX.current) > 24 && Math.abs(pageX - startX.current) > Math.abs(pageY - startY.current)) {
      horizontal.current = true;
      pull.current = 0;
      setStage(0);
      return;
    }
    if (horizontal.current) return;
    if (offsetY.current <= 0) {
      // Csak a tetején számoljuk a lefele húzást; felfele mozdulat csökkenti.
      pull.current = Math.max(0, pull.current + dyStep);
    } else {
      pull.current = 0;
    }
    if (pull.current >= PULL_INSTANT_PX) {
      triggered.current = true;
      resetPull();
      onRefresh();
    } else if (pull.current >= PULL_TRIGGER_PX) {
      setStage(2);
    } else if (pull.current >= PULL_SHOW_PX) {
      setStage(1);
    } else {
      setStage(0);
    }
  }, [onRefresh, refreshing, resetPull, setStage]);

  const handleTouchEndCapture = useCallback(() => {
    const shouldRefresh = !triggered.current && !refreshing && pull.current >= PULL_TRIGGER_PX;
    resetPull();
    if (shouldRefresh) {
      triggered.current = true;
      onRefresh();
    }
  }, [onRefresh, refreshing, resetPull]);

  return (
    <View
      style={{ flex: 1 }}
      onTouchStartCapture={handleTouchStartCapture}
      onTouchMoveCapture={handleTouchMoveCapture}
      onTouchEndCapture={handleTouchEndCapture}
      onTouchCancelCapture={resetPull}
      onTouchStart={handleTouchStartCapture}
      onTouchMove={handleTouchMoveCapture}
      onTouchEnd={handleTouchEndCapture}
      onTouchCancel={resetPull}
    >
      <ScrollView
        {...rest}
        ref={ref}
        style={[{ flex: 1 }, rest.style]}
        onScroll={handleScroll}
        onScrollEndDrag={(event) => { trackOffset(event); onScrollEndDrag?.(event); }}
        onMomentumScrollEnd={(event) => { trackOffset(event); onMomentumScrollEnd?.(event); }}
        scrollEventThrottle={16}
      >
        {children}
      </ScrollView>
      {(refreshing || pullStage > 0) && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 14, left: 0, right: 0, alignItems: 'center', zIndex: 40 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#160B28', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, shadowColor: '#A855F7', shadowOpacity: 0.5, shadowRadius: 12, elevation: 8 }}>
            {refreshing ? <ActivityIndicator size="small" color="#FF2EAA" /> : null}
            <Text style={{ color: '#E9DFF7', fontSize: 12, fontWeight: '800' }}>
              {refreshing ? 'Frissítés…' : pullStage === 2 ? 'Engedd el a frissítéshez' : 'Húzd tovább a frissítéshez'}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
});
