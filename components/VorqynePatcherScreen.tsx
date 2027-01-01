import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StatusBar,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import { VideoView, useVideoPlayer } from 'expo-video';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {
  PATCHER_COMPLETE_FADE_MS,
  PATCHER_INTRO_BASE_VOLUME,
  PATCHER_STEPS,
  patcherFadeVolume,
  patcherStepDetail,
} from '../lib/patcher';
import { useRealPatcherRunner } from './useRealPatcherRunner';
import PatcherBarVideo from './PatcherBarVideo';
import PatcherPanel from './PatcherPanel';

// VorqynePatcherScreen — valós idejű frissítő-töltőképernyő
// (előkészítő ág: feature/native-share; Ákos kérése és a Geminivel
// rögzített terv, 2027-01-01).
//
// Felül a VORQI-intróvideó (a robot-macska szereplő maga VORQI)
// loopol a teljes patcher alatt, HANGGAL (Ákos kifejezett javítása:
// nem némítva; alaphangerő 0,8, Androidon „duckOthers" hangfókusz,
// kilépéskor a 320 ms-os fade a hangerőt is 0-ra viszi). A videó
// saját VORQYNE feliratát hordozza, fölé külön statikus logó nem
// kerül, csak heroBottomFade átmenet az alsó rész felé. Alatta a
// sáv a tényleges frissítési folyamatot követi 0→100%-ig
// (useRealPatcherRunner + lib/patcher): a százalék sosem lép
// vissza. A sáv rétege a Gemini-féle kész animáció
// (PatcherBarVideo): nem szabadon fut, a pozícióját a valós
// százalék vezérli, a videóba égetett számláló a sáv jobb oldali
// rekeszében mutatja a valós haladást — külön %-kijelzés nincs.
// 100%-nál a réteg a klip záróeffektjét játssza le, utána 320 ms
// fade-out és navigálás — friss letöltött csomagnál reloadAsync,
// egyébként session esetén a fő shellre (/home), session nélkül a
// belépési folyamatra (/welcome). Az app felülete csak ezután
// jelenik meg.
//
// Az alsó szakasz Ákos Gemini-terve szerint épül fel: a sáv nem
// lebegő blokk egy háttéren, hanem a keretezett „BETÖLTÉS &
// FRISSÍTÉS" panel (PatcherPanel: lecsapott sarkú SVG-keret,
// színátmenetes vonal, sarokdíszek) belsejében ül — a sávasset
// ezért a sáv saját keretére van szorosan vágva, a klip csillagos
// háttere nélkül. A panelen belül, a sáv alatt belső alpanelben
// futnak a lépések a terv állapotaival (kész = zöld pipa,
// aktuális = magenta gyűrű + valós részletező sor, következő =
// szürke kör), a panel alatt pedig a terv zárósorai („Kérjük,
// várj...", CREATE · CONNECT · INSPIRE). A képernyő háttere a
// terv sötét, visszafogott világa. Az intróvideó
// megjelenítéséhez ez a kör nem nyúl.
const BG = '#070B19';
const INTRO_VIDEO = require('../assets/intro/vorqi-patcher-intro.mp4');

// Az aktuális lépés jelzője a terv szerint: magenta RÉSZGYŰRŰ
// (nem teli kör), lassan forogva — a terv álló részgyűrűje így
// élő folyamatjelzésként működik, külön pörgettyű nélkül.
function ActiveStepRing() {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1600,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    anim.start();
    return () => anim.stop();
  }, [spin]);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  // r=8,5 → kerület ≈ 53,4; a vonal 75%-a látszik, 25% a rés.
  return (
    <Animated.View style={{ width: 20, height: 20, marginTop: 1, transform: [{ rotate }] }}>
      <Svg width={20} height={20} viewBox="0 0 20 20">
        <Circle
          cx={10}
          cy={10}
          r={8.5}
          stroke="#F044C8"
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
          strokeDasharray="40 13.4"
        />
      </Svg>
    </Animated.View>
  );
}

