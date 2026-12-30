// Gemini dizájn ikon-tokenek: cián-magenta-lila neon + prémium arany.
export const GOLD = '#F5C563';
export const ICE = '#00FFFF';
export const GRAPHITE = '#0F172A';
export const PEARL = '#FAFCFE';

export type IconTone = 'pink' | 'cyan' | 'purple' | 'white';

export const toneStops: Record<IconTone, [string, string, string]> = {
  pink: ['#FF2A85', '#A855F7', '#00FFFF'],
  cyan: ['#00FFFF', '#A855F7', '#FF2A85'],
  purple: ['#A855F7', '#FF2A85', '#F5C563'],
  white: ['#FFFFFF', '#FAFCFE', '#F5C563'],
};
export const glassStops: [string, string, string] = ['#00FFFF', '#A855F7', '#FF2A85'];
