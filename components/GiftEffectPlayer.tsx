import React, { useRef } from 'react';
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
};

/**
 * Loads the encoded asset without starting its animation.
 * This primes the image resource/first frame only; it does not promise that
 * every animation frame has been decoded into memory.
 */
export function GiftEffectPreloader({ source, onReady, onError }: PreloaderProps) {
  return (
    <ExpoImage
      source={source}
      autoplay={false}
      cachePolicy="memory-disk"
      allowDownscaling={false}
      transition={0}
      contentFit="contain"
      onLoad={({ source: loaded }) => {
        onReady?.({
          isAnimated: !!loaded.isAnimated,
          width: loaded.width,
          height: loaded.height,
        });
      }}
      onError={({ error }) => onError?.(error)}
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
};

/** One visible playback instance per unique gift-event ID. */
export function GiftEffectPlayer({
  source,
  eventId,
  accessibilityLabel,
  onDisplay,
  onError,
}: PlayerProps) {
  const startedAt = useRef(Date.now());

  return (
    <View pointerEvents="none" style={styles.stage}>
      <ExpoImage
        key={eventId}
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
        }}
        onDisplay={() => {
          console.info('[GiftEffectMetrics] displayed', JSON.stringify({
            eventId,
            displayMs: Date.now() - startedAt.current,
          }));
          onDisplay?.();
        }}
        onError={({ error }) => {
          console.warn('[GiftEffectMetrics] error', eventId, error);
          onError?.(error);
        }}
        style={styles.image}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  preloader: {
    position: 'absolute',
    left: -2,
    top: -2,
    width: 1,
    height: 1,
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
