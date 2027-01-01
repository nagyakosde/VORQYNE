import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import {
  PATCHER_BAR_VIDEO_DURATION_SEC,
  patcherBarFollowerInit,
  patcherBarFollowerStep,
  patcherBarTimeForPercent,
} from '../lib/patcher';

// PatcherBarVideo — a betöltősáv Gemini-féle animált rétege
// (Ákos kész animációja, 2027-01-01; a korábbi kód-rajzolt
// gradiens sávot és a külön nagy %-kijelzést váltja).
//
// A réteg NEM szabadon fut: a patcher VALÓS százalékát követi
// (lib/patcher patcherBarTimeForPercent): a valós % a klip
// töltési szakaszára képeződik le, ezért a videóba égetett
// számláló — amely a klip saját töltésével együtt mozog — a
// valós haladást mutatja, a % csak a sáv jobb oldali rekeszében
// látszik. A leképezés a záróeffekt előtti pontig tart, így a
// számláló sehol nem tér el érezhetően a valós értéktől.
// 100%-nál a réteg a záróeffektet (a klip végét) játssza le, és
// csak utána jelzi a képernyőnek, hogy beléphet az appba
// (onFinaleSettled) — hibás vagy elakadt lejátszónál egy
// kemény időkorlát akkor is továbbengedi a belépést, a patcher
// sosem tartja vissza a felhasználót.
//
// Követés (2027-01-01 esti javítás): a korábbi, szüneteltetett
// lejátszóval dolgozó seek-léptetés a keresések késése miatt
// akadozott (Ákos: „Nagyon akad a betöltő sáv"). A lejátszó most
// folyamatosan játszik, és a sebességét a lib/patcher
// sebesség-vezérelt követője (patcherBarFollowerStep) igazítja a
// valós haladás és a klippozíció eltéréséhez: lemaradásnál
// gyorsít, előreszaladásnál lassít (akár nagyon lassú kúszásra,
// nagyobb előnyben megállva vár), a sebesség simítva változik.
// Seek csak korrekció: nagy lemaradásnál (fázisugrás,
// lejátszó-akadás) előre, új futás indulásakor a célra — a
// követés közben a pozíció sosem ugrik vissza. Amíg nincs valós
// haladás, a klip a fej statikus szakaszán várakozik; a töltési
// szakasz végét 100% előtt sosem lépi át.
//
// Illeszkedés: az asset Ákos saját vágásából gépi precíziós
// vágással készült (1128×222): a sáv keretének fényes élét
// képkockákon kimérve az asset pontosan a keretre van vágva
// (a fényes mag határai az eredeti 1140×230-as vágásban:
// bal 7, jobb 1131, fent 8, lent 226 px; a vágás ~2 px
// derengési ráhagyással cols 5..1132, rows 6..227), így a
// keret körül nem marad klip-háttérsáv, és a peremre eső
// szikra sem lóg ki. A réteg a patcher terv szerinti,
// keretezett „BETÖLTÉS & FRISSÍTÉS" paneljének belső eleme:
// a panel sötét kitöltésén ül, külön háttérlemez nélkül.
// Biztonsági élhalványítás: a videó négy élén keskeny
// (függőlegesen a magasság 6%-a, vízszintesen a szélesség
// 1,2%-a, ≈4 dp), lágy átmenetű, a panel kitöltésével
// (rgba(10,14,34)) egyező tónusú halványítás fut, hogy az
// esetleg maradó hajszálnyi eltérés se látszódjon — a
// halványítás csak a kereten kívüli hajszálsávot érinti, a
// sáv kerete végig élesen és teljesen látszik. A klip
// eredeti idővonala maradt meg; a töltési szakaszra képezés
// állandói ehhez a változathoz kimértek (lib/patcher:
// HEAD/FINALE).
//
// Simaság: az 50 ms-os hajtó a követő szabályozót futtatja — a
// lejátszó sebességét állítja (csak érdemi változásnál), seeket
// csak a szabályozó korrekciós küszöbei felett kér. A réteg
// némán fut (az asset hangsáv nélkül készült, a lejátszó is
// némított): az egyetlen hangforrás az intró saját hangja marad.
const BAR_VIDEO = require('../assets/intro/vorqyne-patcher-bar.mp4');

const styles = StyleSheet.create({
  edgeFadeBase: {
    position: 'absolute',
  },
});

export const PATCHER_BAR_ASPECT = 1128 / 222;

