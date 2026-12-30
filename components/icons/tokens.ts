// Gemini dizájn ikon-tokenek: cián-magenta-lila neon + prémium arany.
export const GOLD = '#F5C563';
export const ICE = '#00E5FF';
export const GRAPHITE = '#141830';
export const PEARL = '#FAFCFE';

export type IconTone = 'pink' | 'cyan' | 'purple' | 'white';

export const toneStops: Record<IconTone, [string, string, string]> = {
  pink: ['#FF2E93', '#9D4EDD', '#00E5FF'],
  cyan: ['#00E5FF', '#9D4EDD', '#FF2E93'],
  purple: ['#9D4EDD', '#FF2E93', '#F5C563'],
  white: ['#FFFFFF', '#FAFCFE', '#F5C563'],
};
export const glassStops: [string, string, string] = ['#00E5FF', '#9D4EDD', '#FF2E93'];
