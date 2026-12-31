import React, { forwardRef, useMemo } from 'react';
import Svg, {
  Defs,
  ClipPath,
  Rect,
  Circle,
  Path,
  Text as SvgText,
  Image as SvgImage,
} from 'react-native-svg';
import * as Linking from 'expo-linking';
import { buildProfileLink, getQrMatrix, qrModulesToPath, qrGridSize } from '@/lib/profileQr';
import { productLogo } from './ProductLogo';
import { qrTemplateImage } from './QrTemplateImage';

// QR-megosztó kártya Ákos JAVÍTOTT sablonja alapján (2026-12-31,
// workspace/user/files/13654_11_m8z1.jpg — ez az irányadó változat).
// Ákos utasítása: „cseréld le erre a QR kódos felületet és köss mindent
// a helyére, hagytunk helyet a profilképnek, profil mellett a
// felhasználónévnek". A kártya ezért maga a sablon artworkje
// (QrTemplateImage — a helykitöltő @név kitakarva, a kép az OLVASD BE
// sáv alatt vágva, mert az ikonsor és a két gomb a képernyőn élő
// kezelőelem), amire az app élesen rárendereli a VALÓDI adatokat:
//   - a bal oldali körbe a felhasználó valódi profilképét (owner-nél a
//     változatlan szárnyas V logót; fotó nélkül a sablon saját
//     személy-glyphje marad, nem rajzolunk rá semmit),
//   - a sávba a felhasználó valódi @nevét, nagyban,
//   - a középső neon keretbe a felhasználó valódi QR-kódját (a saját
//     profiljára mutató deep link), fehér panelen, hogy biztosan
//     beolvasható legyen.
// A sablon helykitöltő feliratai így sehol nem jelennek meg: a
// QR-panel teljesen lefedi a keret belsejét (ahol a sablonban a
// helykitöltő szöveg állt), a név helye pedig az artworkben üres.
// A kártya egyetlen SVG: a képernyőn látott kép és a megosztott PNG
// (toDataURL export) pontosan ugyanaz.
export const PROFILE_QR_CARD_WIDTH = 1080;
export const PROFILE_QR_CARD_HEIGHT = 1220;

// A sablon-geometria az 1080×1220-as artwork koordinátáiban (az eredeti
// 1536×2048-as sablonból mért arányokkal):
// - avatárkör középpontja (407, 715) / 1536-széles sablon → (286, 503);
//   a kör belső, képpel tölthető sugara 112 → 79.
// - a @név a sávban x=556-tól indul → 391; alapvonala ~712 → 501.
// - a QR-keret belsejének középpontja (771, 1168) → (542, 821); a fehér
//   panel 470×470-es sablonméretben → 330×330, a QR-felület 300×300.
const AV = { cx: 286, cy: 503, r: 79 };
const NAME = { x: 391, baseline: 498 };
const PANEL = { x: 377, y: 656, size: 330, radius: 16 };
const QR_AREA = 300;

type ProfileQrCardProps = {
  userId: string;
  username: string;
  avatarUrl?: string | null;
  isOwner?: boolean;
  width?: number;
};

const ProfileQrCard = forwardRef<any, ProfileQrCardProps>(function ProfileQrCard(
  { userId, username, avatarUrl, isOwner, width = 340 },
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
  const qrX = PANEL.x + (PANEL.size - QR_AREA) / 2;
  const qrY = PANEL.y + (PANEL.size - QR_AREA) / 2;

  const nameFontSize = username.length > 18 ? 33 : username.length > 14 ? 39 : 46;
  const height = Math.round((width * PROFILE_QR_CARD_HEIGHT) / PROFILE_QR_CARD_WIDTH);

  return (
    <Svg
      ref={ref}
      width={width}
      height={height}
      viewBox={`0 0 ${PROFILE_QR_CARD_WIDTH} ${PROFILE_QR_CARD_HEIGHT}`}
    >
      <Defs>
        <ClipPath id="qrAvatarClip">
          <Circle cx={AV.cx} cy={AV.cy} r={AV.r} />
        </ClipPath>
      </Defs>

      {/* Ákos sablonjának artworkje, teljes felületen */}
      <SvgImage
        x={0}
        y={0}
        width={PROFILE_QR_CARD_WIDTH}
        height={PROFILE_QR_CARD_HEIGHT}
        href={qrTemplateImage.uri}
        preserveAspectRatio="xMidYMid meet"
      />

      {/* Valódi profilkép a sablon bal oldali körében */}
      {avatarUrl ? (
        <SvgImage
          x={AV.cx - AV.r}
          y={AV.cy - AV.r}
          width={AV.r * 2}
          height={AV.r * 2}
          href={avatarUrl}
          preserveAspectRatio="xMidYMid slice"
          clipPath="url(#qrAvatarClip)"
        />
      ) : isOwner ? (
        <>
          <Circle cx={AV.cx} cy={AV.cy} r={AV.r} fill="#0D1326" />
          <SvgImage
            x={AV.cx - 54}
            y={AV.cy - 54}
            width={108}
            height={108}
            href={productLogo.uri}
            preserveAspectRatio="xMidYMid meet"
            clipPath="url(#qrAvatarClip)"
          />
        </>
      ) : null}

      {/* Valódi @név a sávban, a profilkép mellett */}
      <SvgText x={NAME.x} y={NAME.baseline} fontSize={nameFontSize} fontWeight="900" fill="#FFFFFF">
        {username}
      </SvgText>

      {/* Valódi QR-kód a középső neon keretben, fehér panelen */}
      <Rect
        x={PANEL.x}
        y={PANEL.y}
        width={PANEL.size}
        height={PANEL.size}
        rx={PANEL.radius}
        fill="#FFFFFF"
      />
      {!!matrix && (
        <Path
          d={path}
          fill="#0B0B16"
          transform={`translate(${qrX} ${qrY}) scale(${modulePx})`}
        />
      )}
    </Svg>
  );
});

export default ProfileQrCard;
