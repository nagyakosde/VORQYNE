import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { BackHandler } from 'react-native';
import * as Linking from 'expo-linking';
import { supabase } from './supabase';
import { StatusBar } from 'expo-status-bar';
import { registerGlobals } from '@livekit/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { C } from '@/lib/theme';

registerGlobals();

export default function RootLayout() {
  useEffect(() => {
    const backSubscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    const handleAuthUrl = async (url: string) => {
      const parsed = Linking.parse(url);
      const code = typeof parsed.queryParams?.code === 'string' ? parsed.queryParams.code : null;
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) console.warn('VORQYNE OAuth callback:', error.message);
      }
    };
    const subscription = Linking.addEventListener('url', ({ url }) => { void handleAuthUrl(url); });
    void Linking.getInitialURL().then(url => { if (url) return handleAuthUrl(url); });
    return () => { subscription.remove(); backSubscription.remove(); };
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor={C.bg} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }} />
    </SafeAreaProvider>
  );
}
