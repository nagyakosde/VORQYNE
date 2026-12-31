import React from 'react';
import { G, Rect } from 'react-native-svg';
import { GOLD } from './tokens';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: link, link-outline
// (QR-profil képernyő LINK MÁSOLÁSA gombjához készült, 2026-12-31.)
export function LinkIcon({ fill }: IconShapeProps) {
  return (<>
        <G transform="rotate(-45 19 29)">
          <Rect x="9" y="22.5" width="20" height="13" rx="6.5" fill="none" stroke={fill} strokeWidth="4.4" />
        </G>
        <G transform="rotate(-45 29 19)">
          <Rect x="19" y="12.5" width="20" height="13" rx="6.5" fill="none" stroke={GOLD} strokeWidth="4.4" />
        </G>
      </>);
}
