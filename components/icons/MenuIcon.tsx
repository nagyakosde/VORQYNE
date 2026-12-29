import React from 'react';
import { Rect } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: menu
export function MenuIcon({ fill }: IconShapeProps) {
  return (<>
        <Rect x="6" y="11" width="36" height="6" rx="3" fill={fill} />
        <Rect x="12" y="21" width="30" height="6" rx="3" fill={GOLD} />
        <Rect x="6" y="31" width="36" height="6" rx="3" fill={fill} />
      </>);
}
