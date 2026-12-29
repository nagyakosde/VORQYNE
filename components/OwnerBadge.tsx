import React from 'react';
import { Image, View } from 'react-native';
import { ownerBadgeImage } from './ownerBadgeImage';

// Grafikus OWNER jelvény: képként jelenik meg, nem szövegként,
// ezért billentyűzettel nem írható be és névbe másolva nem szerezhető meg.
// Kizárólag valódi owner szerepkörnél látszik, nem kattintható.
export function OwnerBadge({ role, height = 18 }: { role?: string | null; height?: number }) {
  if (role !== 'owner') return null;
  return (
    <View pointerEvents="none" accessibilityLabel="OWNER rang" accessible>
      <Image
        source={{ uri: ownerBadgeImage }}
        resizeMode="contain"
        style={{ width: Math.round(height * 3.86), height }}
      />
    </View>
  );
}
export default OwnerBadge;
