import React from 'react';
import { Circle, Path } from 'react-native-svg';

import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Módosításkor kizárólag ezt a fájlt kell érinteni; a registry és
// minden más ikon változatlan marad. Nevek: logo-facebook
// Gyári színek: kék kör (#1877F2) fehér f betűvel, hogy sötét
// belépőgombon is jól látható legyen.
export function LogoFacebookIcon(_props: IconShapeProps) {
  return (
    <>
      <Circle cx="24" cy="24" r="24" fill="#1877F2" />
      <Path
        transform="scale(2)"
        fill="#FFFFFF"
        d="M10.125 23.2V15.542H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v7.657Z"
      />
    </>
  );
}
