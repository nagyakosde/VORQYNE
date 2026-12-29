import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: bell, notifications
export function BellIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M24 5a14 14 0 0 1 14 14c0 9 3 12 5 14H5c2-2 5-5 5-14A14 14 0 0 1 24 5Z" fill={fill} />
        <Circle cx="24" cy="39" r="4.5" fill={GOLD} /><Circle cx="38" cy="10" r="4" fill={ICE} />
      </>);
}
