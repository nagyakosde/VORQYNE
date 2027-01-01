import React, { forwardRef, useMemo } from 'react';
import Svg, {
  Defs,
  ClipPath,
  Rect,
  Circle,
  Path,
  Text as SvgText,
  Image as SvgImage,
  Filter,
  FeGaussianBlur,
  FeMerge,
  FeMergeNode,
} from 'react-native-svg';
import * as Linking from 'expo-linking';
import { buildProfileLink, getQrMatrix, qrModulesToPath, qrGridSize } from '@/lib/profileQr';
import { productLogo } from './ProductLogo';
import { qrTemplateImage } from './QrTemplateImage';

// QR-megosztó kártya Ákos JAVÍTOTT sablonja alapján (2026-12-31,
// workspace/user/files/13654_11_m8z1.jpg — ez az irányadó változat).
// Ákos utasításai: „cseréld le erre a QR kódos felületet és köss
// mindent a helyére, hagytunk helyet a profilképnek, profil mellett a
// felhasználónévnek"; majd: „a sablonkép MINDENT tartalmaz — a bal
// felső Vissza is a kép része; a képernyőn ne legyen külön kezelőelem,
// a komplett sablonkép töltse ki a felületet, és a kép saját elemeire
// kerüljenek az átlátszó érintési felületek".
// A kártya ezért maga a sablon artworkje (QrTemplateImage) — a
// KOMPLETT sablon, vágás nélkül, amire az app élesen rárendereli a
// VALÓDI adatokat:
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
export const PROFILE_QR_CARD_HEIGHT = 2340;

// Az export (a megosztott PNG) a sablon EREDETI felbontásán készül
// (Ákos kérése, 2027-01-01: ha pixeles, javítsunk rajta — ne butítsuk
// le): a kártya SVG-je 1536×3328-as méretben renderelődik ki, így a
// beágyazott artwork (QrTemplateImage, szintén 1536×3328) és a vektoros
// elemek (QR, @név, Vissza felirat) is élesen kerülnek a képbe.
export const PROFILE_QR_EXPORT_WIDTH = 1536;
export const PROFILE_QR_EXPORT_HEIGHT = 3328;

// A sablon-geometria az 1080×2340-es artwork koordinátáiban (az eredeti
// 1536×3328-as sablonból mért arányokkal, skála 0,703125). A magas
// sablonban az elemcsoportok az eredeti sablonhoz képest függőlegesen
// eltolódnak, mert a háttér az elemcsoportok között kapott több teret
// (az eltolódások a sablonkészítéskor rögzített sávhatárokból
// számoltak, az elemek maguk pixelre változatlanok):
// - avatárkör középpontja (407, 1533) / 1536-széles sablon → (286, 1078);
//   a kör belső, képpel tölthető sugara 112 → 79.
// - a @név a sávban x=556-tól indul → 391; alapvonala ~1526 → 1073.
// - a QR-keret belsejének középpontja (771, 2148) → (542, 1510); a fehér
//   panel 470×470-es sablonméretben → 330×330, a QR-felület 300×300.
const AV = { cx: 286, cy: 1078, r: 79 };
const NAME = { x: 391, baseline: 1073 };
// Látható „‹ Vissza" felirat a bal felső sarokban, Ákos sablonképének
// (13660_22_99ks.jpg) stílusában: világos cián, neon fénnyel. A mintán
// PIXELRE MÉRT helye (1536×2048): a felirat doboza x 62–257,
// y 61–109 (chevron x 62–89, a szó x 116–257, betűmagasság ~38);
// a szárnyas V logó bal csúcsa x≈283, y≈165 — a felirat tehát a
// logótól jobbra és lefelé is tisztán elkülönül. A MAGAS sablonban a
// fejléc az eredetihez képest 90 sablonpixellel lejjebb ül (a felső
// űrsáv nőtt), ezért kártyakoordinátákban (skala 0,703125): chevron
// x=44, szó x=82, alapvonal=140, a felirat jobb széle ≈181, a logó
// csúcsa (199, 179) — az elkülönülés változatlan, átfedés nélkül.
// Ákos kérte (2027-01-01), hogy a felirat KISEBB, visszafogottabb
// legyen: a betűméret ezért a mintabeli arányhoz igazított 36
// (nem 50), a betűvastagság 700. A felirat a kártya része (a
// megosztott PNG-ben is látszik), és a 'back' érintési zóna
// pontosan fölötte van — maga a felirat a vissza-gomb.
const BACK_LABEL = { chevronX: 44, textX: 82, baseline: 140, fontSize: 36 };
const PANEL = { x: 377, y: 1345, size: 330, radius: 16 };
const QR_AREA = 300;

