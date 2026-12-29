import React from 'react';
import { Path, Rect } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: trash
export function TrashIcon({ fill, detail }: IconShapeProps) {
  return (<>
        <Path d="M10 14h28l-3 30a3 3 0 0 1-3 2.6H16A3 3 0 0 1 13 44Z" fill={fill} opacity="0.55" />
        <Rect x="6" y="9" width="36" height="5" rx="2.5" fill={fill} />
        <Rect x="18" y="4" width="12" height="5" rx="2.5" fill={GOLD} />
        <Path d="M19 21v16M29 21v16" stroke={detail} strokeWidth="3.4" strokeLinecap="round" />
      </>);
}
