import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';
// Rétegelt ikonmodul: szintjelvény (pajzs csillaggal), csak ez az ikon.
export function LevelBadgeIcon({ fill }: IconShapeProps) {
  return (<>
    <Path d="M24 4l16 6v12c0 10-7 17-16 22C15 39 8 32 8 22V10Z" fill={GOLD} />
    <Path d="M24 14l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill={fill} />
    <Circle cx="24" cy="24" r="2" fill="#FFFFFF" />
  </>);
}
