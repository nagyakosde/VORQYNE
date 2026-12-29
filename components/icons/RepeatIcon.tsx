import React from 'react';
import { Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: repeat
export function RepeatIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M36 12a15 15 0 1 0 4 13" fill="none" stroke={fill} strokeWidth="5" strokeLinecap="round" />
        <Path d="M41 4v11H30Z" fill={GOLD} />
      </>);
}
