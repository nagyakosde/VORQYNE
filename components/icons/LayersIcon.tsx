import React from 'react';
import { Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: layers
export function LayersIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M24 5 45 16 24 27 3 16Z" fill={GOLD} />
        <Path d="M6 26l18 9 18-9M6 35l18 9 18-9" fill="none" stroke={fill} strokeWidth="4.4" strokeLinejoin="round" />
      </>);
}
