import React from 'react';
import { Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: volume, volume-high
export function VolumeIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M6 19h9l14-12v34L15 29H6Z" fill={fill} />
        <Path d="M35 16a12 12 0 0 1 0 16M40 11a19 19 0 0 1 0 26" fill="none" stroke={GOLD} strokeWidth="4.4" strokeLinecap="round" />
      </>);
}
