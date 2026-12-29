import React from 'react';
import { Path, Rect } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: mail
export function MailIcon({ fill }: IconShapeProps) {
  return (<>
        <Rect x="4" y="10" width="40" height="28" rx="7" fill={fill} opacity="0.45" />
        <Path d="M6 14l18 13 18-13" fill="none" stroke={GOLD} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>);
}
