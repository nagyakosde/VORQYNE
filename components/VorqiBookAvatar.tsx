import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { VideoView, useVideoPlayer } from 'expo-video';
import { VORQI_BOOK_CLIP_ASSET } from './VorqiReactionClips';
import { vorqiAvatarArtwork } from './VorqiAvatarArtwork';
import { VorqiAvatarView, VorqiErrorBoundary } from './VorqiAvatar';

/**
 * VORQI könyvet lapozgató avatárja a Felfedezés oldal kártyáján.
 *
 * A korábbi álló avatárképet váltja az animált könyves klip
 * (Ákos jóváhagyott előnézete, 2027-01-01): ugyanaz a cián–lila–
 * magenta neon gyűrű és sötét belső kör, mint a VorqiAvatarView-nál,
 * csak a körben nem állókép, hanem a némán, folyamatosan loopoló
 * klip fut. A klipfájl maga enyhén nagyított kivágás, ezért a klip
 * saját gyűrűje a keret belső éléhez ér, a világos sarkok a
 * körmaszkon kívül esnek — az előnézeti illesztés szerint.
 *
 * Fekete villanás nélkül: a videó réteg csak a readyToPlay állapot
 * után tűnik át (220 ms) az alatta lévő álló avatárképre; hiba esetén
 * az álló kép marad, a kártya sosem mutat fekete kört.
 */
export function VorqiBookAvatar({
  size = 128,
  style,
}: {
  size?: number;
  style?: ViewStyle;
}) {
  const [failed, setFailed] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;

  const player = useVideoPlayer(VORQI_BOOK_CLIP_ASSET, (p) => {
    p.muted = true;
    p.loop = true;
  });

  useEffect(() => {
    const sub = player.addListener('statusChange', ({ status, error }) => {
      if (status === 'readyToPlay') {
        try {
          player.play();
        } catch {
          /* a réteg átlátszó marad, az álló kép látszik */
        }
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }).start();
      } else if (status === 'error' || error) {
        setFailed(true);
      }
    });
    return () => sub.remove();
  }, [player, opacity]);

  const ring = Math.max(2, size * 0.035);
  return (
    <VorqiErrorBoundary
      fallback={<VorqiAvatarView state="listening" size={size} style={style} />}
    >
      <View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            shadowColor: '#9D4EDD',
            shadowOpacity: 0.85,
            shadowRadius: size * 0.16,
            elevation: 10,
          },
          style,
        ]}
      >
        <LinearGradient
          colors={['#22D3EE', '#9D4EDD', '#EC4899']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1, borderRadius: size / 2, padding: ring }}
        >
          <View
            style={{
              flex: 1,
              borderRadius: size / 2,
              padding: Math.max(1, size * 0.018),
              backgroundColor: '#070B19',
            }}
          >
            <View
              style={{
                flex: 1,
                borderRadius: size / 2,
                overflow: 'hidden',
                backgroundColor: '#070B19',
              }}
            >
              <Image
                source={vorqiAvatarArtwork as any}
                resizeMode="cover"
                accessibilityLabel="VORQI avatar"
                style={
                  {
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    borderRadius: size / 2,
                  } as any
                }
              />
              {!failed && (
                <Animated.View
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    opacity,
                  }}
                >
                  <VideoView
                    player={player}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                    nativeControls={false}
                    fullscreenOptions={{ enable: false }}
                    allowsPictureInPicture={false}
                  />
                </Animated.View>
              )}
            </View>
          </View>
        </LinearGradient>
      </View>
    </VorqiErrorBoundary>
  );
}
