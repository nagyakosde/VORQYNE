import React from 'react';
import { Circle, Path, Rect } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: image, images, camera
export function ImageIcon({ fill }: IconShapeProps) {
  return (<>
        <Rect x="4" y="9" width="40" height="31" rx="8" fill={fill} opacity="0.45" />
        <Circle cx="16" cy="19" r="4" fill={GOLD} />
        <Path d="M6 38l12-13 8 8 6-6 10 11Z" fill={fill} />
      </>);
}
