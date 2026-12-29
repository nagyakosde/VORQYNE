import React from 'react';
import { Circle, Rect } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: settings, options
export function SettingsIcon({ fill }: IconShapeProps) {
  return (<>
        <Circle cx="24" cy="24" r="9" fill={fill} /><Circle cx="24" cy="24" r="3.6" fill={GOLD} />
        {[0, 60, 120, 180, 240, 300].map(a => <Rect key={a} x="21" y="3" width="6" height="11" rx="3" fill={fill} transform={`rotate(${a} 24 24)`} />)}
      </>);
}
