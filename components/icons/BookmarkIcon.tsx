import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: bookmark
export function BookmarkIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M13 3h22a2 2 0 0 1 2 2v40L24 35.5 11 45V5a2 2 0 0 1 2-2Z" fill={fill} />
        <Path d="M13 3h11v37L11 45V5a2 2 0 0 1 2-2Z" fill={ICE} opacity="0.4" />
        <Circle cx="24" cy="13" r="3" fill={GOLD} />
      </>);
}
