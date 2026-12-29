import React from 'react';
import { Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: document, folder
export function DocumentIcon({ fill, detail }: IconShapeProps) {
  return (<>
        <Path d="M12 3h16l10 10v32a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" fill={fill} opacity="0.5" />
        <Path d="M28 3v10h10Z" fill={GOLD} />
        <Path d="M16 24h16M16 32h16" stroke={detail} strokeWidth="3.6" strokeLinecap="round" />
      </>);
}
