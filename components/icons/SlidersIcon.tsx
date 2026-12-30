import React from 'react';
import { Circle, Rect } from 'react-native-svg';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Nevek: options (Felfedezés arany szűrőgomb csúszkái)
export function SlidersIcon({ fill, detail }: IconShapeProps) {
  return (<>
    <Rect x="6" y="11" width="36" height="4" rx="2" fill={fill} />
    <Rect x="6" y="22" width="36" height="4" rx="2" fill={fill} />
    <Rect x="6" y="33" width="36" height="4" rx="2" fill={fill} />
    <Circle cx="17" cy="13" r="5" fill={fill} stroke={detail} strokeWidth="2" />
    <Circle cx="31" cy="24" r="5" fill={fill} stroke={detail} strokeWidth="2" />
    <Circle cx="14" cy="35" r="5" fill={fill} stroke={detail} strokeWidth="2" />
  </>);
}
