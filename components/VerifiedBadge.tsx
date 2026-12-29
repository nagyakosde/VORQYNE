import React from 'react';
import { Image, View } from 'react-native';
import { productLogo } from './ProductLogo';
import { isVerifiedProfile } from '../lib/profileName';

// Ellenőrzött fiók jelvény: eredeti szárnyas V logó változtatás nélkül,
// keret és háttér nélkül, képként (nem szövegként), nem kattintható.
// Csak verified/is_verified mező vagy OWNER szerepkör esetén látszik.
export function VerifiedBadge({ verified, role, profile, height = 18 }: {
  verified?: boolean | null;
  role?: string | null;
  profile?: { verified?: boolean | null; is_verified?: boolean | null; role?: string | null } | null;
  height?: number;
}) {
  const show = verified === true || isVerifiedProfile(profile ?? { role });
  if (!show) return null;
  return (
    <View pointerEvents="none" accessibilityLabel="Ellenőrzött fiók" accessible>
      <Image source={productLogo} resizeMode="contain" style={{ width: Math.round(height * 1.31), height }} />
    </View>
  );
}
export default VerifiedBadge;
