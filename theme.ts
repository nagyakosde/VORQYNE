export type ThemeMode = 'light' | 'dark' | 'vorqyne';

export const THEME_STORAGE_KEY = '@vorqyne/theme-mode';
export const THEME_CHANGED_EVENT = 'vorqyne-theme-changed';

export const THEME_PALETTES: Record<ThemeMode, Record<string, string>> = {
  vorqyne: {
    bg: '#050610', bg2: '#080B18', panel: '#101426', panel2: '#17152B',
    line: '#40345E', purple: '#BC79FF', violet: '#7A2CE0', cyan: '#52E5F2',
    pink: '#FF55A8', white: '#FBF9FF', text: '#FBF9FF', muted: '#AAA6BE',
    live: '#FF3D78', gold: '#FFD36B', green: '#43E6B0', yellow: '#FFC857',
    red: '#FF6B88', onAccent: '#FFFFFF', glass: '#101426F2', input: '#090D1B',
    nav: '#0D0A18', nav2: '#1E1832',
  },
  light: {
    bg: '#FFFFFF', bg2: '#F7F4FC', panel: '#FFFFFF', panel2: '#F3EEFB',
    line: '#E4D9F3', purple: '#7A2CE0', violet: '#7A2CE0', cyan: '#007C91',
    pink: '#D81B74', white: '#0D0D14', text: '#0D0D14', muted: '#5B556E',
    live: '#E11D63', gold: '#9A6B00', green: '#087F5B', yellow: '#9A6B00',
    red: '#C81E3A', onAccent: '#FFFFFF', glass: '#FFFFFFF2', input: '#F7F4FC',
    nav: '#FFFFFF', nav2: '#F3EEFB',
  },
  dark: {
    bg: '#000000', bg2: '#070707', panel: '#121212', panel2: '#1B1B1B',
    line: '#2E2E2E', purple: '#BC79FF', violet: '#8B35F2', cyan: '#52E5F2',
    pink: '#FF55A8', white: '#FFFFFF', text: '#FFFFFF', muted: '#B8B8B8',
    live: '#FF3D78', gold: '#FFD36B', green: '#43E6B0', yellow: '#FFC857',
    red: '#FF6B88', onAccent: '#FFFFFF', glass: '#121212F2', input: '#0A0A0A',
    nav: '#000000', nav2: '#161616',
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

export const G = {
  purple: ['#D86BFF', '#7B2CFF'] as const,
  pink: ['#FF55B8', '#8A35F5'] as const,
  cyan: ['#52E5F2', '#536DFF'] as const
};
