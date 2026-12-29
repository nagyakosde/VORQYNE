// Ikon-réteg közös szín-tokenjei. Egyetlen ikon cseréjéhez ezt nem kell érinteni.
export const GOLD = '#E3B95C';
export const ICE = '#BFE0EE';
export const GRAPHITE = '#3A414D';
export const PEARL = '#FAF7F0';

export type IconTone = 'pink' | 'cyan' | 'purple' | 'white';

export const toneStops: Record<IconTone, [string, string, string]> = {
  pink: ['#F0D9A0', '#D9A83C', '#8A6D2F'],
  cyan: ['#EAF6FB', '#BFE0EE', '#8FB8CC'],
  purple: ['#DFF4FC', '#7FB8CC', '#3A414D'],
  white: ['#FFFFFF', '#FAF7F0', '#E3B95C'],
};
export const glassStops: [string, string, string] = ['#F0D9A0', '#C9A24B', '#8A6D2F'];
