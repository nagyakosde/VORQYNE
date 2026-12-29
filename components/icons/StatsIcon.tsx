import React from 'react';
import { Rect } from 'react-native-svg';
import { GOLD, ICE } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: stats, bar-chart, analytics
export function StatsIcon({ fill }: IconShapeProps) {
  return (<>
        <Rect x="7" y="26" width="8" height="16" rx="3" fill={ICE} />
        <Rect x="20" y="16" width="8" height="26" rx="3" fill={fill} />
        <Rect x="33" y="6" width="8" height="36" rx="3" fill={GOLD} />
      </>);
}