// Biztonsági élhalványítás méretei: függőlegesen a sáv
// magasságának, vízszintesen a szélességének arányában —
// mindkét irányban ≈4 dp, csak a hajszálnyi peremre hat.
export const PATCHER_BAR_EDGE_FADE_VERTICAL = '6%';
export const PATCHER_BAR_EDGE_FADE_HORIZONTAL = '1.2%';
// A halványítás színe a panel kitöltése (PatcherPanel:
// rgba(10,14,34,0.88)); az átmenet a külső élen a legerősebb
// (0,88), befelé nullára fut ki.
const EDGE_FADE_SOLID = 'rgba(10,14,34,0.88)';
const EDGE_FADE_CLEAR = 'rgba(10,14,34,0)';

const DRIVER_TICK_MS = 50;
const FINALE_CAP_MS = 1600;
// A panel kitöltésével egyező tónus a videó betöltődése előtti
// pillanatra (a réteg readyToPlay után amúgy is áttűnik).
const BG = '#0A0E22';

export default function PatcherBarVideo({
  percent,
  onFinaleSettled,
}: {
  percent: number;
  onFinaleSettled?: () => void;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const targetRef = useRef(0);
  const followerRef = useRef(patcherBarFollowerInit());
  const lastTickRef = useRef<number | null>(null);
  const appliedRateRef = useRef(0);
  const prevPercentRef = useRef(0);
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
      player.playbackRate = 1; // a záróeffekt mindig eredeti tempóban fut
      appliedRateRef.current = 1;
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
      // Nagy %-visszaesés = új futás (újrapróbálkozás): a követő
      // friss állapotból indul, a korrekciós seek a célra viszi.
      if (prevPercentRef.current - percent > 5) {
        followerRef.current = patcherBarFollowerInit();
        appliedRateRef.current = 0;
      }
    }
    prevPercentRef.current = percent;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [percent]);

  // A sebességhajtó: a követő szabályozó döntéseit alkalmazza —
  // korrekciós seeket csak küszöb felett, egyébként a lejátszási
  // sebességet igazítja (és tartásnál megállítja a lejátszót).
  useEffect(() => {
    const id = setInterval(() => {
      if (finalePendingRef.current || finaleStartedRef.current) return;
      if (!readyRef.current || failedRef.current) return;
      const nowMs = Date.now();
      const dtSec =
        lastTickRef.current == null
          ? DRIVER_TICK_MS / 1000
          : (nowMs - lastTickRef.current) / 1000;
      lastTickRef.current = nowMs;
      let positionSec = 0;
      try {
        const ct = player.currentTime;
        positionSec =
          typeof ct === 'number' && Number.isFinite(ct) ? ct : 0;
      } catch {
        return; // a következő ütem újrapróbálja
      }
      const dur = durationSec();
      const out = patcherBarFollowerStep(followerRef.current, {
        positionSec,
        targetSec: patcherBarTimeForPercent(targetRef.current, dur),
        fillEndSec: patcherBarTimeForPercent(100, dur),
        dtSec,
      });
      followerRef.current = out.state;
      if (out.seekTo != null) {
        try {
          player.currentTime = out.seekTo;
        } catch {
          /* a következő ütem újrapróbálja */
        }
      }
      if (out.hold) {
        try {
          player.pause();
        } catch {
          /* a következő ütem újrapróbálja */
        }
        appliedRateRef.current = 0;
      } else {
        if (Math.abs(out.rate - appliedRateRef.current) > 0.01) {
          try {
            player.playbackRate = out.rate;
          } catch {
            /* a következő ütem újrapróbálja */
          }
          appliedRateRef.current = out.rate;
        }
        try {
          player.play();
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
        {/* Biztonsági élhalványítás a négy élen: a panel
            kitöltésének tónusával, csak a hajszálnyi peremre. */}
        <LinearGradient
          pointerEvents="none"
          colors={[EDGE_FADE_SOLID, EDGE_FADE_CLEAR]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[
            styles.edgeFadeBase,
            { top: 0, left: 0, right: 0, height: PATCHER_BAR_EDGE_FADE_VERTICAL },
          ]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={[EDGE_FADE_CLEAR, EDGE_FADE_SOLID]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[
            styles.edgeFadeBase,
            { bottom: 0, left: 0, right: 0, height: PATCHER_BAR_EDGE_FADE_VERTICAL },
          ]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={[EDGE_FADE_SOLID, EDGE_FADE_CLEAR]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[
            styles.edgeFadeBase,
            { top: 0, bottom: 0, left: 0, width: PATCHER_BAR_EDGE_FADE_HORIZONTAL },
          ]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={[EDGE_FADE_CLEAR, EDGE_FADE_SOLID]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[
            styles.edgeFadeBase,
            { top: 0, bottom: 0, right: 0, width: PATCHER_BAR_EDGE_FADE_HORIZONTAL },
          ]}
        />
      </Animated.View>
    </View>
  );
}
