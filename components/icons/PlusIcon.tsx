import React from 'react';
import { Path } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: plus, add
export function PlusIcon({ fill }: IconShapeProps) {
  return (<>
        <Path d="M21 10h6v11h11v6H27v11h-6V27H10v-6h11Z" fill={fill} />
        <Path d="M38 4l1.4 4.2L43.6 9.6l-4.2 1.4L38 15.2l-1.4-4.2-4.2-1.4 4.2-1.4Z" fill={GOLD} />
      </>);
}
