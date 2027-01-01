import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import {
  PATCHER_BAR_VIDEO_DURATION_SEC,
  patcherBarTimeForPercent,
} from '../lib/patcher';

// PatcherBarVideo — a betöltősáv Gemini-féle animált rétege
// (Ákos kész animációja, 2027-01-01; a korábbi kód-rajzolt
// gradiens sávot és a külön nagy %-kijelzést váltja).
//
// A réteg NEM szabadon fut: a lejátszó szünetel, és a pozícióját a
// patcher VALÓS százaléka vezérli (lib/patcher
// patcherBarTimeForPercent): a valós % a klip töltési szakaszára
// képeződik le, ezért a videóba égetett számláló — amely a klip
// saját töltésével együtt mozog — a valós haladást mutatja, a %
// csak a sáv jobb oldali rekeszében látszik. A klip eleji statikus
// 0%-os fej az assetből ki van vágva, és a leképezés a záróeffekt
// előtti pontig tart, így a számláló sehol nem tér el érezhetően a
// valós értéktől. 100%-nál a réteg a záróeffektet (a klip végét)
// játssza le, és csak utána jelzi a képernyőnek, hogy beléphet az
// appba (onFinaleSettled) — hibás vagy elakadt lejátszónál egy
// kemény időkorlát akkor is továbbengedi a belépést, a patcher
// sosem tartja vissza a felhasználót.
//
// Beolvadás: a képernyő alsó szakaszát a klip saját csillagos
// világából készült háttérlemez tölti ki (PatcherBackdropArtwork),
// a videó négy élén pedig vékony gradient-feather fut a klip
// hátterének mért átlagos színéből (#070B11) átlátszóba, így a
// téglalap határán nem marad fényerő- vagy tónuslépcső — a sáv
// az alsó rész egységes világának része, nem különálló blokk.
//
// Simaság: a nyers % egy 50 ms-os hajtóval, exponenciálisan
// közelítve jut el a lejátszóhoz, és keresés csak akkor történik,
// ha a célpozíció legalább egy képkockányit (1/24 mp) mozdult — a
// gyakori %-frissítés nem akadoztat, a monoton % miatt a pozíció
// sosem ugrik vissza. A réteg némán fut (az asset hangsáv nélkül
// készült, a lejátszó is némított): az egyetlen hangforrás az
// intró saját hangja marad.
const BAR_VIDEO = require('../assets/intro/vorqyne-patcher-bar.mp4');

export const PATCHER_BAR_ASPECT = 1280 / 570;

const DRIVER_TICK_MS = 50;
const SEEK_EPSILON_SEC = 1 / 24;
const FINALE_CAP_MS = 1600;
const BG = '#070B19';
// A klip hátterének képkockákból mért átlagos színe: ebből a
// tónusból futnak ki az él-feather gradientek átlátszóba.
const FEATHER_COLOR = '#070B11';
const FEATHER_SIZE = 20;

