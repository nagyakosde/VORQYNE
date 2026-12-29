import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: radio, pulse
export function RadioIcon({ fill }: IconShapeProps) {
  return (<>
        <Circle cx="24" cy="24" r="6" fill={GOLD} />
        <Path d="M13 13a15.5 15.5 0 0 0 0 22M35 13a15.5 15.5 0 0 1 0 22" fill="none" stroke={fill} strokeWidth="4.5" strokeLinecap="round" />
        <Path d="M7 7a24 24 0 0 0 0 34M41 7a24 24 0 0 1 0 34" fill="none" stroke={ICE} strokeWidth="4" strokeLinecap="round" opacity="0.8" />
      </>);
}
