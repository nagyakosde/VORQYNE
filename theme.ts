export type ThemeMode = 'light' | 'dark' | 'vorqyne';

export const THEME_STORAGE_KEY = '@vorqyne/theme-mode';
export const THEME_CHANGED_EVENT = 'vorqyne-theme-changed';

export const THEME_PALETTES: Record<ThemeMode, Record<string, string>> = {
  vorqyne: {
    bg: '#070B24', bg2: '#0B1233', panel: '#161B26', panel2: '#23272F',
    line: '#3A414D', purple: '#E3B95C', violet: '#23272F', cyan: '#BFE0EE',
    pink: '#E3B95C', white: '#FAFCFE', text: '#FAFCFE', muted: '#B9C2DC',
    live: '#E3B95C', gold: '#E3B95C', green: '#43E6B0', yellow: '#FFC857',
    red: '#FF6B88', onAccent: '#1A1405', glass: '#161B26E6', input: '#12161D',
    nav: '#12161D', nav2: '#23272F',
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
    bg: '#000000', bg2: '#070707', panel: '#121212', panel2: '#1B1B1B',
    line: '#2E2E2E', purple: '#E3B95C', violet: '#3A414D', cyan: '#BFE0EE',
    pink: '#E3B95C', white: '#FFFFFF', text: '#FFFFFF', muted: '#B8B8B8',
    live: '#E3B95C', gold: '#E3B95C', green: '#43E6B0', yellow: '#FFC857',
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

// Prémium gombvilág mindhárom módban (Ákos jóváhagyása 2026-12-29):
// grafit + gyöngyfehér + pezsgőarany + jégkék, rózsaszín/lila nélkül.
// Első mai képsor (Ákos jóváhagyása): elsődleges gomb grafit fazettás,
// kiemelt/LIVE pezsgőarany látható színátmenettel, kevés jégkék.
// Kék-arany és rózsaszín-lila dominancia nincs.
export const G = {
  purple: ['#3A414D', '#23272F', '#12161D'] as const,
  pink: ['#F2DCA8', '#DDBB72', '#B98A3E'] as const,
  cyan: ['#EAF6FB', '#BFE0EE', '#8FB8CC'] as const
};
