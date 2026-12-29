import React from 'react';
import { Circle } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: ellipsis
export function EllipsisIcon({ fill }: IconShapeProps) {
  return (<><Circle cx="10" cy="24" r="5" fill={fill} /><Circle cx="24" cy="24" r="5" fill={GOLD} /><Circle cx="38" cy="24" r="5" fill={ICE} /></>);
}
