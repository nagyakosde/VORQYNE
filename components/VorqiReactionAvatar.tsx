import React, { useEffect, useRef, useState } from 'react';
import { Animated, View, ViewStyle } from 'react-native';
import { VideoView, useVideoPlayer, type VideoPlayer } from 'expo-video';
import {
  createVorqiReactionMachine,
  isLoopingReaction,
  VORQI_IDLE_TO_YAWN_MS,
  VorqiReactionEvent as E,
  type VorqiReactionStateName,
} from '@/lib/vorqiReactions';
import { VORQI_REACTION_CLIPS } from './VorqiReactionClips';
import { VorqiAvatarView, VorqiErrorBoundary } from './VorqiAvatar';
import type { VorqiAvatarState } from '@/lib/vorqi';

/**
 * VORQI reakció-avatár a chat fejlécébe.
 *
 * Külön klipfájlok állapotonként (lib/vorqiReactions állapotgép),
 * minden klip azonos alapállásból indul és oda érkezik; a váltás
 * két lejátszó közötti rövid (180 ms) keresztáttűnéssel történik,
 * így az illesztésnél nincs látható törés/ugrás.
 *
 * Eseményforrások (a vorqi.tsx képernyő adja át propként):
 *  - userTyping:  van szöveg a beviteli mezőben (onChangeText alapján)
 *  - responding:  a natív snapshot generating jelzője
 *  - activitySignal: pl. üzenetek száma; változása újraindítja a
 *    tétlenségi visszaszámlálást idle állapotban
 *
 * Ha egy klip nem tölthető be, a régi statikus/pulzáló avatár a tartalék.
 */

const CROSSFADE_MS = 180;

function legacyState(state: VorqiReactionStateName): VorqiAvatarState {
  switch (state) {
    case 'listening':
      return 'listening';
    case 'responding':
      return 'typing';
    default:
      return 'idle';
  }
}

export function VorqiReactionAvatar({
  userTyping,
  responding,
  activitySignal = 0,
  size = 96,
  style,
}: {
  userTyping: boolean;
  responding: boolean;
  activitySignal?: number;
  size?: number;
  style?: ViewStyle;
}) {
  const [reaction, setReaction] = useState<VorqiReactionStateName>('enter');
  const [failed, setFailed] = useState(false);
  const machineRef = useRef(createVorqiReactionMachine((next) => setReaction(next)));
  const dispatch = (event: (typeof E)[keyof typeof E]) => machineRef.current.dispatch(event);

  // --- Események a képernyőtől -------------------------------------------
  const typingRef = useRef(false);
  useEffect(() => {
    if (userTyping === typingRef.current) return;
    typingRef.current = userTyping;
    dispatch(userTyping ? E.TYPING_START : E.TYPING_STOP);
  }, [userTyping]);

  const respondingRef = useRef(false);
  useEffect(() => {
    if (responding === respondingRef.current) return;
    respondingRef.current = responding;
    dispatch(responding ? E.RESPONSE_START : E.RESPONSE_DONE);
  }, [responding]);

  // --- Tétlenségi lánc: idle -> (időzítő) -> yawn -> pingpong -> idle -----
  useEffect(() => {
    if (reaction !== 'idle') return;
    const timer = setTimeout(() => dispatch(E.IDLE_TIMEOUT), VORQI_IDLE_TO_YAWN_MS);
    return () => clearTimeout(timer);
    // activitySignal változása (új üzenet) újraindítja a visszaszámlálást.
  }, [reaction, activitySignal]);

  // --- Két lejátszó keresztáttűnéssel -------------------------------------
  const [frontIsA, setFrontIsA] = useState(true);
  const opacityA = useRef(new Animated.Value(1)).current;
  const opacityB = useRef(new Animated.Value(0)).current;

  const playerA = useVideoPlayer(VORQI_REACTION_CLIPS.enter, (p) => {
    p.muted = true;
    p.loop = false;
  });
  const playerB = useVideoPlayer(null, (p) => {
    p.muted = true;
    p.loop = false;
  });

  const frontPlayer: VideoPlayer = frontIsA ? playerA : playerB;
  const backPlayer: VideoPlayer = frontIsA ? playerB : playerA;

  // Az elülső lejátszó vége egyszeri klipeknél lépteti az állapotgépet.
  useEffect(() => {
    const sub = frontPlayer.addListener('playToEnd', () => {
      if (!isLoopingReaction(machineRef.current.state)) dispatch(E.CLIP_ENDED);
    });
    const errSub = frontPlayer.addListener('statusChange', ({ status, error }) => {
      if (status === 'error' || error) setFailed(true);
    });
    return () => {
      sub.remove();
      errSub.remove();
    };
  }, [frontPlayer]);

  // Állapotváltás: a hátsó lejátszó kapja az új klipet, áttűnés, régi áll.
  const firstRunRef = useRef(true);
  useEffect(() => {
    const source = VORQI_REACTION_CLIPS[reaction];
    if (source == null) {
      setFailed(true);
      return;
    }
    if (firstRunRef.current) {
      firstRunRef.current = false;
      try {
        frontPlayer.loop = isLoopingReaction(reaction);
        frontPlayer.play();
      } catch {
        setFailed(true);
      }
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        await backPlayer.replaceAsync(source);
        if (cancelled) return;
        backPlayer.loop = isLoopingReaction(reaction);
        backPlayer.currentTime = 0;
        backPlayer.play();
        Animated.parallel([
          Animated.timing(frontIsA ? opacityB : opacityA, {
            toValue: 1,
            duration: CROSSFADE_MS,
            useNativeDriver: true,
          }),
          Animated.timing(frontIsA ? opacityA : opacityB, {
            toValue: 0,
            duration: CROSSFADE_MS,
            useNativeDriver: true,
          }),
        ]).start(() => {
          if (cancelled) return;
          try {
            frontPlayer.pause();
          } catch {
            /* már megállt */
          }
          setFrontIsA((v) => !v);
        });
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reaction]);

  if (failed) {
    return <VorqiAvatarView state={legacyState(reaction)} size={size} style={style} />;
  }

  const layerStyle = (opacity: Animated.Value) => ({
    position: 'absolute' as const,
    top: 0,
    left: 0,
    width: size,
    height: size,
    borderRadius: size / 2,
    opacity,
  });

  return (
    <VorqiErrorBoundary
      fallback={<VorqiAvatarView state={legacyState(reaction)} size={size} style={style} />}
    >
      <View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            overflow: 'hidden',
            backgroundColor: '#070B19',
          },
          style,
        ]}
      >
        <Animated.View style={layerStyle(opacityA)}>
          <VideoView
            player={playerA}
            style={{ width: size, height: size }}
            contentFit="cover"
            nativeControls={false}
            fullscreenOptions={{ enable: false }}
            allowsPictureInPicture={false}
          />
        </Animated.View>
        <Animated.View style={layerStyle(opacityB)}>
          <VideoView
            player={playerB}
            style={{ width: size, height: size }}
            contentFit="cover"
            nativeControls={false}
            fullscreenOptions={{ enable: false }}
            allowsPictureInPicture={false}
          />
        </Animated.View>
      </View>
    </VorqiErrorBoundary>
  );
}
