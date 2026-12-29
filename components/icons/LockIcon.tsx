import React from 'react';
import { Circle, Path, Rect } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: lock, lock-closed
export function LockIcon({ fill, detail }: IconShapeProps) {
  return (<>
        <Path d="M24 3l17 6v13c0 11-7.5 18.5-17 23C14.5 40.5 7 33 7 22V9Z" fill={fill} opacity="0.45" />
        <Rect x="14" y="21" width="20" height="16" rx="4" fill={fill} />
        <Path d="M18 21v-4a6 6 0 0 1 12 0v4" fill="none" stroke={GOLD} strokeWidth="4" />
        <Circle cx="24" cy="29" r="3" fill={detail} />
      </>);
}
