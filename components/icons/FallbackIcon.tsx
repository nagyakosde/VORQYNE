import React from 'react';
import { Circle, Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: ismeretlen név tartalék-ikonja, külön fájlban.
export function FallbackIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M24 3l4.5 15L44 22.5 28.5 27 24 43l-4.5-16L4 22.5 19.5 18Z" fill={fill} />
        <Circle cx="39" cy="8" r="3" fill={GOLD} />
      </>);
}
