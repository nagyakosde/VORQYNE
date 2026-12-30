// Kanonikus Gemini dizájntokenek (Ákos + Gemini közös elemzés, 2026-12-30).
// Egyetlen forrás: minden képernyő/komponens innen veszi a színeket.
// A szárnyas V logó eredeti artworkje nem része ennek: változatlan marad.
export const TOKENS = {
  colors: {
    background: '#070B19',
    backgroundDeep: '#070B19',
    backgroundRaised: '#0D1326',
    card: '#0D1326',
    surface: 'rgba(13, 19, 38, 0.72)',
    surfaceSolid: '#0D1326',
    surfaceRaised: '#16213D',
    border: 'rgba(226, 232, 240, 0.14)',
    borderActive: 'rgba(34, 211, 238, 0.45)',
    borderOwner: 'rgba(245, 158, 11, 0.45)',
    primary: '#9D4EDD',
    purple: '#9D4EDD',
    accentCyan: '#22D3EE',
    cyan: '#22D3EE',
    accentMagenta: '#EC4899',
    magenta: '#EC4899',
    // Arany csak jelvényre / kis státusz-pillre / fókuszra, nem nagy
    // chatbuborékra vagy tömör CTA-blokkra (Gemini arany-szabály).
    accentGold: '#F59E0B',
    gold: '#F59E0B',
    goldStart: '#F59E0B',
    goldEnd: '#F59E0B',
    errorRed: '#EF4444',
    successGreen: '#22C55E',
    text: '#FAFCFE',
    muted: '#B9C2DC',
    onGold: '#121212',
  },
  gradients: {
    neon: ['#22D3EE', '#9D4EDD', '#EC4899'] as const,
    gold: ['#F59E0B', '#F59E0B'] as const,
    glass: ['rgba(13, 19, 38, 0.72)', 'rgba(7, 11, 25, 0.92)'] as const,
  },
  glow: { shadowOpacity: 0.2, shadowRadius: 14, elevation: 4 },
  radius: { card: 18, button: 14, dock: 32, pill: 999 },
  dock: { margin: 16, height: 64, centerButton: 60 },
  avatar: { idleCycleMs: 3200, listeningCycleMs: 1400, thinkingCycleMs: 1800 },
} as const;

// Egységes alsó puffer görgethető képernyőkön: dokkmagasság + safe-area + 16.
export const DOCK_HEIGHT = TOKENS.dock.height;
export function dockBottomOffset(insetsBottom: number): number {
  return Math.max(14, insetsBottom + 6);
}
export function dockClearance(insetsBottom: number): number {
  return DOCK_HEIGHT + dockBottomOffset(insetsBottom) + 16;
}
export function scrollBottomPadding(insetsBottom: number): number {
  return DOCK_HEIGHT + insetsBottom + 16;
}
