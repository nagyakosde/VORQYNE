import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: comment, chatbubble, chatbubbles
export function CommentIcon({ fill, detail }: IconShapeProps) {
  return (<>
        <Path d="M10 4h28a7 7 0 0 1 7 7v18a7 7 0 0 1-7 7H24l-12 9v-9h-2a7 7 0 0 1-7-7V11a7 7 0 0 1 7-7Z" fill={fill} />
        <Path d="M38 4l7 7-7 7Z" fill={GOLD} opacity="0.85" />
        <Circle cx="16" cy="20" r="2.8" fill={detail} /><Circle cx="24" cy="20" r="2.8" fill={detail} /><Circle cx="32" cy="20" r="2.8" fill={detail} />
      </>);
}
