import React, { useEffect } from 'react';
import { ActivityIndicator, SafeAreaView, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { C } from '@/lib/theme';
import { supabase } from './supabase';
import { applySocialRegistrationPending } from '@/lib/socialRegistration';

// OAuth deep-link cél (auth/callback): kódbeváltás után a kezdőképernyőre
// visz, hogy ne unmatched-route képernyő fogadja a felhasználót.
export default function AuthCallback() {
  const params = useLocalSearchParams<{ code?: string }>();
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof params.code === 'string' && params.code) {
          await supabase.auth.exchangeCodeForSession(params.code).catch(() => {});
        }
        const { data } = await supabase.auth.getSession();
        if (!alive) return;
        if (!data.session) { router.replace('/welcome'); return; }
        const applied = await applySocialRegistrationPending(data.session.user.id).catch(() => false);
        if (!applied) {
          const [{ data: age }, { data: priv }] = await Promise.all([
            supabase.from('age_assurance').select('age_band').eq('user_id', data.session.user.id).maybeSingle(),
            supabase.from('profile_private').select('user_id').eq('user_id', data.session.user.id).maybeSingle(),
          ]);
          const meta:any = data.session.user.user_metadata || {};
          if (!age?.age_band && !meta.age_band || !priv && !meta.real_name_private) { router.replace('/register'); return; }
        }
        router.replace('/home');
      } catch {
        if (alive) router.replace('/welcome');
      }
    })();
    return () => { alive = false; };
  }, [params.code]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      <ActivityIndicator color={C.purple} size="large" />
      <Text style={{ color: C.muted, fontWeight: '800' }}>Bejelentkezés befejezése…</Text>
    </SafeAreaView>
  );
}
