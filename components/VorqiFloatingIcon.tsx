import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  DeviceEventEmitter,
  Dimensions,
  PanResponder,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../supabase';
import { useKeyboardHeight } from './KeyboardSafeView';
import { VorqiAvatarView, VorqiErrorBoundary } from './VorqiAvatar';
import {
  loadVorqiSettings,
  VORQI_HINT_SEEN_KEY,
  VORQI_POSITION_KEY,
  VORQI_SETTINGS_EVENT,
  type VorqiSettings,
} from '@/lib/vorqi';

/**
 * Lebegő VORQI ikon (Ákos jóváhagyott előnézete alapján): bal oldalt,
 * a felirat felett, apró X jobb fent, alatta pöttyök + „VORQI” felirat.
 * Húzható bárhova, elengedéskor a közelebbi szélhez simul, a pozíciót
 * megjegyezzük. Az X csak erre a munkamenetre tünteti el; tartósan a
 * Beállításokban kapcsolható ki/be. A védett felső sávot, az alsó
 * navigációt és a jobb műveletsort nem takarhatja (clamp), billentyűzet
 * nyitásakor fölé emelkedik.
 */

export const VORQI_ICON_WIDTH = 72;
export const VORQI_ICON_HEIGHT = 92;
const EDGE_MARGIN = 12;
const TOP_PROTECTED = 104; // védett felső sáv
const BOTTOM_PROTECTED = 116; // alsó navigáció + felirat
const RIGHT_RAIL = 80; // jobb oldali műveletsor

export type VorqiIconPosition = { x: number; y: number };

/** A pozíciót a védett zónákon kívülre szorítja. */
export function clampVorqiPosition(
  pos: VorqiIconPosition,
  screen: { width: number; height: number },
  keyboardHeight = 0,
  bottomInset = 0,
): VorqiIconPosition {
  const maxX = Math.max(EDGE_MARGIN, screen.width - RIGHT_RAIL - VORQI_ICON_WIDTH);
  // Alsó navigáció + Samsung rendszer-gombsor (safe-area bottom inset).
  const bottomLimit =
    screen.height - Math.max(BOTTOM_PROTECTED + bottomInset, keyboardHeight + 16);
  const maxY = Math.max(TOP_PROTECTED, bottomLimit - VORQI_ICON_HEIGHT);
  return {
    x: Math.min(Math.max(pos.x, EDGE_MARGIN), maxX),
    y: Math.min(Math.max(pos.y, TOP_PROTECTED), maxY),
  };
}

/** Elengedéskor a közelebbi (engedélyezett) szélhez simul. */
export function snapVorqiPosition(
  pos: VorqiIconPosition,
  screen: { width: number; height: number },
  keyboardHeight = 0,
  bottomInset = 0,
): VorqiIconPosition {
  const clamped = clampVorqiPosition(pos, screen, keyboardHeight, bottomInset);
  const maxX = Math.max(EDGE_MARGIN, screen.width - RIGHT_RAIL - VORQI_ICON_WIDTH);
  const center = clamped.x + VORQI_ICON_WIDTH / 2;
  return { ...clamped, x: center < screen.width / 2 ? EDGE_MARGIN : maxX };
}

/**
 * Útvonalak, ahol a lebegő VORQI SOHA nem jelenhet meg: indító- és
 * kezdő/welcome képernyő (a welcome útvonal neve '/welcome', nem '/'),
 * bejelentkezés, fióklétrehozás, elfelejtett jelszó, maga a VORQI
 * képernyő és minden LIVE felület.
 */
export function isVorqiFloatingHiddenRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return true;
  const route = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return (
    route === '/' ||
    route === '/welcome' ||
    route === '/login' ||
    route === '/register' ||
    route === '/forgot-password' ||
    route === '/vorqi' ||
    route === '/reset-password' ||
    route.toLowerCase().includes('live')
  );
}

// Csak erre a munkamenetre érvényes eltüntetés (X gomb).
let dismissedForSession = false;

export function VorqiFloatingIcon() {
  return (
    <VorqiErrorBoundary fallback={null}>
      <VorqiFloatingIconInner />
    </VorqiErrorBoundary>
  );
}

