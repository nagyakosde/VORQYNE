import AsyncStorage from '@react-native-async-storage/async-storage';

// EU compliance / user protection preferences (first priority, client-side).
// Backend-ready: same field names as supabase/migrations/202612180003_eu_compliance.sql
// (user_wellbeing_settings). Until that migration is approved and run, settings
// live on-device only; nothing here locks the user out or uses dark patterns.
export type WellbeingSettings = {
  screenTimeLimitMin: number; // 0 = off, else 30/60/90/120 daily reminder threshold
  reminderIntervalMin: number; // 0 = off, else 30/60/90 continuous-use reminder
  nightRestEnabled: boolean;
  nightRestStartHour: number; // local hour, e.g. 22
  nightRestEndHour: number; // local hour, e.g. 7
  autoplay: boolean;
  personalizedRecommendations: boolean;
  monthlySpendingLimitEur: number; // 0 = no limit set
};

export const WELLBEING_KEY = '@vorqyne/wellbeing-settings';
export const USAGE_KEY = '@vorqyne/usage-today';

export const defaultWellbeing: WellbeingSettings = {
  screenTimeLimitMin: 0,
  reminderIntervalMin: 60,
  nightRestEnabled: false,
  nightRestStartHour: 22,
  nightRestEndHour: 7,
  autoplay: true,
  personalizedRecommendations: true,
  monthlySpendingLimitEur: 0,
};

export async function loadWellbeing(): Promise<WellbeingSettings> {
  try {
    const raw = await AsyncStorage.getItem(WELLBEING_KEY);
    if (!raw) return { ...defaultWellbeing };
    return { ...defaultWellbeing, ...(JSON.parse(raw) as Partial<WellbeingSettings>) };
  } catch {
    return { ...defaultWellbeing };
  }
}

export async function saveWellbeing(settings: WellbeingSettings): Promise<void> {
  await AsyncStorage.setItem(WELLBEING_KEY, JSON.stringify(settings));
}

export function todayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

// Usage is stored only on-device as {date, minutes}; no content is recorded.
export async function loadUsageMinutes(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(USAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; minutes?: number };
    return parsed.date === todayKey() ? Math.max(0, parsed.minutes ?? 0) : 0;
  } catch {
    return 0;
  }
}

export async function addUsageMinute(): Promise<number> {
  const minutes = (await loadUsageMinutes()) + 1;
  try {
    await AsyncStorage.setItem(USAGE_KEY, JSON.stringify({ date: todayKey(), minutes }));
  } catch {}
  return minutes;
}

export function isNightRest(settings: WellbeingSettings, date = new Date()): boolean {
  if (!settings.nightRestEnabled) return false;
  const hour = date.getHours();
  const { nightRestStartHour: start, nightRestEndHour: end } = settings;
  return start <= end ? hour >= start && hour < end : hour >= start || hour < end;
}

// Returns a human-readable warning when a purchase would exceed the user's
// own monthly limit, or null. Enforcement must also happen server-side
// (check_spending_limit RPC in the prepared migration) before real payments.
export function spendingLimitWarning(settings: WellbeingSettings, priceEur: number): string | null {
  if (settings.monthlySpendingLimitEur > 0 && priceEur > settings.monthlySpendingLimitEur) {
    return `Ez a csomag (${priceEur.toFixed(2)} €) meghaladja az általad beállított havi költési limitedet (${settings.monthlySpendingLimitEur} €). A limit a Beállítások → Jóllét és védelem menüben módosítható.`;
  }
  return null;
}
