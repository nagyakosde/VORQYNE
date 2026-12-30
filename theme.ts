export type ThemeMode = 'light' | 'dark' | 'vorqyne';

export const THEME_STORAGE_KEY = '@vorqyne/theme-mode';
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
  light: {
    bg: '#FFFFFF', bg2: '#FAF7F0', panel: '#FFFFFF', panel2: '#F5EFE2',
    line: '#E8DFCE', purple: '#007C91', violet: '#23272F', cyan: '#007C91',
    pink: '#9A6B00', white: '#0D0D14', text: '#0D0D14', muted: '#5B556E',
    live: '#9A6B00', gold: '#9A6B00', green: '#087F5B', yellow: '#9A6B00',
    red: '#C81E3A', onAccent: '#FFFFFF', glass: '#FFFFFFF2', input: '#FAF7F0',
    nav: '#FFFFFF', nav2: '#F5EFE2',
  },
  dark: {
    bg: '#070914', bg2: '#0D1126', panel: '#141830', panel2: '#1B2142',
    line: 'rgba(157,78,221,0.45)', purple: '#9D4EDD', violet: '#9D4EDD', cyan: '#00E5FF',
    pink: '#FF2E93', white: '#FFFFFF', text: '#FFFFFF', muted: '#B9C2DC',
    live: '#FF2E93', gold: '#F5C563', green: '#22C55E', yellow: '#F5C563',
    red: '#EF4444', onAccent: '#121212', glass: 'rgba(20,24,48,0.72)', input: '#141830',
    nav: 'rgba(10,14,30,0.88)', nav2: '#141830',
  },
};

// C is intentionally mutable: every screen reads C.* at render time, so
// applying a palette + re-rendering (ThemeProvider) flips the whole app
// without rewriting hundreds of inline styles. C.white is the primary
// text colour (black in light mode); text on saturated buttons/video
// uses literal white / C.onAccent and stays white in every theme.
export const C: Record<string, string> = { ...THEME_PALETTES.vorqyne };

let currentMode: ThemeMode = 'vorqyne';
export function getThemeMode(): ThemeMode { return currentMode; }
export function isThemeMode(v: unknown): v is ThemeMode {
  return v === 'light' || v === 'dark' || v === 'vorqyne';
}
export function applyThemeMode(mode: ThemeMode): ThemeMode {
  currentMode = isThemeMode(mode) ? mode : 'vorqyne';
  Object.assign(C, THEME_PALETTES[currentMode]);
  return currentMode;
}

// Gemini dizájnrendszer (Ákos jóváhagyása 2026-12-30): sötét kozmikus
// háttér, cián-magenta-lila neon, prémium arany fő gombok, üvegkártyák.
// A szárnyas V logó eredeti fájlja változatlan marad.
export const G = {
  purple: ['#F5C563', '#E8B34B', '#C6932C'] as const,
  pink: ['#00E5FF', '#9D4EDD', '#FF2E93'] as const,
  cyan: ['#00E5FF', '#9D4EDD', '#FF2E93'] as const
};
