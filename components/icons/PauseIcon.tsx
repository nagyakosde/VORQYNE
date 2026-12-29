import React from 'react';
import { Rect } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: pause
export function PauseIcon({ fill }: IconShapeProps) {
  return (<><Rect x="13" y="8" width="8" height="32" rx="4" fill={fill} /><Rect x="27" y="8" width="8" height="32" rx="4" fill={GOLD} /></>);
}
