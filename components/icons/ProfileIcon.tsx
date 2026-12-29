import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: profile, person
export function ProfileIcon({ fill }: IconShapeProps) {
  return (<>
        <Circle cx="24" cy="14.5" r="8" fill={fill} />
        <Path d="M6 44c2-10.5 9-15.5 18-15.5S40 33.5 42 44Z" fill={fill} />
        <Path d="M15 29.5 24 38l9-8.5-3.2-1.6L24 33l-5.8-5.1Z" fill={GOLD} />
      </>);
}
