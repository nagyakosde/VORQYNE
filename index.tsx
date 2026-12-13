import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, SafeAreaView, ScrollView, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import * as Linking from 'expo-linking';
import { supabase } from './supabase';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from './Brand';

const heroArtwork = require('./assets/login-hero.webp');
const footerWave = require('./assets/login-footer-wave.webp');

function SocialButton({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      activeOpacity={0.78}
      onPress={onPress}
      style={{
        width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center',
        backgroundColor: '#111827', borderWidth: 1, borderColor: '#49405F',
        shadowColor: C.purple, shadowOpacity: 0.16, shadowRadius: 10, elevation: 3,
      }}
    >
      <Ionicons name={icon} size={22} color={C.white} />
    </TouchableOpacity>
  );
}

const providers = [{ provider: 'google', label: 'Google', icon: 'logo-google' }, { provider: 'apple', label: 'Apple', icon: 'logo-apple' }, { provider: 'facebook', label: 'Facebook', icon: 'logo-facebook' }] as const;

export default function Welcome() {
  const [loading, setLoading] = useState(false);
  const { width, height } = useWindowDimensions();
  const compact = height < 760;
  const artworkWidth = Math.min(width - 44, 390);

  async function socialSignIn(provider: 'google' | 'apple' | 'facebook') {
    if (loading) return;
    setLoading(true);
    try {
      const redirectTo = Linking.createURL('auth/callback');
      const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo, skipBrowserRedirect: true } });
      if (error) throw error;
      if (!data.url) throw new Error('A bejelentkezési hivatkozás nem érkezett meg.');
      await Linking.openURL(data.url);
    } catch (e) {
      Alert.alert('Közösségi bejelentkezés', e instanceof Error ? e.message : 'A szolgáltató most nem érhető el. Ellenőrizd a Supabase OAuth-beállításait.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#070A13' }}>
      <StatusBar style="light" backgroundColor="#070A13" />
      <LinearGradient
        colors={['#080B16', '#0B1020', '#100C20', '#080B16']}
        locations={[0, 0.42, 0.76, 1]}
        style={{ flex: 1, overflow: 'hidden' }}
      >
        <View
          pointerEvents="none"
          style={{
            position: 'absolute', top: -110, left: -90, width: 260, height: 260,
            borderRadius: 130, backgroundColor: '#37216B', opacity: 0.20,
          }}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute', top: 210, right: -120, width: 250, height: 250,
            borderRadius: 125, backgroundColor: '#123B6D', opacity: 0.16,
          }}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1, justifyContent: 'center', alignItems: 'center',
            paddingHorizontal: 22, paddingTop: compact ? 12 : 22, paddingBottom: 82,
          }}
        >
          <View style={{ alignItems: 'center', marginBottom: compact ? 12 : 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11 }}>
              <BrandMark size={compact ? 46 : 54} />
              <View style={{ alignItems: 'flex-start' }}>
                <Wordmark small />
                <Text style={{ color: '#A8A4BD', fontSize: 8, letterSpacing: 2.2, fontWeight: '700', marginTop: 1 }}>
                  CREATE · CONNECT · INSPIRE
                </Text>
              </View>
            </View>
          </View>

          <Image
            source={heroArtwork}
            resizeMode="contain"
            accessibilityLabel="A VORQYNE alkotója neonlila és kék, döntött fénykeretben"
            style={{
              width: artworkWidth, height: artworkWidth * 379 / 584,
              maxWidth: 390, marginBottom: compact ? 12 : 18,
            }}
          />

          <View style={{ alignItems: 'center', width: '100%', maxWidth: 410 }}>
            <Text
              style={{
                color: '#FFFFFF', fontSize: compact ? 23 : 26, lineHeight: compact ? 29 : 33,
                fontWeight: '900', letterSpacing: -0.55, textAlign: 'center',
                paddingHorizontal: 4,
              }}
            >
              Oszd meg a pillanataidat a világgal!
            </Text>
            <Text style={{ color: '#A6A9B9', fontSize: 13, letterSpacing: 0.4, marginTop: 7 }}>
              Videók  ·  LIVE  ·  Közösség
            </Text>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: compact ? 13 : 17, marginBottom: compact ? 16 : 21 }}>
              <View style={{ width: 22, height: 5, borderRadius: 4, backgroundColor: '#D84CEB' }} />
              <View style={{ width: 5, height: 5, borderRadius: 4, backgroundColor: '#55536C' }} />
              <View style={{ width: 5, height: 5, borderRadius: 4, backgroundColor: '#55536C' }} />
              <View style={{ width: 5, height: 5, borderRadius: 4, backgroundColor: '#55536C' }} />
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              activeOpacity={0.86}
              onPress={() => router.push('/register')}
              style={{
                width: '100%', height: 55, borderRadius: 17, overflow: 'hidden',
                shadowColor: '#B23BEF', shadowOpacity: 0.44, shadowRadius: 18, elevation: 8,
              }}
            >
              <LinearGradient colors={['#E34BDD', '#A638E9', '#7549F4']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 14, letterSpacing: 1.0 }}>FIÓK LÉTREHOZÁSA</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 10 }} />
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              activeOpacity={0.82}
              onPress={() => router.push('/login')}
              style={{
                width: '100%', height: 52, borderRadius: 17, marginTop: 11,
                borderWidth: 1, borderColor: '#5D527E', backgroundColor: '#111525',
                alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Text style={{ color: '#F6F4FF', fontWeight: '800', fontSize: 13, letterSpacing: 1.1 }}>BEJELENTKEZÉS</Text>
            </TouchableOpacity>

            <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: compact ? 16 : 20, marginBottom: 13 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: '#343247' }} />
              <Text style={{ color: '#89869D', fontSize: 11, letterSpacing: 0.4 }}>vagy folytatás</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: '#343247' }} />
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
              {providers.map((item) => (
                <TouchableOpacity key={item.provider} accessibilityRole="button" accessibilityLabel={'Folytatás ' + item.label + '-fiókkal'} activeOpacity={0.78} disabled={loading} onPress={() => void socialSignIn(item.provider)} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#111827', borderWidth: 1, borderColor: '#49405F', opacity: loading ? 0.6 : 1 }}>
                  {loading ? <ActivityIndicator size="small" color={C.purple} /> : <Ionicons name={item.icon} size={22} color={item.provider === 'google' ? '#EA4335' : C.white} />}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>

        <Image
          source={footerWave}
          resizeMode="stretch"
          accessibilityIgnoresInvertColors
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: 48, opacity: 0.92 }}
        />
      </LinearGradient>
    </SafeAreaView>
  );
}
