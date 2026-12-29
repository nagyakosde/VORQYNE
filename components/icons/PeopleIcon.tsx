import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: people, person-add
export function PeopleIcon({ fill }: IconShapeProps) {
  return (<>
        <Circle cx="18" cy="16" r="7.5" fill={fill} />
        <Path d="M3 42c1.6-9.5 7.5-14 15-14s13.4 4.5 15 14Z" fill={fill} />
        <Circle cx="35" cy="18" r="6" fill={GOLD} />
        <Path d="M31 31c6 .8 10.4 4.6 12 11h-9" fill={GOLD} opacity="0.8" />
      </>);
}
