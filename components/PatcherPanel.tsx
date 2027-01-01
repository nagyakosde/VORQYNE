import React, { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

// PatcherPanel — a terv szerinti keretezett „BETÖLTÉS &
// FRISSÍTÉS" panel (Ákos Gemini-terve, 2027-01-01): lecsapott
// sarkú cyberpunk keret react-native-svg-vel — nagyobb 45°-os
// csapás bal fent és jobb lent, kisebb a másik két sarkon —,
// cián → lila → magenta színátmenetes vonallal, sarok-
// kiemelésekkel és ferde neondísz-csíkokkal (hash marks).
// Kitöltés rgba(10,14,34,0.88), a Gemini-spec szerint.
//
// A keret a panel MÉRT méretére rajzolódik (onLayout), így
// minden képernyőn 1:1 dp pontossággal, torzítás nélkül áll; a
// mérés előtti első képkockán a sötét kitöltés önmagában látszik.
// A sáv ebben a keretben ül belső elemként — nem lebegő blokk
// egy hátteren, ezért nincs körülötte külön háttérlemez.
export default function PatcherPanel({ children }: { children: React.ReactNode }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.w || height !== size.h) setSize({ w: width, h: height });
  };

  const { w, h } = size;
  const i = 1; // a vonal félszélességéhez igazított belső eltolás
  const cTL = 18;
  const cTR = 9;
  const cBR = 18;
  const cBL = 9;
  const outline =
    `M ${i + cTL} ${i} ` +
    `L ${w - i - cTR} ${i} L ${w - i} ${i + cTR} ` +
    `L ${w - i} ${h - i - cBR} L ${w - i - cBR} ${h - i} ` +
    `L ${i + cBL} ${h - i} L ${i} ${h - i - cBL} ` +
    `L ${i} ${i + cTL} Z`;
  // Sarok-kiemelések: a csapott sarok és a szomszédos élek rövid
  // szakasza vastagabb, egyszínű vonallal (TL cián, BR magenta).
  const accentTL = `M ${i + cTL + 34} ${i} L ${i + cTL} ${i} L ${i} ${i + cTL} L ${i} ${i + cTL + 34}`;
  const accentBR =
    `M ${w - i - cBR - 34} ${h - i} L ${w - i - cBR} ${h - i} ` +
    `L ${w - i} ${h - i - cBR} L ${w - i} ${h - i - cBR - 34}`;
  // Ferde díszcsíkok: fent a TL sarok után lila–magenta vonások
  // (a részletkép szerint), lent középen magenta, a bal él mentén
  // a TL sarok alatt magenta vonalkák.
  const ticksTop = [0, 1, 2, 3]
    .map((k) => {
      const x = 58 + k * 11;
      return `M ${x} ${i + 1} L ${x + 4} ${i + 8}`;
    })
    .join(' ');
  const ticksBottom = [0, 1, 2, 3]
    .map((k) => {
      const x = w / 2 - 62 + k * 11;
      return `M ${x} ${h - i - 8} L ${x + 4} ${h - i - 1}`;
    })
    .join(' ');
  const ticksLeft = [0, 1, 2]
    .map((k) => `M ${i + 1} ${34 + k * 11} L ${i + 6} ${40 + k * 11}`)
    .join(' ');

  return (
    <View onLayout={onLayout} style={{ position: 'relative' }}>
      {w > 0 && h > 0 && (
        <Svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          style={{ position: 'absolute', top: 0, left: 0 }}
          pointerEvents="none"
        >
          <Defs>
            <SvgLinearGradient id="patcherPanelStroke" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#22D3EE" />
              <Stop offset="0.52" stopColor="#7C5CFF" />
              <Stop offset="1" stopColor="#EC4899" />
            </SvgLinearGradient>
          </Defs>
          <Path d={outline} fill="rgba(10,14,34,0.88)" stroke="none" />
          <Path
            d={outline}
            fill="none"
            stroke="url(#patcherPanelStroke)"
            strokeWidth={5}
            strokeOpacity={0.16}
          />
          <Path
            d={outline}
            fill="none"
            stroke="url(#patcherPanelStroke)"
            strokeWidth={1.5}
            strokeOpacity={0.95}
          />
          <Path d={accentTL} fill="none" stroke="#22D3EE" strokeWidth={2.6} />
          <Path d={accentBR} fill="none" stroke="#EC4899" strokeWidth={2.6} />
          <Path d={ticksTop} fill="none" stroke="#C44DFF" strokeWidth={2} strokeOpacity={0.8} />
          <Path d={ticksBottom} fill="none" stroke="#EC4899" strokeWidth={2} strokeOpacity={0.75} />
          <Path d={ticksLeft} fill="none" stroke="#EC4899" strokeWidth={2} strokeOpacity={0.85} />
        </Svg>
      )}
      <View style={{ paddingHorizontal: 15, paddingVertical: 16 }}>{children}</View>
    </View>
  );
}
