import React, { forwardRef, useMemo } from 'react';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Path,
  Circle,
  Ellipse,
  Polygon,
  ClipPath,
  Text as SvgText,
  Image as SvgImage,
} from 'react-native-svg';
import * as Linking from 'expo-linking';
import { buildProfileLink, getQrMatrix, qrModulesToPath, qrGridSize } from '@/lib/profileQr';
import { productLogo } from './ProductLogo';

// QR-megosztó kártya Ákos JAVÍTOTT sablonja alapján (2026-12-31,
// workspace/user/files/13654_11_m8z1.jpg — ez az irányadó változat),
// annak elrendezését követve:
//   felül az eredeti szárnyas V logó + VORQYNE felirat és
//   „CREATE · CONNECT · INSPIRE"; nagy cím: „OSZD MEG A PROFILOD!";
//   alatta sáv a felhasználó profilképével (körben), a valódi
//   @felhasználónevével és „Csatlakozz hozzám a VORQYNE-on!" szöveggel;
//   középen nagy neon keret, benne a felhasználó valódi QR-kódja
//   (a saját profiljára mutató deep link); alul „OLVASD BE A QR-KÓDOT /
//   Nézd a videóimat, kövess és pörgessünk együtt!" sáv.
// A javított sablon alján lévő ikonsor (Messenger, Facebook, Instagram,
// TikTok, WhatsApp, megosztás) és a MEGOSZTÁS / LINK MÁSOLÁSA gombok
// NEM a kép részei: azok a QR-profil képernyőn élő, működő kezelőelemek
// a kártya alatt. A korábbi sablon lábléce ebben a változatban nincs,
// ezért itt sem szerepel.
// A sablon AI-generált logója csak elrendezési referencia volt: a logó
// itt az app eredeti, változatlan productLogo fájljából jön, a sablon
// helykitöltő neve helyett pedig mindig a felhasználó valódi @neve
// kerül a sávba. A QR a kereten belül fehér panelen áll,
// hogy éles és biztosan beolvasható legyen. A kártya egyetlen SVG: a
// képernyőn látott kép és a megosztott PNG (toDataURL export) pontosan
// ugyanaz, az app rendereli élesen.
export const PROFILE_QR_CARD_WIDTH = 900;
export const PROFILE_QR_CARD_HEIGHT = 1010;

type ProfileQrCardProps = {
  userId: string;
  username: string;
  avatarUrl?: string | null;
  isOwner?: boolean;
  width?: number;
};

// Négyszögű csillag (szikra) útvonala a kozmikus háttérhez.
function sparkle(cx: number, cy: number, r: number): string {
  const k = r * 0.22;
  return [
    `M${cx} ${cy - r}`,
    `L${cx + k} ${cy - k}`,
    `L${cx + r} ${cy}`,
    `L${cx + k} ${cy + k}`,
    `L${cx} ${cy + r}`,
    `L${cx - k} ${cy + k}`,
    `L${cx - r} ${cy}`,
    `L${cx - k} ${cy - k}`,
    'Z',
  ].join(' ');
}

