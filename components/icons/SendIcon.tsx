import React from 'react';
import { Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: send
export function SendIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M44 4 20 44l-5-16L4 21Z" fill={fill} />
        <Path d="M44 4 15 28l9-2Z" fill={GOLD} opacity="0.9" />
      </>);
}