// Átlátszó érintési felületek a sablon SAJÁT elemei fölött (a kártya
// 1080×2340-es koordinátáiban, a magas sablonból mérve) — a képernyő
// ezeket teszi a komplett kép fölé, külön kezelőelemek nélkül:
// - back: a bal felső sarok, a kártyára renderelt látható „‹ Vissza"
//   felirat fölött (a felirat maga a vissza-gomb; a magas sablonban
//   a felirat kártyában y ≈ 106–140 között ül);
// - az ikonsor hat ikonja (középpontjaik sablonban x = 457, 580, 705,
//   832, 957, 1082; y ≈ 3050 → kártyában y ≈ 2145);
// - a MEGOSZTÁS gomb (sablonban x 284–751, y 3131–3235) és a
//   LINK MÁSOLÁSA gomb (sablonban x 783–1247, y 3131–3235).
// Ákos kérése (2027-01-01): az ikonsor ikonjai NE mind a
// rendszer-megosztót nyissák — mindegyik a SAJÁT alkalmazását nyissa
// meg (Messenger, Facebook, Instagram, TikTok, WhatsApp külön-külön),
// ezért minden ikon a saját akciónevét kapja; a képernyő (profile-qr)
// köti őket alkalmazásonkénti deep linkre / tartalék megosztásra. A
// megosztás-nyíl ikon és a MEGOSZTÁS gomb marad a rendszer-megosztó.
export type QrTouchAction =
  | 'back'
  | 'share'
  | 'copy'
  | 'messenger'
  | 'facebook'
  | 'instagram'
  | 'tiktok'
  | 'whatsapp';
export type QrTouchZone = {
  key: string;
  label: string;
  action: QrTouchAction;
  x: number;
  y: number;
  w: number;
  h: number;
};
export const QR_TOUCH_ZONES: QrTouchZone[] = [
  { key: 'back', label: 'Vissza', action: 'back', x: 0, y: 80, w: 235, h: 115 },
  { key: 'messenger', label: 'Messenger', action: 'messenger', x: 271, y: 2088, w: 100, h: 115 },
  { key: 'facebook', label: 'Facebook', action: 'facebook', x: 358, y: 2088, w: 100, h: 115 },
  { key: 'instagram', label: 'Instagram', action: 'instagram', x: 446, y: 2088, w: 100, h: 115 },
  { key: 'tiktok', label: 'TikTok', action: 'tiktok', x: 535, y: 2088, w: 100, h: 115 },
  { key: 'whatsapp', label: 'WhatsApp', action: 'whatsapp', x: 623, y: 2088, w: 100, h: 115 },
  { key: 'shareIcon', label: 'Megosztás', action: 'share', x: 711, y: 2088, w: 100, h: 115 },
  { key: 'shareMain', label: 'MEGOSZTÁS', action: 'share', x: 192, y: 2192, w: 344, h: 90 },
  { key: 'copy', label: 'LINK MÁSOLÁSA', action: 'copy', x: 544, y: 2192, w: 342, h: 90 },
];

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
        {/* Neon fény a „‹ Vissza" felirat körül, a sablon stílusában */}
        <Filter id="qrBackGlow" x="-40%" y="-40%" width="180%" height="180%">
          <FeGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
          <FeMerge>
            <FeMergeNode in="blur" />
            <FeMergeNode in="blur" />
            <FeMergeNode in="SourceGraphic" />
          </FeMerge>
        </Filter>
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

      {/* Látható „‹ Vissza" felirat a bal felső sarokban (Ákos kérése,
          2027-01-01): a sablon stílusában, cián neon fénnyel. Maga a
          felirat a vissza-gomb: a 'back' érintési zóna pontosan rajta
          van (QR_TOUCH_ZONES). */}
      <SvgText
        x={BACK_LABEL.chevronX}
        y={BACK_LABEL.baseline}
        fontSize={BACK_LABEL.fontSize}
        fontWeight="700"
        fill="#9FF8FF"
        filter="url(#qrBackGlow)"
      >
        {'‹'}
      </SvgText>
      <SvgText
        x={BACK_LABEL.textX}
        y={BACK_LABEL.baseline}
        fontSize={BACK_LABEL.fontSize}
        fontWeight="700"
        fill="#9FF8FF"
        filter="url(#qrBackGlow)"
      >
        {'Vissza'}
      </SvgText>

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
