import React from 'react';
import { Path, Rect } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: play, film
export function PlayIcon({ fill }: IconShapeProps) {
  return (<>
        <Rect x="5" y="8" width="38" height="32" rx="7" fill={fill} opacity="0.4" />
        <Rect x="5" y="8" width="38" height="32" rx="7" fill="none" stroke={fill} strokeWidth="3" />
        {[13, 21, 29].map(y => <Rect key={y} x="8.5" y={y} width="4" height="5" rx="1.4" fill={ICE} />)}
        {[13, 21, 29].map(y => <Rect key={y} x="35.5" y={y} width="4" height="5" rx="1.4" fill={ICE} />)}
        <Path d="M20 16.5 33 24l-13 7.5Z" fill={GOLD} />
      </>);
}
