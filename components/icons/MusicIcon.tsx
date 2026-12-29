import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: music, musical-notes
export function MusicIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M19 38V10l22-5v26" fill="none" stroke={fill} strokeWidth="5" strokeLinejoin="round" />
        <Circle cx="13" cy="38" r="7" fill={GOLD} /><Circle cx="35" cy="31" r="7" fill={ICE} />
      </>);
}
