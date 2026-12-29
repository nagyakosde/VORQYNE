import React from 'react';
import { Path, Rect } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: edit, create
export function EditIcon({ fill }: IconShapeProps) {
  return (<>
        <Rect x="5" y="13" width="30" height="30" rx="9" fill={fill} opacity="0.4" />
        <Path d="M36 3.5 44.5 12 25.5 31l-11.5 2.6L16.6 22Z" fill={fill} />
        <Path d="M32 7.5l8.5 8.5-3.6 3.6-8.5-8.5Z" fill={GOLD} />
      </>);
}
