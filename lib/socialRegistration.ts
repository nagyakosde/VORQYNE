import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../supabase';
import { declareBirthdate } from './ageAssurance';

export const SOCIAL_REGISTRATION_KEY = '@vorqyne/social-registration-pending';
export type SocialRegistrationPending = { realName: string; birthdate: string; acceptedTerms: true; createdAt: string };

export async function saveSocialRegistrationPending(realName: string, birthdate: string) {
  const pending: SocialRegistrationPending = { realName, birthdate, acceptedTerms: true, createdAt: new Date().toISOString() };
  await AsyncStorage.setItem(SOCIAL_REGISTRATION_KEY, JSON.stringify(pending));
}
export async function loadSocialRegistrationPending(): Promise<SocialRegistrationPending | null> {
  try { const raw = await AsyncStorage.getItem(SOCIAL_REGISTRATION_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
export async function clearSocialRegistrationPending() { await AsyncStorage.removeItem(SOCIAL_REGISTRATION_KEY).catch(() => {}); }

// OAuth visszatérés után rögzíti a kapun megadott korcsoportot és privát
// valódi nevet. Születési dátumot nem tárolunk szerveren, csak korcsoportot.
export async function applySocialRegistrationPending(userId: string): Promise<boolean> {
  const pending = await loadSocialRegistrationPending();
  if (!pending) return false;
  await declareBirthdate(pending.birthdate);
  await supabase.from('profile_private').upsert({ user_id: userId, real_name: pending.realName });
  await clearSocialRegistrationPending();
  return true;
}
