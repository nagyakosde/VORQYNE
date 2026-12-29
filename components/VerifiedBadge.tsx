import React from 'react';
import { View } from 'react-native';
import { PremiumIonicon } from './PremiumIcons';
import { isVerifiedProfile } from '../lib/profileName';

// Ellenőrzött fiók jelvény: kicsi kék korong fehér pipával, vékony
// pezsgőarany gyűrűvel (Ákos jóváhagyása, 2026-12-29). A geometria
// külön rétegelt ikonmodulban él (components/icons/VerifiedCheckIcon.tsx),
// ezért egyetlen ikon módosításával cserélhető. Nem kattintható.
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
      <PremiumIonicon name="verified-check" size={height} />
    </View>
  );
}
export default VerifiedBadge;
