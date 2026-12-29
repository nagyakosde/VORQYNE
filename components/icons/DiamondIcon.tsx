import React from 'react';
import { Path } from 'react-native-svg';
import { ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: diamond
export function DiamondIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M14 6h20l9 13-19 24L5 19Z" fill={ICE} opacity="0.55" />
        <Path d="M5 19h38M14 6l10 37L34 6M14 6l5 13 5-13 5 13 5-13" fill="none" stroke={fill} strokeWidth="2.8" strokeLinejoin="round" />
      </>);
}
