import Constants from 'expo-constants';
import { ageBandFromBirthdate, canUseGeneral, type AgeBand } from './ageAssurance';

// Kai by k-ID integration (Ákos approved, free tier).
// ONLY the publishable key (kgp_test_/kgp_live_) may reach the client.
// The secret key (kgs_...) belongs exclusively in backend env
// (Supabase Edge Function secret KAI_SECRET_KEY) and must never be
// bundled, logged, or referenced from app code.
// The native @k-id/core-expo SDK targets Expo SDK 58; this branch
// (feature/expo-sdk58-kai, version/runtime 0.3.0) renders the native
// Kai age gate in registration when a publishable key is configured,
// and keeps the declaration fallback when it is not.
export type KaiMode = 'test' | 'live' | 'unconfigured';
export type KaiAgeCheckResult =
  | { provider: 'kai'; mode: Exclude<KaiMode, 'unconfigured'>; band: AgeBand; status: 'kai_age_gate' }
  | { provider: 'declaration'; mode: 'unconfigured'; band: AgeBand; status: 'fallback' };

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, unknown>;
const rawKey =
  (typeof extra.kaiPublishableKey === 'string' ? extra.kaiPublishableKey : '') ||
  process.env.EXPO_PUBLIC_KAI_PUBLISHABLE_KEY ||
  '';

export const KAI_PUBLISHABLE_KEY = rawKey.trim();
export const kaiMode: KaiMode = KAI_PUBLISHABLE_KEY.startsWith('kgp_live_')
  ? 'live'
  : KAI_PUBLISHABLE_KEY.startsWith('kgp_test_')
    ? 'test'
    : 'unconfigured';
export const kaiConfigured = kaiMode !== 'unconfigured';
export const KAI_BASE_URL =
  kaiMode === 'live'
    ? 'https://kai-api.k-id.com/fapi/v1'
    : 'https://kai-api.test.k-id.com/fapi/v1';

export function kaiStatusLabel(): string {
  if (kaiMode === 'live') return 'Életkor-ellenőrzés: Kai by k-ID (éles kulcs beállítva)';
  if (kaiMode === 'test') return 'Életkor-ellenőrzés: Kai by k-ID (teszt kulcs beállítva)';
  return 'Életkor-ellenőrzés: nyilatkozat alapján (Kai by k-ID kulcs még nincs beállítva)';
}

// Age check for registration. Never throws for missing Kai config:
// falls back to the birthdate declaration, storing only the age band.
export function kaiAgeCheck(birthdate: string): KaiAgeCheckResult | null {
  const band = ageBandFromBirthdate(birthdate);
  if (!band || !canUseGeneral(band)) return null;
  return kaiMode !== 'unconfigured'
    ? { provider: 'kai', mode: kaiMode, band, status: 'kai_age_gate' }
    : { provider: 'declaration', mode: 'unconfigured', band, status: 'fallback' };
}

// Szerveroldali Kai rögzítés előkészítése: secret csak Edge Functionben.
// Claim token nélkül nem hívunk; secret hiányában backend 501-et ad.
export async function recordKaiClaimOnServer(claimToken: string, sessionId?: string, challengeId?: string) {
  if (!claimToken) return { recorded: false, reason: 'missing_claim' } as const;
  const { supabase } = await import('../supabase');
  const { data, error } = await supabase.functions.invoke('kai-claim', { body: { claimToken, sessionId, challengeId } });
  if (error) return { recorded: false, reason: error.message } as const;
  return { recorded: !!data?.recorded, age_band: data?.age_band } as const;
}
