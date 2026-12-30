import {C} from '@/lib/theme';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, ScrollView, Text, View } from 'react-native';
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
//    (64 px felett) vagy hosszú húzásnál (120 px) azonnal frissít.
//
// Bárhonnan indítható lehúzás (2026-12-26, Ákos: „ne csak a képernyő
// tetejétől lehessen kezdeményezni, hanem a képernyő bármely részéről,
// amikor már nincs lehetőség tovább pörgetni"): PanResponder capture
// veszi át a gesztust a ScrollView-tól/gyerek elemektől bárhol a nem
// videós képernyőn, de csak ha a tartalom tetején vagyunk
// (offsetY <= 0, tovább felfelé görgetni nem lehet) és a mozdulat
// egyértelműen lefele tart. Görgethető tartalomnál (offsetY > 0) nem
// avatkozunk be; vízszintes húzásnál (kategória-chipek) sem.
// Jelző-javítás (2026-12-26, Ákos: nem tudja, aktív-e a lehúzás; a
// böngészőben látszik az aktiváció): a kis felirat helyett nagy, kör
// alakú neon jelző ereszkedik le felül középen, mint a böngészőben.
// Már 6 px-es húzásra megjelenik, a húzással együtt mozog/nő, a nyíl a
// küszöbhöz közeledve átfordul, alatta szöveg mondja: „Húzd tovább” /
// „Engedd el” / „Frissítés…”. A jelző a tartalom FÖLÖTT lebeg
// (zIndex/elevation, pointerEvents="none"), és csak húzás/frissítés
// közben látszik, utána eltűnik — semmit nem takar ki végleg.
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
  refreshing?: boolean;
  onRefresh?: () => void;
  onReload?: () => Promise<void> | void;
  children: React.ReactNode;
};

// Beágyazott görgethető választó (pl. születési dátum év/hónap/nap
// oszlopai) érintése közben a lehúzás-gesztus nem veheti át a mozdulatot,
// különben a képernyő gördül a választó helyett (Ákos, S23, 2026-12-30).
let nestedScrollTouchActive = false;
export function setNestedScrollTouchActive(active: boolean): void {
  nestedScrollTouchActive = active;
}

const PULL_TRIGGER_PX = 64;
const PULL_INSTANT_PX = 120;
// Már egészen kis húzásra is jelenjen meg a jelző, hogy Ákos lássa:
// a gesztus él, aktiválódott (böngészőben is azonnal látszik).
const PULL_SHOW_PX = 6;

