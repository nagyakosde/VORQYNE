import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { ownerFrameColorAtAngle, ownerFrameMetrics } from '@/lib/ownerFrame';

// OWNER neon aura keret a referenciakép alapján: bal oldalt magenta,
// fent lila, jobb oldalt kék, lent cián, vékony fényes belső él,
// külső puha glow, csillag-szikrák és finom füstös fénycsíkok kívül.
// Kereten belül átlátszó (fehér háttér nincs), verified badge nincs
// beleégetve. Csak a külső fényréteg mozog végtelenül (360° / 12 mp,
// lineáris), a belső gyűrű stabil, varrat/vágás/ismétlés nélkül.
const SEGMENTS = 72;
const SPARKS = [
  { angle: -38, color: '#22D3EE', scale: 1 },
  { angle: 142, color: '#EC4899', scale: 0.9 },
  { angle: -128, color: '#EC4899', scale: 0.6 },
  { angle: 52, color: '#3B82F6', scale: 0.55 },
];
const WISPS = [-115, -72, -18, 38, 96, 168];

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const s = (startDeg * Math.PI) / 180;
  const e = (endDeg * Math.PI) / 180;
  const x1 = cx + Math.cos(s) * r;
  const y1 = cy + Math.sin(s) * r;
  const x2 = cx + Math.cos(e) * r;
  const y2 = cy + Math.sin(e) * r;
  return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`;
}

function SegmentedRing({ center, radius, strokeWidth, opacity = 1 }: { center: number; radius: number; strokeWidth: number; opacity?: number }) {
  const step = 360 / SEGMENTS;
  return (
    <>
      {Array.from({ length: SEGMENTS }, (_, i) => {
        const start = i * step;
        return (
          <Path
            key={i}
            d={arcPath(center, center, radius, start - 0.6, start + step + 0.6)}
            fill="none"
            stroke={ownerFrameColorAtAngle(start + step / 2)}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            opacity={opacity}
          />
        );
      })}
    </>
  );
}

function starPoints(cx: number, cy: number, r: number) {
  const inner = r * 0.22;
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : inner;
    pts.push(`${cx + Math.cos(angle) * rad},${cy + Math.sin(angle) * rad}`);
  }
  return pts.join(' ');
}

export default function OwnerNeonAuraFrame({ size = 44 }: { size?: number }) {
  const metrics = ownerFrameMetrics(size);
  const rotate = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => { if (alive) setReducedMotion(!!value); })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => setReducedMotion(!!value));
    return () => { alive = false; sub?.remove?.(); };
  }, []);

  useEffect(() => {
    if (reducedMotion) { rotate.setValue(0); pulse.setValue(0.5); return; }
    const spin = Animated.loop(
      Animated.timing(rotate, { toValue: 1, duration: metrics.rotationMs, easing: Easing.linear, useNativeDriver: true }),
    );
    const breathing = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    spin.start(); breathing.start();
    return () => { spin.stop(); breathing.stop(); };
  }, [reducedMotion, metrics.rotationMs, rotate, pulse]);

  const pad = metrics.outerGlowPadding;
  const box = size + pad * 2;
  const center = box / 2;
  const ringR = size / 2 + metrics.ringStroke * 0.9;
  const glowR = ringR + pad * 0.4;
  const rotation = rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const glowOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [metrics.glowOpacityMin + 0.12, metrics.glowOpacityMax + 0.14],
  });
  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [metrics.pulseMin + 0.1, metrics.pulseMax] });

  return (
    <View
      pointerEvents="none"
      accessibilityLabel="OWNER neon keret"
      style={{ position: 'absolute', left: -pad, top: -pad, width: box, height: box }}
    >
      {/* Külső puha glow + szikrák + füstcsíkok: ez mozog végtelenül */}
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: box, height: box, opacity: glowOpacity, transform: [{ rotate: rotation }, { scale: glowScale }] }}>
        <Svg width={box} height={box}>
          <SegmentedRing center={center} radius={glowR} strokeWidth={Math.max(4, pad * 0.95)} opacity={0.55} />
          <SegmentedRing center={center} radius={glowR + pad * 0.28} strokeWidth={Math.max(2, pad * 0.5)} opacity={0.25} />
          {WISPS.map((angle) => {
            const rad = (angle * Math.PI) / 180;
            const x1 = center + Math.cos(rad) * (glowR + pad * 0.1);
            const y1 = center + Math.sin(rad) * (glowR + pad * 0.1);
            const x2 = center + Math.cos(rad + 0.35) * (glowR + pad * 0.75);
            const y2 = center + Math.sin(rad + 0.35) * (glowR + pad * 0.75);
            const mx = center + Math.cos(rad + 0.12) * (glowR + pad * 0.55);
            const my = center + Math.sin(rad + 0.12) * (glowR + pad * 0.55);
            return (
              <Path
                key={angle}
                d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                fill="none"
                stroke={ownerFrameColorAtAngle(angle)}
                strokeWidth={Math.max(1, size * 0.014)}
                strokeLinecap="round"
                opacity={0.4}
              />
            );
          })}
          {SPARKS.map((spark) => {
            const rad = (spark.angle * Math.PI) / 180;
            const cx = center + Math.cos(rad) * (glowR + pad * 0.45);
            const cy = center + Math.sin(rad) * (glowR + pad * 0.45);
            return (
              <Polygon
                key={spark.angle}
                points={starPoints(cx, cy, Math.max(3, size * 0.075) * spark.scale)}
                fill={spark.color}
                opacity={0.9}
              />
            );
          })}
          {SPARKS.map((spark) => {
            const rad = ((spark.angle + 24) * Math.PI) / 180;
            return (
              <Circle
                key={`dot${spark.angle}`}
                cx={center + Math.cos(rad) * (glowR + pad * 0.6)}
                cy={center + Math.sin(rad) * (glowR + pad * 0.6)}
                r={Math.max(1, size * 0.016)}
                fill={spark.color}
                opacity={0.7}
              />
            );
          })}
        </Svg>
      </Animated.View>
      {/* Belső gyűrű: stabil, referenciakép színelhelyezésével */}
      <Svg width={box} height={box} style={{ position: 'absolute', left: 0, top: 0 }}>
        <SegmentedRing center={center} radius={ringR} strokeWidth={metrics.ringStroke * 1.7} opacity={0.35} />
        <SegmentedRing center={center} radius={ringR} strokeWidth={metrics.ringStroke} />
        <Circle cx={center} cy={center} r={ringR - metrics.ringStroke * 0.8} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth={Math.max(1, metrics.ringStroke * 0.32)} />
      </Svg>
    </View>
  );
}
