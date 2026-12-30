import React from 'react';
import { Path, Rect } from 'react-native-svg';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Nevek: tv (Felfedezés Videók chip)
export function TvIcon({ fill, detail }: IconShapeProps) {
  return (<>
    <Path d="M16 5l8 7 8-7 3 3-8 7H21l-8-7Z" fill={fill} />
    <Rect x="5" y="15" width="38" height="26" rx="5" fill={fill} />
    <Rect x="9" y="19" width="30" height="18" rx="3" fill={detail} opacity={0.9} />
    <Path d="M21 23l9 5-9 5Z" fill={fill} />
  </>);
}
