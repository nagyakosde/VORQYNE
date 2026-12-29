import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD, ICE, PEARL } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: search
export function SearchIcon({ fill }: IconShapeProps) {
  return (<>
        <Circle cx="20.5" cy="20.5" r="13.5" fill={ICE} opacity="0.22" />
        <Circle cx="20.5" cy="20.5" r="13.5" fill="none" stroke={fill} strokeWidth="5" />
        <Path d="M31 31 43 43" stroke={GOLD} strokeWidth="6.5" strokeLinecap="round" />
        <Path d="M14 15a8 8 0 0 1 5-4.5" stroke={PEARL} strokeWidth="3" strokeLinecap="round" fill="none" />
      </>);
}
