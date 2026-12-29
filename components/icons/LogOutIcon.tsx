import React from 'react';
import { Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: log-out
export function LogOutIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M28 6H12a4 4 0 0 0-4 4v28a4 4 0 0 0 4 4h16" fill="none" stroke={fill} strokeWidth="5" strokeLinecap="round" />
        <Path d="M20 24h22M34 15l9 9-9 9" fill="none" stroke={GOLD} strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" />
      </>);
}
