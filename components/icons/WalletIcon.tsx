import React from 'react';
import { Circle, Path, Rect } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: wallet, cash, receipt
export function WalletIcon({ fill }: IconShapeProps) {
  return (<>
        <Rect x="4" y="11" width="40" height="27" rx="8" fill={fill} opacity="0.5" />
        <Path d="M4 19h40" stroke={ICE} strokeWidth="3" />
        <Circle cx="35" cy="29" r="4.6" fill={GOLD} />
      </>);
}
