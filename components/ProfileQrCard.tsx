import React, { forwardRef, useMemo } from 'react';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Rect,
  Path,
  Text as SvgText,
  Image as SvgImage,
} from 'react-native-svg';
import * as Linking from 'expo-linking';
import { buildProfileLink, getQrMatrix, qrModulesToPath, qrGridSize } from '@/lib/profileQr';
import { productLogo } from './ProductLogo';

// VORQYNE témájú QR-profilkártya (Ákos specifikációja, 2026-12-31):
// sötét neon kártya, felül az eredeti szárnyas V logó (változatlan
// productLogo fájlból), középen a felhasználó saját profiljára mutató
// egyedi QR-kód, alatta a @felhasználónév. A kártya egyetlen SVG, így a
// képernyőn látott kép és a megosztott PNG pontosan ugyanaz (az SVG
// toDataURL exportja adja a megosztható képet, natív modul nélkül).
export const PROFILE_QR_CARD_WIDTH = 640;
export const PROFILE_QR_CARD_HEIGHT = 800;

type ProfileQrCardProps = {
  userId: string;
  username: string;
  width?: number;
};

const QR_PANEL = { x: 120, y: 232, size: 400, radius: 28 };
const QR_AREA = 352; // a fehér panelen belüli QR-felület (csendes zónával)

const ProfileQrCard = forwardRef<any, ProfileQrCardProps>(function ProfileQrCard(
  { userId, username, width = 320 },
  ref,
) {
  const link = useMemo(() => buildProfileLink(Linking.createURL, userId), [userId]);
  const matrix = useMemo(() => getQrMatrix(link), [link]);
  const path = useMemo(
    () => (matrix ? qrModulesToPath(matrix.size, matrix.data) : ''),
    [matrix],
  );
  const grid = matrix ? qrGridSize(matrix.size) : 0;
  const modulePx = grid ? QR_AREA / grid : 0;
  const qrX = QR_PANEL.x + (QR_PANEL.size - QR_AREA) / 2;
  const qrY = QR_PANEL.y + (QR_PANEL.size - QR_AREA) / 2;
  const height = Math.round((width * PROFILE_QR_CARD_HEIGHT) / PROFILE_QR_CARD_WIDTH);

  return (
    <Svg
      ref={ref}
      width={width}
      height={height}
      viewBox={`0 0 ${PROFILE_QR_CARD_WIDTH} ${PROFILE_QR_CARD_HEIGHT}`}
    >
      <Defs>
        <LinearGradient id="profileQrBg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#16213D" />
          <Stop offset="0.55" stopColor="#0D1326" />
          <Stop offset="1" stopColor="#070B19" />
        </LinearGradient>
        <LinearGradient id="profileQrBorder" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#22D3EE" />
          <Stop offset="0.5" stopColor="#9D4EDD" />
          <Stop offset="1" stopColor="#EC4899" />
        </LinearGradient>
      </Defs>

      <Rect
        x={4}
        y={4}
        width={PROFILE_QR_CARD_WIDTH - 8}
        height={PROFILE_QR_CARD_HEIGHT - 8}
        rx={36}
        fill="url(#profileQrBg)"
        stroke="url(#profileQrBorder)"
        strokeWidth={2.5}
      />

      {/* Eredeti szárnyas V logó, a változatlan productLogo fájlból */}
      <SvgImage
        x={274}
        y={34}
        width={92}
        height={92}
        href={productLogo.uri}
        preserveAspectRatio="xMidYMid meet"
      />
      <SvgText
        x={320}
        y={178}
        textAnchor="middle"
        fontSize={34}
        fontWeight="900"
        letterSpacing={5}
        fill="#FAFCFE"
      >
        VORQYNE
      </SvgText>
      <SvgText
        x={320}
        y={208}
        textAnchor="middle"
        fontSize={15}
        fontWeight="700"
        letterSpacing={3}
        fill="#F59E0B"
      >
        YOUR WORLD. YOUR STAGE.
      </SvgText>

      {/* QR-kód fehér panelen, a beolvashatóságért kötelező kontraszttal */}
      <Rect
        x={QR_PANEL.x}
        y={QR_PANEL.y}
        width={QR_PANEL.size}
        height={QR_PANEL.size}
        rx={QR_PANEL.radius}
        fill="#FFFFFF"
      />
      {!!matrix && (
        <Path
          d={path}
          fill="#0B0B16"
          transform={`translate(${qrX} ${qrY}) scale(${modulePx})`}
        />
      )}

      {/* A @név a QR alatt, ahogy Ákos kérte */}
      <SvgText
        x={320}
        y={716}
        textAnchor="middle"
        fontSize={31}
        fontWeight="800"
        fill="#FFFFFF"
      >
        {username}
      </SvgText>
      <SvgText x={320} y={750} textAnchor="middle" fontSize={16} fill="#B9C2DC">
        Olvass be, és nyisd meg a profilomat a VORQYNE-ban
      </SvgText>
    </Svg>
  );
});

export default ProfileQrCard;
