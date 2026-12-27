import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../supabase';

// Age model (Ákos, 2026-12-18): general use 16+, LIVE hosting/gifting and
// real-money COIN purchase 18+. Only the age BAND is stored server-side
// (age_assurance), never the full birthdate (data minimization).
export type AgeBand = 'under_13' | '13_15' | '16_17' | '18_plus' | 'unknown';
const CACHE_KEY = '@vorqyne/age-band';

export function ageBandFromBirthdate(birthdate: string, today = new Date()): AgeBand | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthdate.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const born = new Date(y, mo - 1, d);
  if (born.getFullYear() !== y || born.getMonth() !== mo - 1 || born.getDate() !== d) return null;
  let age = today.getFullYear() - y;
  if (today.getMonth() < mo - 1 || (today.getMonth() === mo - 1 && today.getDate() < d)) age--;
  if (age < 0 || age > 120) return null;
  return age < 13 ? 'under_13' : age < 16 ? '13_15' : age < 18 ? '16_17' : '18_plus';
}

export const canUseGeneral = (b: AgeBand) => b === '16_17' || b === '18_plus';
export const canLiveOrPurchase = (b: AgeBand) => b === '18_plus';
export const isMinor = (b: AgeBand) => b === '16_17';

// Minor (16-17) protections, applied by default and not switchable off:
// private profile, messages only with mutual follows, no targeted ads /
// no personalized recommendations, no LIVE hosting/gifting/COIN purchase.
export function minorProtections(b: AgeBand) {
  const minor = isMinor(b);
  return {
    privateByDefault: minor,
    messagesMutualFollowOnly: minor,
    targetedAds: false, // VORQYNE has no targeted ads; minors never get any
    personalizedRecommendations: !minor,
    liveHosting: canLiveOrPurchase(b),
    liveGifting: canLiveOrPurchase(b),
    coinPurchase: canLiveOrPurchase(b),
  };
}

export async function loadAgeBand(): Promise<AgeBand> {
  try {
    const { data: auth } = await supabase.auth.getUser();
    if (auth.user) {
      const { data } = await supabase.from('age_assurance').select('age_band').eq('user_id', auth.user.id).maybeSingle();
      if (data?.age_band) {
        await AsyncStorage.setItem(CACHE_KEY, auth.user.id + ':' + data.age_band).catch(() => {});
        return data.age_band as AgeBand;
      }
    }
  } catch {}
  try {
    const { data: auth } = await supabase.auth.getUser();
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached && auth.user && cached.startsWith(auth.user.id + ':')) {
      return cached.slice(auth.user.id.length + 1) as AgeBand;
    }
  } catch {}
  return 'unknown';
}

// Declares birthdate; server computes and stores only the band via RPC
// (migration 202612180004). Until that migration is approved/run, the band
// is cached on-device and the RPC error is surfaced honestly to the caller.
export async function declareBirthdate(birthdate: string): Promise<{ band: AgeBand; serverStored: boolean }> {
  const band = ageBandFromBirthdate(birthdate);
  if (!band) throw new Error('Add meg a születési dátumodat ÉÉÉÉ-HH-NN formátumban.');
  if (!canUseGeneral(band)) throw new Error('A VORQYNE általános használata 16 éves kortól érhető el.');
  await AsyncStorage.setItem(CACHE_KEY, band).catch(() => {});
  const { data, error } = await supabase.rpc('declare_age_band', { p_birthdate: birthdate.trim() });
  if (error) return { band, serverStored: false };
  const serverBand = (typeof data === 'string' ? data : band) as AgeBand;
  await AsyncStorage.setItem(CACHE_KEY, serverBand).catch(() => {});
  return { band: serverBand, serverStored: true };
}

export const ADULT_ONLY_MESSAGE =
  'Ez a funkció (LIVE indítás, LIVE-ajándék, COIN-vásárlás) csak 18 éves kortól érhető el. A korcsoportodat a Beállítások → Jóllét és védelem menüben adhatod meg.';
