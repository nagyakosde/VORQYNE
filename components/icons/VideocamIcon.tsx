import React from 'react';
import { Circle, Path, Rect } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: videocam, videocam-off
export function VideocamIcon({ fill, detail, variant }: IconShapeProps) {
  return (<>
        <Rect x="4" y="13" width="28" height="23" rx="7" fill={fill} />
        <Path d="M32 21l12-7v21l-12-7Z" fill={GOLD} />
        <Circle cx="15" cy="24.5" r="5" fill={detail} />
        {variant === 'videocam-off' && <Path d="M7 41 41 7" stroke={ICE} strokeWidth="5" strokeLinecap="round" />}
      </>);
}