const STARS: Array<[number, number, number, string]> = [
  // [x, y, r, szín] — apró csillagpontok a sablon kozmikus hátteréhez
  [60, 300, 2.2, '#FFFFFF'], [150, 120, 1.8, '#B9C2DC'], [820, 90, 2.4, '#FFFFFF'],
  [860, 420, 1.8, '#B9C2DC'], [70, 620, 2.0, '#FFFFFF'], [845, 700, 2.2, '#B9C2DC'],
  [120, 900, 1.8, '#FFFFFF'], [790, 960, 2.0, '#FFFFFF'], [420, 60, 1.6, '#B9C2DC'],
  [560, 250, 1.5, '#FFFFFF'], [40, 460, 1.6, '#FFFFFF'], [880, 240, 1.7, '#B9C2DC'],
];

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

  // QR-panel a neon kereten belül: fehér panel 280×280, a QR-felület 240.
  const PANEL = { x: 310, y: 548, size: 280, radius: 18 };
  const QR_AREA = 240;
  const modulePx = grid ? QR_AREA / grid : 0;
  const qrX = PANEL.x + (PANEL.size - QR_AREA) / 2;
  const qrY = PANEL.y + (PANEL.size - QR_AREA) / 2;

  // Avatárkör a sáv bal szélén, a sablon szerint átfedéssel.
  const AV = { cx: 168, cy: 428, r: 78, imgR: 71 };

  const nameFontSize = username.length > 18 ? 30 : username.length > 14 ? 34 : 39;
  const height = Math.round((width * PROFILE_QR_CARD_HEIGHT) / PROFILE_QR_CARD_WIDTH);

  return (
    <Svg
      ref={ref}
      width={width}
      height={height}
      viewBox={`0 0 ${PROFILE_QR_CARD_WIDTH} ${PROFILE_QR_CARD_HEIGHT}`}
    >
      <Defs>
        <LinearGradient id="qrTplBg" x1="0" y1="0" x2="0.7" y2="1">
          <Stop offset="0" stopColor="#0B1030" />
          <Stop offset="0.5" stopColor="#0A0C24" />
          <Stop offset="1" stopColor="#070B19" />
        </LinearGradient>
        <LinearGradient id="qrTplNeon" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#22D3EE" />
          <Stop offset="0.5" stopColor="#9D4EDD" />
          <Stop offset="1" stopColor="#EC4899" />
        </LinearGradient>
        <LinearGradient id="qrTplWord" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#67E8F9" />
          <Stop offset="0.55" stopColor="#C084FC" />
          <Stop offset="1" stopColor="#F472B6" />
        </LinearGradient>
        <RadialGradient id="qrTplNebulaPink" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#EC4899" stopOpacity="0.20" />
          <Stop offset="1" stopColor="#EC4899" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="qrTplNebulaPurple" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#7C3AED" stopOpacity="0.22" />
          <Stop offset="1" stopColor="#7C3AED" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="qrTplNebulaBlue" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#2563EB" stopOpacity="0.18" />
          <Stop offset="1" stopColor="#2563EB" stopOpacity="0" />
        </RadialGradient>
        <ClipPath id="qrAvatarClip">
          <Circle cx={AV.cx} cy={AV.cy} r={AV.imgR} />
        </ClipPath>
      </Defs>

      {/* Kozmikus háttér ködökkel és csillagokkal */}
      <Rect x={0} y={0} width={900} height={1010} fill="url(#qrTplBg)" />
      <Ellipse cx={770} cy={290} rx={360} ry={210} fill="url(#qrTplNebulaPink)" />
      <Ellipse cx={130} cy={740} rx={320} ry={240} fill="url(#qrTplNebulaPurple)" />
      <Ellipse cx={720} cy={880} rx={280} ry={170} fill="url(#qrTplNebulaBlue)" />
      {STARS.map(([x, y, r, fill], i) => (
        <Circle key={i} cx={x} cy={y} r={r} fill={fill} opacity={0.8} />
      ))}
      <Path d={sparkle(96, 372, 15)} fill="#A5F3FC" opacity={0.9} />
      <Path d={sparkle(812, 386, 13)} fill="#F0ABFC" opacity={0.9} />
      <Path d={sparkle(196, 660, 11)} fill="#A5F3FC" opacity={0.8} />
      <Path d={sparkle(726, 838, 10)} fill="#F0ABFC" opacity={0.8} />

      {/* Sarokdíszek (a sablon tech-kerete) */}
      <Path d="M14 92 V30 Q14 14 30 14 H92" fill="none" stroke="url(#qrTplNeon)" strokeWidth={3} opacity={0.85} />
      <Path d="M808 14 H870 Q886 14 886 30 V92" fill="none" stroke="url(#qrTplNeon)" strokeWidth={3} opacity={0.85} />
      <Path d="M886 918 V980 Q886 996 870 996 H808" fill="none" stroke="url(#qrTplNeon)" strokeWidth={3} opacity={0.85} />
      <Path d="M92 996 H30 Q14 996 14 980 V918" fill="none" stroke="url(#qrTplNeon)" strokeWidth={3} opacity={0.85} />

      {/* Fejléc: eredeti szárnyas V logó + VORQYNE + CREATE · CONNECT · INSPIRE */}
      <SvgImage
        x={92}
        y={54}
        width={172}
        height={172}
        href={productLogo.uri}
        preserveAspectRatio="xMidYMid meet"
      />
      <SvgText
        x={292}
        y={142}
        fontSize={84}
        fontWeight="900"
        letterSpacing={2}
        fill="url(#qrTplWord)"
      >
        VORQYNE
      </SvgText>
      <SvgText
        x={296}
        y={188}
        fontSize={26}
        fontWeight="700"
        letterSpacing={5}
        fill="#67E8F9"
      >
        CREATE · CONNECT · INSPIRE
      </SvgText>

      {/* Nagy cím */}
      <SvgText
        x={450}
        y={322}
        textAnchor="middle"
        fontSize={57}
        fontWeight="900"
        letterSpacing={1}
        fill="#93E6FF"
      >
        OSZD MEG A PROFILOD!
      </SvgText>

      {/* Profilképes sáv: körben a profilkép, valódi @név, csatlakozós szöveg */}
      <Rect
        x={168}
        y={368}
        width={648}
        height={120}
        rx={24}
        fill="#0D1326"
        fillOpacity={0.88}
        stroke="url(#qrTplNeon)"
        strokeWidth={2}
      />
      <Circle cx={AV.cx} cy={AV.cy} r={AV.r} fill="#0D1326" stroke="url(#qrTplNeon)" strokeWidth={4} />
      {avatarUrl ? (
        <SvgImage
          x={AV.cx - AV.imgR}
          y={AV.cy - AV.imgR}
          width={AV.imgR * 2}
          height={AV.imgR * 2}
          href={avatarUrl}
          preserveAspectRatio="xMidYMid slice"
          clipPath="url(#qrAvatarClip)"
        />
      ) : isOwner ? (
        <SvgImage
          x={AV.cx - 52}
          y={AV.cy - 52}
          width={104}
          height={104}
          href={productLogo.uri}
          preserveAspectRatio="xMidYMid meet"
          clipPath="url(#qrAvatarClip)"
        />
      ) : (
        <>
          <Circle cx={AV.cx} cy={AV.cy - 24} r={25} fill="#B9C2DC" />
          <Path
            d={`M${AV.cx - 44} ${AV.cy + 52} C${AV.cx - 40} ${AV.cy + 12} ${AV.cx + 40} ${AV.cy + 12} ${AV.cx + 44} ${AV.cy + 52} Z`}
            fill="#B9C2DC"
          />
        </>
      )}
      {/* Kis jelvénykör az avatár jobb alsó sarkán (fejhallgató, mint a sablonon) */}
      <Circle cx={226} cy={492} r={23} fill="#0D1326" stroke="url(#qrTplNeon)" strokeWidth={2.5} />
      <Path
        d="M213 494 v-6 a13 13 0 0 1 26 0 v6"
        fill="none"
        stroke="#67E8F9"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Rect x={209} y={492} width={8} height={13} rx={4} fill="#67E8F9" />
      <Rect x={235} y={492} width={8} height={13} rx={4} fill="#EC4899" />
      <SvgText x={272} y={426} fontSize={nameFontSize} fontWeight="900" fill="#FFFFFF">
        {username}
      </SvgText>
      <SvgText x={272} y={466} fontSize={25} fill="#FAFCFE">
        Csatlakozz hozzám a VORQYNE-on!
      </SvgText>

      {/* Középső neon keret a valódi QR-kóddal */}
      <Rect
        x={286}
        y={520}
        width={328}
        height={330}
        rx={26}
        fill="#0A0E22"
        fillOpacity={0.55}
        stroke="url(#qrTplNeon)"
        strokeWidth={5}
      />
      <Path d="M308 572 V544 H336" fill="none" stroke="#22D3EE" strokeWidth={6} strokeLinecap="round" />
      <Path d="M564 544 H592 V572" fill="none" stroke="#EC4899" strokeWidth={6} strokeLinecap="round" />
      <Path d="M308 798 V826 H336" fill="none" stroke="#9D4EDD" strokeWidth={6} strokeLinecap="round" />
      <Path d="M564 826 H592 V798" fill="none" stroke="#22D3EE" strokeWidth={6} strokeLinecap="round" />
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

      {/* Alsó sáv: OLVASD BE A QR-KÓDOT */}
      <Polygon
        points="118,884 782,884 804,906 804,956 782,978 118,978 96,956 96,906"
        fill="#0D1326"
        fillOpacity={0.78}
        stroke="url(#qrTplNeon)"
        strokeWidth={2.5}
      />
      <SvgText
        x={450}
        y={940}
        textAnchor="middle"
        fontSize={40}
        fontWeight="900"
        letterSpacing={1}
        fill="#93E6FF"
      >
        OLVASD BE A QR-KÓDOT
      </SvgText>
      <SvgText x={450} y={968} textAnchor="middle" fontSize={21} fill="#FAFCFE">
        Nézd a videóimat, kövess és pörgessünk együtt!
      </SvgText>
    </Svg>
  );
});

export default ProfileQrCard;
