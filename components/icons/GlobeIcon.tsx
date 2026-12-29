import React from 'react';
import { Circle, Ellipse, Path } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: globe, earth
export function GlobeIcon({ fill }: IconShapeProps) {
  return (<>
        <Circle cx="24" cy="24" r="19" fill={ICE} opacity="0.3" />
        <Circle cx="24" cy="24" r="19" fill="none" stroke={fill} strokeWidth="3.4" />
        <Ellipse cx="24" cy="24" rx="9" ry="19" fill="none" stroke={GOLD} strokeWidth="3" />
        <Path d="M6 19h36M6 30h36" stroke={fill} strokeWidth="3" />
      </>);
}
