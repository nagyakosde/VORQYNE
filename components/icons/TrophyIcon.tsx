import React from 'react';
import { Path, Rect } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: trophy
export function TrophyIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M13 5h22v12a11 11 0 0 1-22 0Z" fill={GOLD} />
        <Path d="M13 9H6a7 7 0 0 0 8 8M35 9h7a7 7 0 0 1-8 8" fill="none" stroke={fill} strokeWidth="4" />
        <Rect x="21" y="27" width="6" height="9" fill={fill} /><Rect x="14" y="36" width="20" height="6" rx="3" fill={fill} />
      </>);
}
