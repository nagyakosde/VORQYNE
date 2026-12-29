import React from 'react';
import { Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: bag, pricetag
export function BagIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M9 16h30l-3 27a3 3 0 0 1-3 2.6H15A3 3 0 0 1 12 43Z" fill={fill} opacity="0.55" />
        <Path d="M17 16v-3a7 7 0 0 1 14 0v3" fill="none" stroke={GOLD} strokeWidth="4.5" />
      </>);
}