export default function PatcherBarVideo({
  percent,
  onFinaleSettled,
}: {
  percent: number;
  onFinaleSettled?: () => void;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const targetRef = useRef(0);
  const displayedRef = useRef(0);
  const lastSeekRef = useRef(0);
  const readyRef = useRef(false);
  const failedRef = useRef(false);
  const finalePendingRef = useRef(false);
  const finaleStartedRef = useRef(false);
  const settledRef = useRef(false);
  const capTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settledCallbackRef = useRef(onFinaleSettled);
  settledCallbackRef.current = onFinaleSettled;

  const player = useVideoPlayer(BAR_VIDEO as any, (instance) => {
    instance.muted = true;
    instance.loop = false;
  });

  const durationSec = () => {
    const d = player.duration;
    return typeof d === 'number' && Number.isFinite(d) && d > 0
      ? d
      : PATCHER_BAR_VIDEO_DURATION_SEC;
  };

  const settle = () => {
    if (settledRef.current) return;
    settledRef.current = true;
    if (capTimerRef.current) {
      clearTimeout(capTimerRef.current);
      capTimerRef.current = null;
    }
    settledCallbackRef.current?.();
  };

  const tryStartFinale = () => {
    if (!finalePendingRef.current || finaleStartedRef.current) return;
    if (failedRef.current) {
      settle();
      return;
    }
    if (!readyRef.current) return;
    finaleStartedRef.current = true;
    try {
      player.currentTime = patcherBarTimeForPercent(100, durationSec());
      player.play();
    } catch {
      settle();
    }
  };

  // Lejátszó-állapot: kész jelzésre áttűnés (a könyves avatárnál
  // bevált minta), hiba esetén a záróeffekt-várakozás feloldása.
  useEffect(() => {
    const sub = player.addListener('statusChange', ({ status, error }) => {
      if (status === 'readyToPlay') {
        readyRef.current = true;
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }).start();
        tryStartFinale();
      } else if (status === 'error' || error) {
        failedRef.current = true;
        if (finalePendingRef.current) settle();
      }
    });
    const endSub = player.addListener('playToEnd', () => {
      if (finalePendingRef.current) settle();
    });
    return () => {
      sub.remove();
      endSub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player, opacity]);

  // A cél-százalék külön refbe megy, hogy az 50 ms-os hajtó ne
  // induljon újra minden állapotfrissítésnél.
  useEffect(() => {
    targetRef.current = percent;
  }, [percent]);

  // 100%: a záróeffekt a képernyő belépésének kapuja (időkorláttal).
  // 100% alá esve (újrapróbálás) minden záróeffekt-állapot törlődik.
  useEffect(() => {
    if (percent >= 100) {
      finalePendingRef.current = true;
      if (!capTimerRef.current) {
        capTimerRef.current = setTimeout(settle, FINALE_CAP_MS);
      }
      tryStartFinale();
    } else {
      finalePendingRef.current = false;
      finaleStartedRef.current = false;
      settledRef.current = false;
      if (capTimerRef.current) {
        clearTimeout(capTimerRef.current);
        capTimerRef.current = null;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [percent]);

  // A pozícióhajtó: simított közelítés + képkocka-küszöbös keresés.
  useEffect(() => {
    const id = setInterval(() => {
      if (finalePendingRef.current || finaleStartedRef.current) return;
      if (!readyRef.current || failedRef.current) return;
      const target = targetRef.current;
      let displayed = displayedRef.current;
      if (target < displayed - 0.5) {
        // Új futás (újrapróbálás): a sáv az elejéről indul.
        displayed = target;
      } else {
        displayed += (target - displayed) * 0.45;
        if (Math.abs(target - displayed) < 0.08) displayed = target;
      }
      displayedRef.current = displayed;
      const t = patcherBarTimeForPercent(displayed, durationSec());
      if (Math.abs(t - lastSeekRef.current) >= SEEK_EPSILON_SEC) {
        lastSeekRef.current = t;
        try {
          player.currentTime = t;
        } catch {
          /* a következő ütem újrapróbálja */
        }
      }
    }, DRIVER_TICK_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player]);

  useEffect(
    () => () => {
      if (capTimerRef.current) clearTimeout(capTimerRef.current);
      try {
        player.pause();
      } catch {
        /* lebontás alatt a lejátszó már lehet érvénytelen */
      }
    },
    [player],
  );

  return (
    <View
      style={{
        width: '100%',
        aspectRatio: PATCHER_BAR_ASPECT,
        backgroundColor: BG,
        overflow: 'hidden',
      }}
    >
      <Animated.View style={{ flex: 1, opacity }}>
        <VideoView
          player={player}
          style={{ width: '100%', height: '100%' }}
          contentFit="contain"
          nativeControls={false}
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture={false}
        />
      </Animated.View>
      <LinearGradient
        colors={[FEATHER_COLOR, 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: FEATHER_SIZE }}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['transparent', FEATHER_COLOR]}
        style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: FEATHER_SIZE }}
        pointerEvents="none"
      />
      <LinearGradient
        colors={[FEATHER_COLOR, 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: FEATHER_SIZE }}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['transparent', FEATHER_COLOR]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: FEATHER_SIZE }}
        pointerEvents="none"
      />
    </View>
  );
}
