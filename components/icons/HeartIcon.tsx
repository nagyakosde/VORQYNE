import React from 'react';
import { Path } from 'react-native-svg';
import { ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: heart
export function HeartIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M24 42C10 32 4.5 24 4.5 16 4.5 9.4 9.3 4.8 15.2 4.8c3.9 0 7.3 2.4 8.8 6 1.5-3.6 4.9-6 8.8-6 5.9 0 10.7 4.6 10.7 11.2C43.5 24 38 32 24 42Z" fill={fill} />
        <Path d="M24 42C10 32 4.5 24 4.5 16c0-3 1-5.7 2.7-7.7C12 20 18 30 24 42Z" fill={ICE} opacity="0.45" />
      </>);
}
