export const MODERATION_REASONS = [
  'Közösségi irányelvek megsértése',
  'Zaklatás vagy gyűlöletkeltés',
  'Spam vagy csalás',
  'Tiltott vagy veszélyes tartalom',
  'Szerzői jog megsértése',
  'Ismételt szabályszegés',
] as const;

export type BanUnit = 'hour' | 'day';
export function banHours(amount: number, unit: BanUnit, permanent: boolean): number | null {
  if (permanent) return null;
  const value = Math.max(1, Math.min(3650, Math.floor(amount || 1)));
  return unit === 'day' ? value * 24 : value;
}
export function isBanActive(until?: string | null, now = Date.now()): boolean {
  if (!until) return false;
  if (until === 'infinity') return true;
  const time = Date.parse(until);
  return Number.isFinite(time) && time > now;
}
