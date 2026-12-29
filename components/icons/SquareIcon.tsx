import React from 'react';
import { Rect } from 'react-native-svg';

import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: square
export function SquareIcon({ fill }: IconShapeProps) {
  return <Rect x="8" y="8" width="32" height="32" rx="9" fill={fill} opacity="0.6" />;
}
