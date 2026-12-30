// Gemini kliensbekötés feature flagek (2026-12-30).
// A VORQI háttér mód és a Veyra fotel Ákos jóváhagyott, meglévő funkciói,
// ezért alapból engedélyezettek; OTA-val bármikor kikapcsolhatók
// (EXPO_PUBLIC_VORQI_BG_ENABLED=false / EXPO_PUBLIC_VEYRA_FOTEL_ENABLED=false),
// ilyenkor a kliens fail-closed: menüsor nem jelenik meg, hídhívás nem indul.
// A háttér mód (shadow) kapcsolója ettől függetlenül alapból KI állásban van.
export function parseFeatureFlag(value, defaultValue = true) {
  if (value === undefined || value === null || value === '') return defaultValue;
  const v = String(value).trim().toLowerCase();
  if (['1', 'true', 'on', 'yes', 'be'].includes(v)) return true;
  if (['0', 'false', 'off', 'no', 'ki'].includes(v)) return false;
  return defaultValue;
}

const env = (typeof process !== 'undefined' && process.env) || {};

export const VORQI_BG_ENABLED = parseFeatureFlag(env.EXPO_PUBLIC_VORQI_BG_ENABLED, true);
export const VEYRA_FOTEL_ENABLED = parseFeatureFlag(env.EXPO_PUBLIC_VEYRA_FOTEL_ENABLED, true);

export function featureDisabledResult(feature) {
  return { ok: false, disabled: true, feature, error: 'feature_flag_off:' + feature, synced: 0, messages: [], decisions: [] };
}
