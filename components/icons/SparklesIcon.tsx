import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: sparkles, flash, flame
export function SparklesIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M24 3l4.5 15L44 22.5 28.5 27 24 43l-4.5-16L4 22.5 19.5 18Z" fill={fill} />
        <Circle cx="39" cy="8" r="3" fill={GOLD} /><Circle cx="8" cy="38" r="2.6" fill={ICE} />
      </>);
}
