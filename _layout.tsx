import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Stack } from 'expo-router';
import * as Linking from 'expo-linking';
import { supabase } from './supabase';
import { StatusBar } from 'expo-status-bar';
import { registerGlobals } from '@livekit/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { C } from '@/lib/theme';
import MiniLive from '@/components/MiniLive';
import WellbeingGuard from '@/components/WellbeingGuard';
import VorqiFloatingIcon from '@/components/VorqiFloatingIcon';
import { BanGuard } from '@/components/OwnerControls';
import { registerPushTokenIfAvailable, unregisterPushToken } from '@/lib/pushNotifications';
import { ThemeProvider, useAppTheme } from '@/lib/appTheme';

registerGlobals();

function RootInner() {
  const { mode } = useAppTheme();
  const [debug,setDebug]=useState('');
  useEffect(()=>{const g:any=globalThis;const old=g.ErrorUtils?.getGlobalHandler?.();g.ErrorUtils?.setGlobalHandler?.((e:any,f:boolean)=>{setDebug(String(e?.message||e));old?.(e,f);});},[]);
  useEffect(() => {
    const handleAuthUrl = async (url: string) => {
      const parsed = Linking.parse(url);
      if ((parsed.path || '').includes('reset-password')) return;
      const code = typeof parsed.queryParams?.code === 'string' ? parsed.queryParams.code : null;
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) console.warn('VORQYNE OAuth callback:', error.message);
      }
    };
    const subscription = Linking.addEventListener('url', ({ url }) => { void handleAuthUrl(url); });
    void Linking.getInitialURL().then(url => { if (url) return handleAuthUrl(url); });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) void registerPushTokenIfAvailable().catch(() => undefined);
      if (event === 'SIGNED_OUT') void unregisterPushToken().catch(() => undefined);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style={mode==='light'?'dark':'light'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'fade', gestureEnabled: false }} />
    <MiniLive /><WellbeingGuard /><VorqiFloatingIcon /><BanGuard />{!!debug&&<View style={{position:'absolute',top:40,left:12,right:12,backgroundColor:'#7F1D1D',borderRadius:12,padding:12,zIndex:9999}}><Text style={{color:C.white,fontWeight:'800'}}>HIBA: {debug}</Text></View>}</SafeAreaProvider>
  );
}

export default function RootLayout() { return <ThemeProvider><RootInner /></ThemeProvider>; }
