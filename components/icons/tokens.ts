// Gemini dizájn ikon-tokenek: cián-magenta-lila neon + prémium arany.
export const GOLD = '#F59E0B';
export const ICE = '#22D3EE';
export const GRAPHITE = '#0D1326';
export const PEARL = '#FAFCFE';

export type IconTone = 'pink' | 'cyan' | 'purple' | 'white';

export const toneStops: Record<IconTone, [string, string, string]> = {
  pink: ['#EC4899', '#9D4EDD', '#22D3EE'],
  cyan: ['#22D3EE', '#9D4EDD', '#EC4899'],
  purple: ['#9D4EDD', '#EC4899', '#F59E0B'],
  white: ['#FFFFFF', '#FAFCFE', '#F59E0B'],
};
export const glassStops: [string, string, string] = ['#22D3EE', '#9D4EDD', '#EC4899'];
