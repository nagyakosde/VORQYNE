// OWNER profilképkeret (Gemini-terv, Ákos kérése 2026-12-31):
// kör alakú neon keret, kereten belül háttérszín nélkül (átlátszó),
// ellenőrzött fiók ikon nélkül (az külön overlay marad), kívül a
// fényhatás végtelenül mozog, képvágás vagy ismétlés nélkül.
// Csak role='owner' esetén renderelhető; jogosulatlanul fallback: nincs keret.
export const OWNER_FRAME_ID = 'owner_neon_aura';
export const OWNER_FRAME_COLORS = ['#22D3EE', '#8B5CF6', '#EC4899', '#8B5CF6', '#22D3EE'];
export const OWNER_FRAME_ROTATION_MS = 12000;

// Az OWNER aktív slotjában az új keret lép a régi helyére: OWNER-nél
// mindig ez az aktív, a régi hozzárendelés deprecated/rejtve.
// Nem-OWNER a keretet nem viselheti: owner_neon_aura nála üresre esik vissza.
// A többi (nem-OWNER) keret változatlan.
export function resolveAvatarFrameId(role, frameId) {
  if (role === 'owner') return OWNER_FRAME_ID;
  if (frameId === OWNER_FRAME_ID) return '';
  return typeof frameId === 'string' ? frameId : '';
}

export function isOwnerFrameId(frameId) {
  return frameId === OWNER_FRAME_ID;
}

// Méretek a Gemini-spec szerint: külső glow-padding size*0.22,
// gyűrűvastagság max(2, size*0.055), kompakt felületen (feed/komment,
// size<64) a glow 0.6-szoros.
export function ownerFrameMetrics(size) {
  const safe = typeof size === 'number' && size > 0 ? size : 44;
  const compact = safe < 64;
  return {
    size: safe,
    compact,
    outerGlowPadding: safe * 0.22 * (compact ? 0.6 : 1),
    ringStroke: Math.max(2, safe * 0.055),
    glowOpacityMin: 0.18,
    glowOpacityMax: 0.38,
    pulseMin: 0.85,
    pulseMax: 1.0,
    rotationMs: OWNER_FRAME_ROTATION_MS,
  };
}

// Referenciakép színei szög szerint (0° jobb, 90° lent, 180° bal, 270° fent):
// bal magenta/rózsaszín, fent lila, jobb kék, lent cián.
const ANGLE_STOPS = [
  [0, [59, 130, 246]],
  [90, [34, 211, 238]],
  [180, [236, 72, 153]],
  [270, [139, 92, 246]],
  [360, [59, 130, 246]],
];
export function ownerFrameColorAtAngle(angle) {
  const a = ((angle % 360) + 360) % 360;
  for (let i = 0; i < ANGLE_STOPS.length - 1; i++) {
    const [a0, c0] = ANGLE_STOPS[i];
    const [a1, c1] = ANGLE_STOPS[i + 1];
    if (a >= a0 && a <= a1) {
      const t = a1 === a0 ? 0 : (a - a0) / (a1 - a0);
      const rgb = c0.map((v, k) => Math.round(v + (c1[k] - v) * t));
      return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    }
  }
  return 'rgb(59,130,246)';
}
