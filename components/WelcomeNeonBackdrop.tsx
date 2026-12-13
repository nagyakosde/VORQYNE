import React from 'react';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

type GlowPathProps = {
  d: string;
  color: string;
  width?: number;
};

function GlowPath({ d, color, width = 2 }: GlowPathProps) {
  return (
    <>
      <Path d={d} fill="none" stroke={color} strokeWidth={width * 8} strokeOpacity={0.075} strokeLinecap="round" />
      <Path d={d} fill="none" stroke={color} strokeWidth={width * 3} strokeOpacity={0.2} strokeLinecap="round" />
      <Path d={d} fill="none" stroke={color} strokeWidth={width} strokeOpacity={0.88} strokeLinecap="round" />
    </>
  );
}

export default function WelcomeNeonBackdrop() {
  return (
    <Svg
      pointerEvents="none"
      width="100%"
      height="100%"
      viewBox="0 0 390 844"
      preserveAspectRatio="xMidYMid slice"
      style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
    >
      <Defs>
        <RadialGradient id="pinkAtmosphere" cx="0" cy="0" rx="1" ry="1" gradientUnits="objectBoundingBox">
          <Stop offset="0" stopColor="#C817B7" stopOpacity="0.22" />
          <Stop offset="0.55" stopColor="#7415A7" stopOpacity="0.08" />
          <Stop offset="1" stopColor="#05030C" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="blueAtmosphere" cx="1" cy="1" rx="1" ry="1" gradientUnits="objectBoundingBox">
          <Stop offset="0" stopColor="#126BDF" stopOpacity="0.2" />
          <Stop offset="0.58" stopColor="#123A91" stopOpacity="0.07" />
          <Stop offset="1" stopColor="#05030C" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="pinkStroke" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FB31D7" />
          <Stop offset="0.5" stopColor="#D71BCE" />
          <Stop offset="1" stopColor="#8B43FF" />
        </LinearGradient>
        <LinearGradient id="blueStroke" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#27D7FF" />
          <Stop offset="0.55" stopColor="#2477FF" />
          <Stop offset="1" stopColor="#7E4BFF" />
        </LinearGradient>
      </Defs>

      <Rect x="0" y="0" width="390" height="844" fill="#05030C" />
      <Ellipse cx="3" cy="90" rx="165" ry="245" fill="url(#pinkAtmosphere)" />
      <Ellipse cx="390" cy="748" rx="190" ry="245" fill="url(#blueAtmosphere)" />

      <GlowPath
        d="M -34 54 C 32 102, 14 174, 64 222 S 111 302, 34 365"
        color="url(#pinkStroke)"
        width={2.2}
      />
      <GlowPath
        d="M 424 32 C 344 103, 411 166, 354 225 S 361 318, 424 356"
        color="url(#pinkStroke)"
        width={1.8}
      />
      <GlowPath
        d="M -42 552 C 35 520, 20 608, 79 652 S 104 757, -31 818"
        color="url(#pinkStroke)"
        width={2}
      />
      <GlowPath
        d="M 430 405 C 345 441, 389 505, 337 556 S 363 631, 431 666"
        color="url(#blueStroke)"
        width={2}
      />
      <GlowPath
        d="M 410 671 C 310 698, 367 775, 290 832 S 314 910, 420 946"
        color="url(#blueStroke)"
        width={2}
      />
      <GlowPath
        d="M -24 836 C 70 758, 116 787, 185 841 S 319 876, 420 787"
        color="url(#pinkStroke)"
        width={1.8}
      />
    </Svg>
  );
}
