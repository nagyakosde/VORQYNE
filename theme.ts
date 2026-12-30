// Egyetlen Gemini dizájnrendszer (Ákos, 2026-12-30): a korábbi három
// témamód törölve. Sötét kozmikus háttér, cián-magenta-lila neon,
// prémium arany fő gombok, üvegkártyák. Szárnyas V logó eredeti.
export type ThemeMode = 'vorqyne';
export const THEME_STORAGE_KEY = '@vorqyne/theme-mode';
export const THEME_DESIGN_VERSION_KEY = '@vorqyne/theme-design-version';
export const THEME_DESIGN_VERSION = 'gemini-2026-12-30';
export const THEME_CHANGED_EVENT = 'vorqyne-theme-changed';
export const THEME_PALETTES: Record<ThemeMode, Record<string, string>> = {
  vorqyne: {
    bg: '#070914', bg2: '#0D1126', panel: '#141830', panel2: '#1B2142',
    line: 'rgba(157,78,221,0.45)', purple: '#9D4EDD', violet: '#9D4EDD', cyan: '#00E5FF',
    pink: '#FF2E93', white: '#FAFCFE', text: '#FAFCFE', muted: '#B9C2DC',
    live: '#FF2E93', gold: '#F5C563', green: '#22C55E', yellow: '#F5C563',
    red: '#EF4444', onAccent: '#121212', glass: 'rgba(20,24,48,0.72)', input: '#141830',
    nav: 'rgba(10,14,30,0.88)', nav2: '#141830',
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
  purple: ['#F5C563', '#E8B34B', '#C6932C'] as const,
  pink: ['#00E5FF', '#9D4EDD', '#FF2E93'] as const,
  cyan: ['#00E5FF', '#9D4EDD', '#FF2E93'] as const
};
