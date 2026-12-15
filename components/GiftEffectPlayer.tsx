import React, { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { Image as ExpoImage, type ImageSource } from 'expo-image';

type LoadedImageInfo = {
  isAnimated: boolean;
  width: number;
  height: number;
};

type PreloaderProps = {
  source: number | string | ImageSource;
  onReady?: (info: LoadedImageInfo) => void;
  onError?: (message: string) => void;
  onTimeout?: () => void;
  timeoutMs?: number;
};

/**
 * Loads the encoded asset without starting its animation.
 * This primes the image resource/first frame only; it does not promise that
 * every animation frame has been decoded into memory.
 */
export function GiftEffectPreloader({ source, onReady, onError, onTimeout, timeoutMs = 6000 }: PreloaderProps) {
  const settledRef = useRef(false);
  const callbacksRef = useRef({ onReady, onError, onTimeout });
  callbacksRef.current = { onReady, onError, onTimeout };

  useEffect(() => {
    settledRef.current = false;
    const timer = setTimeout(() => {
      if (!settledRef.current) callbacksRef.current.onTimeout?.();
    }, timeoutMs);
    return () => clearTimeout(timer);
  }, [source, timeoutMs]);

  return (
    <ExpoImage
      source={source}
      autoplay={false}
      cachePolicy="memory-disk"
      allowDownscaling
      transition={0}
      contentFit="contain"
      onLoad={({ source: loaded }) => {
        settledRef.current = true;
        callbacksRef.current.onReady?.({
          isAnimated: !!loaded.isAnimated,
          width: loaded.width,
          height: loaded.height,
        });
      }}
      onError={({ error }) => {
        settledRef.current = true;
        callbacksRef.current.onError?.(error);
      }}
      style={styles.preloader}
    />
  );
}

type PlayerProps = {
  source: number | string | ImageSource;
  eventId: string;
  accessibilityLabel: string;
  onDisplay?: () => void;
  onError?: (message: string) => void;
  durationMs?: number;
  width?: number;
  height?: number;
};

/** One visible playback instance per unique gift-event ID. */
export function GiftEffectPlayer({
  source,
  eventId,
  accessibilityLabel,
  onDisplay,
  onError,
  durationMs = 3000,
  width = 210,
  height = 210,
}: PlayerProps) {
  const startedAt = useRef(Date.now());
  const imageRef = useRef<any>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const samplingStarted = useRef(false);
  const frameRequest = useRef<number | null>(null);
  const frameStats = useRef({ start: 0, last: 0, frames: 0, dropped: 0 });

  useEffect(() => () => {
    if (frameRequest.current !== null) cancelAnimationFrame(frameRequest.current);
    if (stopTimer.current !== null) clearTimeout(stopTimer.current);
    void imageRef.current?.stopAnimating?.();
  }, []);

  const beginFrameSampling = () => {
    if (samplingStarted.current) return;
    samplingStarted.current = true;
    const now = Date.now();
    frameStats.current = { start: now, last: now, frames: 0, dropped: 0 };
    const tick = () => {
      const current = Date.now();
      const delta = current - frameStats.current.last;
      frameStats.current.last = current;
      frameStats.current.frames += 1;
      if (delta > 50) frameStats.current.dropped += 1;
      if (current - frameStats.current.start < durationMs) {
        frameRequest.current = requestAnimationFrame(tick);
      } else {
        const elapsed = Math.max(1, current - frameStats.current.start);
        console.info('[GiftEffectMetrics] js-frame-sample', JSON.stringify({
          eventId,
          durationMs: elapsed,
          averageJsFps: Math.round(frameStats.current.frames * 1000 / elapsed),
          longFrameCount: frameStats.current.dropped,
          note: 'JS-thread sampling only; native image decoder FPS requires Android profiling',
        }));
      }
    };
    frameRequest.current = requestAnimationFrame(tick);
  };

  const startVisiblePlayback = () => {
    if (samplingStarted.current) return;
    void imageRef.current?.startAnimating?.();
    beginFrameSampling();
    if (stopTimer.current !== null) clearTimeout(stopTimer.current);
    stopTimer.current = setTimeout(() => {
      void imageRef.current?.stopAnimating?.();
      console.info('[GiftEffectMetrics] playback-stop', JSON.stringify({ eventId, elapsedMs: Date.now() - startedAt.current }));
    }, durationMs);
    console.info('[GiftEffectMetrics] playback-start', JSON.stringify({ eventId, durationMs }));
    onDisplay?.();
  };

  return (
    <View pointerEvents="none" style={[styles.stage, { width, height }]}>
      <ExpoImage
        ref={imageRef}
        key={eventId}
        recyclingKey={eventId}
        source={source}
        autoplay
        cachePolicy="memory-disk"
        allowDownscaling
        transition={0}
        contentFit="contain"
        accessibilityLabel={accessibilityLabel}
        onLoad={({ source: loaded }) => {
          console.info('[GiftEffectMetrics] loaded', JSON.stringify({
            eventId,
            loadMs: Date.now() - startedAt.current,
            isAnimated: !!loaded.isAnimated,
            width: loaded.width,
            height: loaded.height,
            mediaType: loaded.mediaType,
          }));
          // The first WebP frame is fully transparent, so Android may not
          // deliver onDisplay until visible pixels appear. Start the effect
          // lifecycle on load as well; startVisiblePlayback is idempotent.
          startVisiblePlayback();
        }}
        onDisplay={() => {
          console.info('[GiftEffectMetrics] displayed', JSON.stringify({
            eventId,
            displayMs: Date.now() - startedAt.current,
          }));
          startVisiblePlayback();
        }}
        onError={({ error }) => {
          console.warn('[GiftEffectMetrics] error', eventId, error);
          onError?.(error);
        }}
        style={[styles.image, { width, height }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  preloader: {
    position: 'absolute',
    left: -300,
    top: -300,
    width: 210,
    height: 210,
    opacity: 0,
  },
  stage: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: 210,
    height: 210,
  },
});