// ScrollView saját túlhúzás-érzékeléssel: csak a lista tetején, lefele
// húzva aktiválódik, prémium neon jelzővel, keret nélkül.
export const PullRefreshScrollView = React.forwardRef<React.ElementRef<typeof ScrollView>, Props>(function PullRefreshScrollView(
  { refreshing: refreshingProp, onRefresh: onRefreshProp, onReload, children, onScroll, onScrollEndDrag, onMomentumScrollEnd, ...rest },
  ref,
) {
  const internal = usePullRefresh(onReload ?? (() => {}));
  const refreshing = refreshingProp ?? internal.refreshing;
  const onRefresh = onRefreshProp ?? internal.onRefresh;
  const offsetY = useRef(0);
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
  // A jelző helye/mérete a húzás mértékét követi (böngészőszerű leereszkedés).
  // 2 px-es lépésekben frissítjük, hogy ne minden érintés-eseményre
  // rajzolódjon újra a képernyő.
  const [pullPx, setPullPx] = useState(0);
  const pullPxRef = useRef(0);
  const showPullPx = useCallback((px: number) => {
    const quantized = Math.round(Math.min(px, PULL_INSTANT_PX) / 2) * 2;
    if (pullPxRef.current !== quantized) {
      pullPxRef.current = quantized;
      setPullPx(quantized);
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
    pull.current = 0;
    horizontal.current = false;
    setStage(0);
    showPullPx(0);
  }, [setStage, showPullPx]);

  const updatePull = useCallback((dy: number) => {
    pull.current = Math.max(0, dy);
    showPullPx(pull.current);
    if (pull.current >= PULL_INSTANT_PX && !triggered.current) {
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
  }, [onRefresh, resetPull, setStage, showPullPx]);

  const finishPull = useCallback(() => {
    const shouldRefresh = !triggered.current && !refreshing && pull.current >= PULL_TRIGGER_PX;
    resetPull();
    if (shouldRefresh) {
      triggered.current = true;
      onRefresh();
    }
  }, [onRefresh, refreshing, resetPull]);

  // A gesztust capture fázisban vesszük át bárhol a képernyőn (gombon,
  // kártyán, bannerben is), de csak a tartalom tetején, lefele húzva.
  const panResponder = React.useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_event, gesture) =>
      !refreshing && !nestedScrollTouchActive && offsetY.current <= 0.5 && gesture.dy > 8 && gesture.dy > Math.abs(gesture.dx) * 1.5,
    onPanResponderGrant: () => {
      pull.current = 0;
      triggered.current = false;
      horizontal.current = false;
    },
    onPanResponderMove: (_event, gesture) => {
      if (!triggered.current) updatePull(gesture.dy);
    },
    onPanResponderRelease: finishPull,
    onPanResponderTerminate: finishPull,
    onPanResponderTerminationRequest: () => false,
  }), [finishPull, refreshing, updatePull]);

  // Jelző-állapot a húzás mértékéből: 0..1 a küszöbig. Kis húzásnál is
  // már jól láthatóan bent van a képernyőn (nem csak egy csík látszik),
  // a küszöbnél teljesen leereszkedik, frissítés közben ott marad.
  const pullProgress = refreshing ? 1 : Math.min(pullPx / PULL_TRIGGER_PX, 1);
  const indicatorTranslateY = -36 + pullProgress * 54;
  const indicatorScale = 0.85 + pullProgress * 0.2;
  // A nyíl a küszöbhöz közeledve átfordul (lefelé → felfelé), mint a
  // böngészőben: ebből látszik, hogy elengedésre frissíteni fog.
  const arrowRotate = `${Math.round(pullProgress * 180)}deg`;
  const indicatorLabel = refreshing ? 'Frissítés…' : pullStage === 2 ? 'Engedd el' : 'Húzd tovább';

  return (
    <View style={{ flex: 1 }} {...panResponder.panHandlers}>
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
        <View
          pointerEvents="none"
          accessibilityLabel={indicatorLabel}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', zIndex: 999, elevation: 24 }}
        >
          <View style={{ alignItems: 'center', transform: [{ translateY: indicatorTranslateY }, { scale: indicatorScale }] }}>
            {/* Neon fényudvar a kör mögött, keret nélkül */}
            <View style={{ position: 'absolute', top: -8, width: 80, height: 80, borderRadius: 40, backgroundColor: pullStage === 2 || refreshing ? 'rgba(34,211,238,0.28)' : 'rgba(202,151,33,0.28)' }} />
            {/* Nagy kör alakú jelző: húzáskor nyíl, frissítéskor forgó ív */}
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor:C.panel2, alignItems: 'center', justifyContent: 'center', shadowColor: pullStage === 2 || refreshing ? '#22D3EE' : '#F59E0B', shadowOpacity: 0.85, shadowRadius: 18, shadowOffset: { width: 0, height: 0 }, elevation: 16 }}>
              {refreshing ? (
                <ActivityIndicator size="large" color="#F59E0B" />
              ) : (
                <Text style={{ color: pullStage === 2 ? '#22D3EE' : '#F59E0B', fontSize: 34, lineHeight: 38, fontWeight: '900', transform: [{ rotate: arrowRotate }] }}>↓</Text>
              )}
            </View>
            <View style={{ marginTop: 10, backgroundColor:C.panel2, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 9, shadowColor: '#000000', shadowOpacity: 0.6, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: 12 }}>
              <Text style={{ color:C.white, fontSize: 15, fontWeight: '900' }}>{indicatorLabel}</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
});
