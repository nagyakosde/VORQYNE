// Kanonikus tokenek egyetlen forrása: lib/tokens.ts (2026-12-30).
// Ez a fájl csak kompatibilitási re-export a meglévő importokhoz.
import { TOKENS } from './tokens';
export const VORQYNE_TOKENS = TOKENS;
export { TOKENS, DOCK_HEIGHT, dockBottomOffset, dockClearance, scrollBottomPadding } from './tokens';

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
