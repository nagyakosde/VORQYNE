import React from 'react';
import { Path } from 'react-native-svg';
import { ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: shield, shield-checkmark
export function ShieldIcon({ fill, detail }: IconShapeProps) {
  return (<>
        <Path d="M24 3l17 6v13c0 11-7.5 18.5-17 23C14.5 40.5 7 33 7 22V9Z" fill={fill} />
        <Path d="M24 3l17 6v13c0 11-7.5 18.5-17 23Z" fill={ICE} opacity="0.35" />
        <Path d="M16 24l6 6 11-12" fill="none" stroke={detail} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>);
}
