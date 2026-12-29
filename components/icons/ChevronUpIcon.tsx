import React from 'react';
import { Path } from 'react-native-svg';

import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: chevron-up, arrow-up
export function ChevronUpIcon({ fill }: IconShapeProps) {
  return <Path d="M10 32 24 15l14 17" fill="none" stroke={fill} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />;
}
