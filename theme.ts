import { VORQYNE_TOKENS } from './lib/vorqyneTokens';

// Egyetlen Gemini dizájnrendszer (Ákos, 2026-12-30): a korábbi három
// témamód törölve. A legutóbbi Gemini JSON-tokenek az elsődlegesek;
// a PDF aranygradiens-végei megmaradnak. Szárnyas V logó eredeti.
export type ThemeMode = 'vorqyne';
export const THEME_STORAGE_KEY = '@vorqyne/theme-mode';
export const THEME_DESIGN_VERSION_KEY = '@vorqyne/theme-design-version';
export const THEME_DESIGN_VERSION = 'gemini-2026-12-30-json';
export const THEME_CHANGED_EVENT = 'vorqyne-theme-changed';
const T = VORQYNE_TOKENS.colors;
export const THEME_PALETTES: Record<ThemeMode, Record<string, string>> = {
  vorqyne: {
    bg: T.background, bg2: T.backgroundRaised, panel: T.surfaceSolid, panel2: T.surfaceRaised,
    line: 'rgba(168,85,247,0.45)', border: T.border, purple: T.primary, violet: T.primary,
    cyan: T.accentCyan, pink: T.accentMagenta, white: T.text, text: T.text, muted: T.muted,
    live: T.accentMagenta, gold: T.accentGold, goldStart: T.goldStart, goldEnd: T.goldEnd,
    green: T.successGreen, yellow: T.accentGold, red: T.errorRed, onAccent: T.onGold,
    glass: T.surface, input: T.surfaceSolid, nav: 'rgba(7,11,25,0.88)', nav2: T.surfaceSolid,
  },
};
export const C: Record<string, string> = { ...THEME_PALETTES.vorqyne };
export function getThemeMode(): ThemeMode { return 'vorqyne'; }
export function isThemeMode(v: unknown): v is ThemeMode { return v === 'vorqyne'; }
export function applyThemeMode(_mode?: ThemeMode): ThemeMode {
  Object.assign(C, THEME_PALETTES.vorqyne);
  return 'vorqyne';
}
export const G = {
  purple: VORQYNE_TOKENS.gradients.gold,
  gold: VORQYNE_TOKENS.gradients.gold,
  pink: VORQYNE_TOKENS.gradients.neon,
  cyan: VORQYNE_TOKENS.gradients.neon,
  neon: VORQYNE_TOKENS.gradients.neon,
  glass: VORQYNE_TOKENS.gradients.glass,
};
export { VORQYNE_TOKENS, GEMINI_ARCHITECTURE } from './lib/vorqyneTokens';
