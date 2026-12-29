import React from 'react';
import { Circle, Ellipse, Path } from 'react-native-svg';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Hitelesített fiók jelvénye (Ákos jóváhagyása, 2026-12-29):
// kicsi kék korong fehér pipával, vékony pezsgőarany gyűrűvel,
// egyedi VORQYNE forma, nem robosztus. Név: verified-check
export function VerifiedCheckIcon(_props: IconShapeProps) {
  return (<>
        <Circle cx="24" cy="24" r="19" fill="#1B7FE0" stroke="#E3B95C" strokeWidth="2.5" />
        <Ellipse cx="17" cy="14" rx="10" ry="6" fill="#7CC4FF" opacity="0.55" transform="rotate(-24 17 14)" />
        <Path d="M15.5 24.5l6 6L33 18" fill="none" stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </>);
}
