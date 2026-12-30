import React from 'react';
import { Image } from 'react-native';
import { notificationsBackdrop } from './NotificationsBackdrop';

// Alapértelmezett VORQYNE mód: belépőablak-stílusú északi fény jelenet
// teljes képernyős háttérként (Ákos jóváhagyása 2026-12-29). A jelenet a már jóváhagyott üdvözlő-háttérkép, változatlanul.
export function AuroraBackdrop() {
  return (
    <Image
      pointerEvents="none"
      source={{ uri: notificationsBackdrop }}
      resizeMode="cover"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
    />
  );
}
