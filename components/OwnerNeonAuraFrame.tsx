import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { ownerNeonAuraArtwork } from './OwnerFrameArtwork';

// OWNER keret: jóváhagyott videó animációja átlátszó háttérrel.
// Csak role='owner' esetén renderelődik (AvatarWithFrame kapuja),
// verified badge külön overlay marad, logó nincs beleégetve.
export default function OwnerNeonAuraFrame({ size = 44 }: { size?: number }) {
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => { if (alive) setReducedMotion(!!value); })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => setReducedMotion(!!value));
    return () => { alive = false; sub?.remove?.(); };
  }, []);
  // Videó belső szabad köre a kép ~40%-a; 2.2x méretnél a gyűrű az
  // avatar peremére illeszkedik, glow/füst kívülre terjed margóval.
  const box = Math.round(size * 2.2);
  const offset = (size - box) / 2;
  return (
    <View
      pointerEvents="none"
      accessibilityLabel="OWNER neon keret"
      style={{ position: 'absolute', left: offset, top: offset, width: box, height: box, overflow: 'visible', backgroundColor: 'transparent' }}
    >
      <ExpoImage
        source={ownerNeonAuraArtwork as any}
        contentFit="contain"
        autoplay={!reducedMotion}
        style={{ width: box, height: box, backgroundColor: 'transparent' }}
      />
    </View>
  );
}
