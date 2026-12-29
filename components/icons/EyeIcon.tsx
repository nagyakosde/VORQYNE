import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: eye, eye-off
export function EyeIcon({ fill, variant }: IconShapeProps) {
  return (<>
        <Path d="M3 24c6-11 13-16 21-16s15 5 21 16c-6 11-13 16-21 16S9 35 3 24Z" fill={fill} opacity="0.45" />
        <Circle cx="24" cy="24" r="8" fill={fill} /><Circle cx="24" cy="24" r="3.4" fill={GOLD} />
        {variant === 'eye-off' && <Path d="M8 40 40 8" stroke={GOLD} strokeWidth="5" strokeLinecap="round" />}
      </>);
}
