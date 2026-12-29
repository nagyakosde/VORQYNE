import React from 'react';
import { Rect } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: grid
export function GridIcon({ fill }: IconShapeProps) {
  return (<>
        <Rect x="6" y="6" width="16" height="16" rx="5" fill={fill} /><Rect x="26" y="6" width="16" height="16" rx="5" fill={GOLD} />
        <Rect x="6" y="26" width="16" height="16" rx="5" fill={ICE} /><Rect x="26" y="26" width="16" height="16" rx="5" fill={fill} opacity="0.65" />
      </>);
}
