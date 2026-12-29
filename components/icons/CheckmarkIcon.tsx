import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: checkmark, checkbox
export function CheckmarkIcon({ fill }: IconShapeProps) {
  return (<>
        <Circle cx="24" cy="24" r="20" fill={fill} opacity="0.35" />
        <Path d="M14 25l7 7 13-15" fill="none" stroke={GOLD} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </>);
}
