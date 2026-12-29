import React from 'react';
import { Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: cloud-upload
export function CloudUploadIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M15 40a10 10 0 0 1-1-20 14 14 0 0 1 27 3 9 9 0 0 1-2 17Z" fill={fill} opacity="0.5" />
        <Path d="M24 42V24M16 31l8-8 8 8" fill="none" stroke={GOLD} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>);
}
