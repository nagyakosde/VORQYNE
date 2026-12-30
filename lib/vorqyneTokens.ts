// Gemini design tokens supplied by Ákos (2026-12-30).
// The winged-V logo is deliberately not represented here: its original
// artwork and colours must remain unchanged everywhere.
export const VORQYNE_TOKENS = {
  colors: {
    background: '#070B19',
    backgroundDeep: '#070B19',
    backgroundRaised: '#0D1126',
    surface: 'rgba(15, 23, 42, 0.75)',
    surfaceSolid: '#0F172A',
    surfaceRaised: '#16213D',
    border: 'rgba(255, 255, 255, 0.12)',
    primary: '#A855F7',
    accentCyan: '#00FFFF',
    accentMagenta: '#FF2A85',
    accentGold: '#F5B041',
    goldStart: '#F5C563',
    goldEnd: '#C6932C',
    errorRed: '#E74C3C',
    successGreen: '#22C55E',
    text: '#FAFCFE',
    muted: '#B9C2DC',
    onGold: '#121212',
  },
  gradients: {
    neon: ['#00FFFF', '#A855F7', '#FF2A85'] as const,
    gold: ['#F5C563', '#F5B041', '#C6932C'] as const,
    glass: ['rgba(15, 23, 42, 0.75)', 'rgba(7, 11, 25, 0.92)'] as const,
  },
  radius: { card: 18, button: 14, dock: 32, pill: 999 },
  dock: { margin: 16, height: 64, centerButton: 60 },
  avatar: { idleCycleMs: 3200, listeningCycleMs: 1400, thinkingCycleMs: 1800 },
} as const;

export const GEMINI_ARCHITECTURE = {
  project: 'VORQYNE',
  framework: 'React Native + Expo (TypeScript)',
  navigation: 'React Navigation with floating bottom dock',
  modules: ['HomeFeed', 'Explore', 'Create', 'Videos', 'Profile', 'OwnerMenu', 'VorqiAI'],
  avatar: {
    identity: 'cat_ears_headphones_robot',
    keepOriginal: true,
    renderMode: 'svg_css_js',
    nativeOverlayAllowed: false,
    states: ['idle', 'listening', 'thinking'],
  },
  ownerBackground: {
    accessRole: 'owner',
    defaultEnabled: false,
    mode: 'shadow',
    layers: ['gate_badge', 'shadow_toggle', 'strictness_slider', 'counters', 'proposal_cards', 'audit_log_footer'],
  },
} as const;
