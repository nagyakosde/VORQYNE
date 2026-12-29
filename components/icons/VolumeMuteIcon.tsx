import React from 'react';
import { Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: volume-mute
export function VolumeMuteIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M6 19h9l14-12v34L15 29H6Z" fill={fill} />
        <Path d="M35 18l11 12M46 18 35 30" stroke={GOLD} strokeWidth="4.6" strokeLinecap="round" />
      </>);
}
