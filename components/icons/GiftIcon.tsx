import React from 'react';
import { Path, Rect } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: gift
export function GiftIcon({ fill }: IconShapeProps) {
  return (<>
        <Rect x="7" y="19" width="34" height="25" rx="4" fill={fill} opacity="0.55" />
        <Rect x="4" y="12" width="40" height="9" rx="4" fill={fill} />
        <Rect x="21" y="12" width="6" height="32" fill={GOLD} />
        <Path d="M24 12c-8 1-11-8-5-10 5-1.6 6 6 5 10Zm0 0c8 1 11-8 5-10-5-1.6-6 6-5 10Z" fill={ICE} />
      </>);
}
