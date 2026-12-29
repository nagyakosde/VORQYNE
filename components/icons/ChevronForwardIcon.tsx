import React from 'react';
import { Path } from 'react-native-svg';

import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: chevron-forward, arrow-forward, return-down-forward
export function ChevronForwardIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M24 3 43 24 24 45 5 24Z" fill={fill} opacity="0.35" />
        <Path d="M19 12l12 12-12 12" fill="none" stroke={fill} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </>);
}
