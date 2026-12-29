import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: share
export function ShareIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M36 4l10 12-10 12v-8C25 21 17 27 11.5 41c-1-15.5 7.5-27.5 24.5-29Z" fill={fill} />
        <Circle cx="12" cy="40" r="3" fill={GOLD} />
      </>);
}
