import React from 'react';
import { Circle, Ellipse, Path } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: compass
export function CompassIcon({ fill, detail }: IconShapeProps) {
  return (<>
        <Ellipse cx="24" cy="24" rx="22" ry="9" fill="none" stroke={ICE} strokeWidth="2.4" transform="rotate(-24 24 24)" />
        <Circle cx="24" cy="24" r="14.5" fill={fill} opacity="0.35" />
        <Circle cx="24" cy="24" r="14.5" fill="none" stroke={fill} strokeWidth="3" />
        <Path d="M31.5 16.5 26.8 26.8 16.5 31.5l4.7-10.3Z" fill={GOLD} />
        <Circle cx="24" cy="24" r="2.4" fill={detail} />
        <Circle cx="43" cy="15" r="2.6" fill={GOLD} />
      </>);
}