function VorqiFloatingIconInner() {
  const pathname = usePathname();
  const keyboardHeight = useKeyboardHeight();
  const insets = useSafeAreaInsets();
  const bottomInsetRef = useRef(0);
  bottomInsetRef.current = insets.bottom;
  const [settings, setSettings] = useState<VorqiSettings>({ enabled: true, floating: true });
  const [signedIn, setSignedIn] = useState(false);
  const [dismissed, setDismissed] = useState(dismissedForSession);
  const [showHint, setShowHint] = useState(false);
  const [ready, setReady] = useState(false);

  const screenRef = useRef<{ width: number; height: number }>(Dimensions.get('window'));
  const posRef = useRef<VorqiIconPosition>({ x: EDGE_MARGIN, y: 0 });
  const anim = useRef(new Animated.ValueXY({ x: EDGE_MARGIN, y: 0 })).current;
  const dragStart = useRef<VorqiIconPosition>({ x: 0, y: 0 });
  const draggedRef = useRef(false);
  const lastDragEndRef = useRef(0);

  // Beállítások + bejelentkezés + mentett pozíció + hint
  useEffect(() => {
    let alive = true;
    const screen = Dimensions.get('window');
    screenRef.current = screen;
    const fallback: VorqiIconPosition = {
      x: EDGE_MARGIN,
      y: screen.height - BOTTOM_PROTECTED - VORQI_ICON_HEIGHT - 150, // felirat felett
    };
    (async () => {
      const [loaded, session, savedPos, hintSeen] = await Promise.all([
        loadVorqiSettings(),
        supabase.auth.getSession().catch(() => null),
        AsyncStorage.getItem(VORQI_POSITION_KEY).catch(() => null),
        AsyncStorage.getItem(VORQI_HINT_SEEN_KEY).catch(() => null),
      ]);
      if (!alive) return;
      setSettings(loaded);
      setSignedIn(Boolean(session?.data?.session));
      let pos = fallback;
      if (savedPos) {
        try {
          const parsed = JSON.parse(savedPos);
          if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') pos = parsed;
        } catch { /* sérült mentés: marad az alapértelmezett */ }
      }
      pos = clampVorqiPosition(pos, screen);
      posRef.current = pos;
      anim.setValue(pos);
      setShowHint(hintSeen !== 'true');
      setReady(true);
    })();
    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (alive) setSignedIn(Boolean(session));
    });
    const settingsSub = DeviceEventEmitter.addListener(VORQI_SETTINGS_EVENT, () => {
      loadVorqiSettings().then((next) => {
        if (!alive) return;
        setSettings(next);
        // Beállításokban visszakapcsolva az X-es eltüntetés is feloldódik.
        if (next.enabled && next.floating) {
          dismissedForSession = false;
          setDismissed(false);
        }
      });
    });
    const dimSub = Dimensions.addEventListener('change', ({ window }: { window: { width: number; height: number } }) => {
      screenRef.current = window;
      const pos = clampVorqiPosition(posRef.current, window);
      posRef.current = pos;
      anim.setValue(pos);
    });
    return () => {
      alive = false;
      authSub.subscription.unsubscribe();
      settingsSub.remove();
      dimSub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hint buborék: csak első indításkor, pár másodpercig
  useEffect(() => {
    if (!showHint) return;
    const timer = setTimeout(() => dismissHint(), 5000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showHint]);

  function dismissHint() {
    setShowHint(false);
    AsyncStorage.setItem(VORQI_HINT_SEEN_KEY, 'true').catch(() => {});
  }

  // Billentyűzet nyitásakor az ikon fölé emelkedik (a mentett pozíció nem változik)
  useEffect(() => {
    if (!ready) return;
    const target = clampVorqiPosition(posRef.current, screenRef.current, keyboardHeight, insets.bottom);
    Animated.spring(anim, { toValue: target, useNativeDriver: false, friction: 9 }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyboardHeight, ready]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
      onPanResponderGrant: () => {
        draggedRef.current = true;
        dragStart.current = { ...posRef.current };
      },
      onPanResponderMove: (_e, g) => {
        const next = clampVorqiPosition(
          { x: dragStart.current.x + g.dx, y: dragStart.current.y + g.dy },
          screenRef.current,
          keyboardHeightRef.current,
          bottomInsetRef.current,
        );
        posRef.current = next;
        anim.setValue(next);
      },
      onPanResponderRelease: () => {
        lastDragEndRef.current = Date.now();
        const snapped = snapVorqiPosition(posRef.current, screenRef.current, keyboardHeightRef.current, bottomInsetRef.current);
        // A mentett pozíció billentyűzet nélkül értendő.
        const stored = clampVorqiPosition(snapped, screenRef.current, 0, bottomInsetRef.current);
        posRef.current = stored;
        Animated.spring(anim, {
          toValue: clampVorqiPosition(stored, screenRef.current, keyboardHeightRef.current, bottomInsetRef.current),
          useNativeDriver: false,
          friction: 8,
        }).start();
        AsyncStorage.setItem(VORQI_POSITION_KEY, JSON.stringify(stored)).catch(() => {});
        dismissHintRef.current();
        setTimeout(() => { draggedRef.current = false; }, 50);
      },
      onPanResponderTerminate: () => { draggedRef.current = false; },
    }),
  ).current;

  const keyboardHeightRef = useRef(0);
  keyboardHeightRef.current = keyboardHeight;
  const dismissHintRef = useRef(dismissHint);
  dismissHintRef.current = dismissHint;

  const hiddenRoute = isVorqiFloatingHiddenRoute(pathname);

  if (!ready || !signedIn || dismissed || !settings.enabled || !settings.floating || hiddenRoute) {
    return null;
  }

  const hintOnRight = posRef.current.x < screenRef.current.width / 2;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: VORQI_ICON_WIDTH,
        height: VORQI_ICON_HEIGHT,
        zIndex: 60,
        elevation: 12,
        transform: anim.getTranslateTransform(),
      }}
    >
      {showHint ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 12,
            ...(hintOnRight ? { left: VORQI_ICON_WIDTH + 6 } : { right: VORQI_ICON_WIDTH + 6 }),
            width: 190,
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 999,
            backgroundColor: 'rgba(6,12,24,0.92)',
            borderWidth: 1,
            borderColor: 'rgba(250,252,254,0.65)',
          }}
        >
          <Text style={{ color: '#FAFCFE', fontWeight: '800', fontSize: 13 }}>Koppints, vagy húzz arrébb</Text>
        </View>
      ) : null}
      <TouchableOpacity
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="VORQI AI segéd megnyitása"
        onPress={() => {
          if (draggedRef.current || Date.now() - lastDragEndRef.current < 250) return;
          dismissHint();
          router.push('/vorqi' as never);
        }}
        style={{ alignItems: 'center' }}
      >
        <View
          style={{
            borderRadius: 999,
            shadowColor: '#FF2A85',
            shadowOpacity: 0.55,
            shadowRadius: 12,
            elevation: 8,
          }}
        >
          <VorqiAvatarView state="idle" size={56} />
        </View>
        <View style={{ position: 'absolute', top: -2, right: 2, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: '#A855F7', borderWidth: 1, borderColor: '#00FFFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 11 }}>+1</Text></View>
        <View style={{ flexDirection: 'row', gap: 4, marginTop: 4 }}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ width: 4, height: 4, borderRadius: 99, backgroundColor: '#FAFCFE' }} />
          ))}
        </View>
        <Text
          style={{
            color: '#FAFCFE',
            fontWeight: '900',
            fontSize: 11,
            letterSpacing: 1,
            marginTop: 2,
            textShadowColor: 'rgba(0,0,0,0.8)',
            textShadowRadius: 4,
          }}
        >
          VORQI
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Lebegő VORQI ikon elrejtése"
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        onPress={() => {
          dismissedForSession = true;
          setDismissed(true);
          dismissHint();
        }}
        style={{
          position: 'absolute',
          top: -4,
          right: 2,
          width: 22,
          height: 22,
          borderRadius: 999,
          backgroundColor: 'rgba(6,12,24,0.92)',
          borderWidth: 1.5,
          borderColor: '#FAFCFE',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: '#FAFCFE', fontWeight: '900', fontSize: 11, lineHeight: 13 }}>✕</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default VorqiFloatingIcon;
