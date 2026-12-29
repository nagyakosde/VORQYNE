import React from 'react';
import { Circle, Path } from 'react-native-svg';

import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: close
export function CloseIcon({ fill }: IconShapeProps) {
  return (<>
        <Circle cx="24" cy="24" r="20" fill={fill} opacity="0.3" />
        <Path d="M16 16l16 16M32 16 16 32" stroke={fill} strokeWidth="6" strokeLinecap="round" />
      </>);
}