export default function VorqynePatcherScreen() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { state, result, retry } = useRealPatcherRunner();

  const percent = state?.percent ?? 0;
  const phase = state?.phase ?? 'running';

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const finishingRef = useRef(false);
  // A sáv záróeffektjének lejátszása a belépés kapuja: a runner
  // kész eredménye csak akkor indítja a kilépő fade-et, ha a
  // PatcherBarVideo jelezte, hogy a záróeffekt lement (vagy a
  // saját időkorlátja feloldotta a várakozást).
  const [finaleSettled, setFinaleSettled] = useState(false);

  const player = useVideoPlayer(INTRO_VIDEO as any, (instance) => {
    instance.loop = true;
    instance.muted = false;
    instance.volume = PATCHER_INTRO_BASE_VOLUME;
    instance.audioMixingMode = 'duckOthers';
    instance.timeUpdateEventInterval = 0.05;
    instance.play();
  });

  // Loop-illesztés simítása: a 10 mp-es kör végén rövid (kb. 70 ms)
  // hangerő-mélypont és visszaállás, hogy a vágás ne legyen éles.
  useEffect(() => {
    let prev = 0;
    let restore: ReturnType<typeof setTimeout> | null = null;
    const sub = player.addListener('timeUpdate', ({ currentTime }) => {
      if (prev - currentTime > 2 && !finishingRef.current) {
        player.volume = PATCHER_INTRO_BASE_VOLUME * 0.5;
        if (restore) clearTimeout(restore);
        restore = setTimeout(() => {
          if (!finishingRef.current) player.volume = PATCHER_INTRO_BASE_VOLUME;
        }, 70);
      }
      prev = currentTime;
    });
    return () => {
      sub.remove();
      if (restore) clearTimeout(restore);
    };
  }, [player]);

  // Kilépés: kép + hang együtt halványul 320 ms alatt, a lejátszás
  // leáll (a hangfókusz is elengedődik), utána történik a navigálás.
  const finish = useCallback(
    (after: () => void) => {
      if (finishingRef.current) return;
      finishingRef.current = true;
      const listener = fadeAnim.addListener(({ value }) => {
        player.volume = patcherFadeVolume(PATCHER_INTRO_BASE_VOLUME, value);
      });
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: PATCHER_COMPLETE_FADE_MS,
        useNativeDriver: true,
      }).start(() => {
        fadeAnim.removeListener(listener);
        player.pause();
        after();
      });
    },
    [fadeAnim, player],
  );

  useEffect(() => {
    if (!result || result.outcome !== 'done') return;
    // Előbb a sáv záróeffektje: a belépés csak annak lejátszása
    // (vagy a réteg időkorlátos feloldása) után indul.
    if (!finaleSettled) return;
    finish(() => {
      if (result.updateDownloaded) {
        void Updates.reloadAsync().catch(() => {
          router.replace(result.hasSession ? '/home' : '/welcome');
        });
      } else {
        router.replace(result.hasSession ? '/home' : '/welcome');
      }
    });
  }, [result, finaleSettled, finish]);

  const enterOffline = useCallback(() => {
    finish(() => router.replace('/home'));
  }, [finish]);

  const handleRetry = useCallback(() => {
    setFinaleSettled(false);
    retry();
  }, [retry]);

  const screenOpacity = fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const videoHeight = Math.round(height * 0.44);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BG }}>
      <StatusBar hidden />
      <Animated.View style={{ flex: 1, opacity: screenOpacity }}>
        <View style={{ height: videoHeight, backgroundColor: '#000' }}>
          <VideoView
            player={player}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            contentFit="cover"
            nativeControls={false}
          />
          <LinearGradient
            colors={['transparent', BG]}
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 84 }}
            pointerEvents="none"
          />
        </View>

        <View
          style={{
            flex: 1,
            paddingHorizontal: 18,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 16) + 8,
          }}
        >
          <PatcherPanel>
            <Text
              style={{
                color: '#3BD9F5',
                fontSize: 16,
                fontWeight: '900',
                letterSpacing: 1.2,
                textAlign: 'center',
              }}
            >
              BETÖLTÉS & FRISSÍTÉS
            </Text>
            <Text
              style={{ color: '#A79BC4', fontSize: 11, textAlign: 'center', marginTop: 5 }}
            >
              Alkalmazás ellenőrzése és fájlok letöltése...
            </Text>

            <View style={{ marginTop: 14 }}>
              <PatcherBarVideo
                percent={percent}
                onFinaleSettled={() => setFinaleSettled(true)}
              />
            </View>

            <View style={{ marginTop: 14, position: 'relative' }}>
              <View
                style={{
                  borderWidth: 1,
                  borderColor: 'rgba(126,147,184,0.55)',
                  backgroundColor: 'rgba(11,22,44,0.85)',
                  borderRadius: 12,
                  paddingVertical: 14,
                  paddingHorizontal: 13,
                  gap: 12,
                }}
              >
                {PATCHER_STEPS.map((step, i) => {
                  const status = state?.statuses?.[i] ?? 'pending';
                  const done = status === 'done';
                  const active = status === 'active';
                  const failed = status === 'error';
                  const detail = patcherStepDetail(step.key, status, {
                    downloadRatio: state?.downloadRatio ?? null,
                  });
                  return (
                    <View
                      key={step.key}
                      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}
                    >
                      {active ? (
                        <ActiveStepRing />
                      ) : (
                        <View
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 10,
                            marginTop: 1,
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderWidth: 1.6,
                            borderColor: done ? '#2FD574' : failed ? '#F87171' : '#66738C',
                          }}
                        >
                          {done ? (
                            <Ionicons name="checkmark" size={12} color="#2FD574" />
                          ) : failed ? (
                            <Ionicons name="close" size={11} color="#F87171" />
                          ) : null}
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            color: done || active || failed ? '#F5F0FF' : '#98A0B5',
                            fontSize: 13,
                            fontWeight: active ? '700' : '500',
                          }}
                        >
                          {step.label}
                        </Text>
                        {detail ? (
                          <Text style={{ color: '#A79BC4', fontSize: 10.5, marginTop: 3 }}>
                            {detail}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: -1,
                  left: -1,
                  width: 14,
                  height: 14,
                  borderTopWidth: 2,
                  borderLeftWidth: 2,
                  borderColor: 'rgba(110,170,215,0.85)',
                  borderTopLeftRadius: 12,
                }}
              />
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  bottom: -1,
                  right: -1,
                  width: 14,
                  height: 14,
                  borderBottomWidth: 2,
                  borderRightWidth: 2,
                  borderColor: 'rgba(196,110,205,0.85)',
                  borderBottomRightRadius: 12,
                }}
              />
            </View>
          </PatcherPanel>

          {phase === 'error' ? (
            <View
              style={{
                marginTop: 14,
                backgroundColor: '#150A24',
                borderRadius: 18,
                padding: 16,
                borderWidth: 1,
                borderColor: '#3B2358',
              }}
            >
              <Text style={{ color: '#FBF8FF', fontSize: 13.5, fontWeight: '800' }}>
                Nem sikerült a frissítés ellenőrzése
              </Text>
              <Text style={{ color: '#C4B8D6', fontSize: 12, marginTop: 5, lineHeight: 17 }}>
                Ellenőrizd a kapcsolatot, majd próbáld újra. A letöltés félbeszakadt csomaggal nem
                lépünk be csendben.
              </Text>
              <Pressable
                onPress={handleRetry}
                style={{
                  marginTop: 13,
                  backgroundColor: '#E92ABF',
                  borderRadius: 999,
                  paddingVertical: 11,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: 'white', fontSize: 13, fontWeight: '900' }}>Újrapróbálás</Text>
              </Pressable>
              {state?.canEnterOffline && (
                <Pressable
                  onPress={enterOffline}
                  style={{
                    marginTop: 9,
                    borderRadius: 999,
                    paddingVertical: 11,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#8B7AA8',
                  }}
                >
                  <Text style={{ color: '#F7F1FF', fontSize: 13, fontWeight: '700' }}>
                    Belépés offline / korábbi verzióval
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            <Text
              style={{ color: '#A79BC4', fontSize: 11, textAlign: 'center', marginTop: 14 }}
            >
              Kérjük, várj... Frissítések letöltése és ellenőrzése...
            </Text>
          )}

          <Text
            style={{
              color: '#B9A8CC',
              fontSize: 8,
              letterSpacing: 2,
              textAlign: 'center',
              marginTop: 10,
            }}
          >
            CREATE · CONNECT · INSPIRE
          </Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}
