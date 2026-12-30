import React from 'react';
import { Path } from 'react-native-svg';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Nevek: flame (Felfedezés Trend chip)
export function FlameIcon({ fill, detail }: IconShapeProps) {
  return (<>
    <Path d="M24 3c2 7-6 10-6 17a6 6 0 0 0 12 0c0-3-2-5-2-5s7 4 7 12a11 11 0 1 1-22 0C13 16 21 12 24 3Z" fill={fill} />
    <Path d="M24 27c1.2 2.6-2.4 4-2.4 6.4a2.8 2.8 0 1 0 5.6 0C27.2 30.6 25 29.4 24 27Z" fill={detail} opacity={0.55} />
  </>);
}
