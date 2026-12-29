import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD, ICE, GRAPHITE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: home
export function HomeIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M24 3 46 20l-5 2.5V43a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V22.5L2 20Z" fill={fill} />
        <Path d="M24 3 46 20l-5 2.5L24 10 7 22.5 2 20Z" fill={ICE} opacity="0.75" />
        <Path d="M19 45V31a5 5 0 0 1 10 0v14Z" fill={GOLD} />
        <Circle cx="26.6" cy="38" r="1.3" fill={GRAPHITE} />
      </>);
}
