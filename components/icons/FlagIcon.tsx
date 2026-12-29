import React from 'react';
import { Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: flag, warning, information
export function FlagIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M12 45V5" stroke={fill} strokeWidth="5" strokeLinecap="round" />
        <Path d="M12 6c8-4 14 4 24 0v16c-10 4-16-4-24 0Z" fill={GOLD} />
      </>);
}
