import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import * as Linking from 'expo-linking';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { C } from '@/lib/theme';
import { BrandMark } from './Brand';
import { supabase } from './supabase';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { welcomeHeroArtwork } from './components/WelcomeHeroArtwork';

// Approved v10 welcome design (2026-12-26): the singer + gamer + adventurer
// picture itself runs to the top of the page, sky/mountains/city lights
// continuing behind the logo and titles (no plain black top band, no side
// neon frame lines), winged-V logo only on the clothes, no play button, no
// LIVE badge. The native-resolution plate is anchored to the screen width
// with its own aspect ratio, so it is never stretched or distorted and no
// pixels show on the Galaxy S23; the spacer flexes instead so every sign-in
// button stays fully visible above the Samsung system button row.
const providers = [
  { provider: 'google', label: 'Google' },
  { provider: 'apple', label: 'Apple' },
  { provider: 'facebook', label: 'Facebook' },
] as const;

function GoogleMark() {
  // Official Google "G" mark geometry and colours.
  return (
    <Svg width={22} height={22} viewBox="0 0 48 48">
      <Path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <Path
        fill="#FF3D00"
        d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <Path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <Path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12 0-1.386.237-2.72.671-3.961l-6.665-5.688C4.62 16.203 4 19.996 4 24c0 11.045 8.955 20 20 20 11.045 0 20-8.955 20-20 0-1.341-.138-2.65-.389-3.917z"
      />
    </Svg>
  );
}

function SocialButton({
  provider,
  label,
  loading,
  onPress,
}: {
  provider: 'google' | 'apple' | 'facebook';
  label: string;
  loading: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={'Folytatás ' + label + '-fiókkal'}
      activeOpacity={0.78}
      disabled={loading}
      onPress={onPress}
      style={{
        flex: 1, height: 44, borderRadius: 22,
        flexDirection: 'row', gap: 8,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'rgba(12,10,28,0.82)',
        borderWidth: 1, borderColor: 'rgba(150,188,222,0.55)',
        shadowColor: '#000000', shadowOpacity: 0.22,
        shadowRadius: 10, shadowOffset: { width: 0, height: 0 },
        elevation: 4, opacity: loading ? 0.62 : 1,
      }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={C.purple} />
      ) : provider === 'google' ? (
        <GoogleMark />
      ) : provider === 'facebook' ? (
        <View
          style={{
            width: 24, height: 24, borderRadius: 12,
            backgroundColor: '#1877F2',
            alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Ionicons name="logo-facebook" size={17} color="#FFFFFF" />
        </View>
      ) : (
        <Ionicons name="logo-apple" size={24} color="#FFFFFF" />
      )}
      {!loading && (
        <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' }}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

export default function Welcome() {
  const [loading, setLoading] = useState(false);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = height < 820;

  async function socialSignIn(provider: 'google' | 'apple' | 'facebook') {
    if (loading) return;
    setLoading(true);
    try {
      const redirectTo = Linking.createURL('auth/callback');
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error) throw error;
      if (!data.url) throw new Error('A bejelentkezési hivatkozás nem érkezett meg.');
      await Linking.openURL(data.url);
    } catch (e) {
      Alert.alert(
        'Közösségi bejelentkezés',
        e instanceof Error
          ? e.message
          : 'A szolgáltató most nem érhető el. Ellenőrizd a Supabase OAuth-beállításait.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#05080B' }}>
      <StatusBar style="light" />
      {/* Full-bleed picture plate to the very top of the page, behind the
          logo and titles; aspect ratio locked to the artwork (1080x1400),
          fading into the page background under the headline. */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          aspectRatio: 1080 / 1400,
        }}
      >
        <Image
          source={welcomeHeroArtwork}
          resizeMode="cover"
          accessibilityLabel="Énekes, gamer és kalandor VORQYNE ruhában"
          style={{ width: '100%', height: '100%' }}
        />
        <LinearGradient
          colors={['rgba(3,8,16,0)', '#05080B']}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 110 }}
        />
      </View>
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + 2,
          // Safe-area bottom inset keeps every sign-in button fully above
          // the Samsung system button row (||| ○ <), nothing clipped.
          paddingBottom: insets.bottom + 12,
        }}
      >
        <View style={{ alignItems: 'center' }}>
          <BrandMark size={compact ? 84 : 100} />
          <Text
            style={{
              color: '#FFFFFF',
              fontSize: compact ? 25 : 28,
              lineHeight: compact ? 30 : 34,
              fontWeight: '800',
              letterSpacing: 7,
              marginTop: compact ? -14 : -16,
              marginRight: -7,
              textAlign: 'center',
            }}
          >
            VORQYNE
          </Text>
          <Text
            style={{
              color: '#CFC6DE',
              fontSize: 9.5,
              letterSpacing: 3,
              marginRight: -3,
              fontWeight: '600',
              marginTop: 4,
              textAlign: 'center',
            }}
          >
            CREATE · CONNECT · INSPIRE
          </Text>
        </View>

        {/* Flexible space over the picture plate: absorbs screen-height
            differences so the artwork itself never stretches. */}
        <View style={{ flex: 1, minHeight: 170 }} />

          <View
            style={{
              alignItems: 'center',
              width: '100%',
              maxWidth: 430,
              alignSelf: 'center',
              paddingHorizontal: 22,
            }}
          >
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: compact ? 21 : 23,
                lineHeight: compact ? 26 : 29,
                fontWeight: '900',
                letterSpacing: -0.4,
                textAlign: 'center',
              }}
            >
              Oszd meg a pillanataidat a világgal!
            </Text>
            <Text
              style={{
                color: '#BDB6CA',
                fontSize: 13.5,
                letterSpacing: 0.45,
                marginTop: 5,
                textAlign: 'center',
              }}
            >
              Videók  ·  LIVE  ·  Közösség
            </Text>

            <View
              style={{
                flexDirection: 'row', alignItems: 'center',
                justifyContent: 'center', gap: 8,
                marginTop: 8,
                marginBottom: 10,
              }}
            >
              <View style={{ width: 24, height: 6, borderRadius: 5, backgroundColor: '#CA9721' }} />
              <View style={{ width: 6, height: 6, borderRadius: 5, backgroundColor: '#66547D' }} />
              <View style={{ width: 6, height: 6, borderRadius: 5, backgroundColor: '#66547D' }} />
              <View style={{ width: 6, height: 6, borderRadius: 5, backgroundColor: '#66547D' }} />
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Bejelentkezés"
              activeOpacity={0.86}
              onPress={() => router.push('/login')}
              style={{
                width: '100%', height: 48,
                borderRadius: 24, overflow: 'hidden',
                borderWidth: 1, borderColor: 'rgba(246,232,199,0.75)',
                shadowColor: '#CA9721', shadowOpacity: 0.55,
                shadowRadius: 16, shadowOffset: { width: 0, height: 0 },
                elevation: 8,
              }}
            >
              <LinearGradient
                colors={['#F2DCA8', '#DDBB72', '#B98A3E']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={{
                  flex: 1, alignItems: 'center', justifyContent: 'center',
                  borderRadius: 24,
                }}
              >
                <Text style={{ color: '#1A1405', fontWeight: '800', fontSize: 16 }}>
                  Bejelentkezés
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Fiók létrehozása"
              activeOpacity={0.82}
              onPress={() => router.push('/register')}
              style={{
                width: '100%', height: 48,
                borderRadius: 24, marginTop: 9,
                borderWidth: 1, borderColor: 'rgba(164,197,226,0.55)',
                backgroundColor: 'rgba(14,24,42,0.78)',
                alignItems: 'center', justifyContent: 'center',
                shadowColor: '#699FCF', shadowOpacity: 0.2,
                shadowRadius: 12, shadowOffset: { width: 0, height: 0 },
                elevation: 4,
              }}
            >
              <Text style={{ color: '#F8FBFD', fontWeight: '800', fontSize: 16 }}>
                Fiók létrehozása
              </Text>
            </TouchableOpacity>

            <View
              style={{
                width: '100%', flexDirection: 'row', alignItems: 'center',
                gap: 14, marginTop: 9, marginBottom: 8,
              }}
            >
              <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(120,152,180,0.45)' }} />
              <Text style={{ color: '#C1B8D0', fontSize: 13 }}>
                vagy folytatás
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(120,152,180,0.45)' }} />
            </View>

            <View
              style={{
                width: '100%', flexDirection: 'row', alignItems: 'center',
                justifyContent: 'center', gap: 10,
              }}
            >
              {providers.map((item) => (
                <SocialButton
                  key={item.provider}
                  provider={item.provider}
                  label={item.label}
                  loading={loading}
                  onPress={() => void socialSignIn(item.provider)}
                />
              ))}
            </View>
          </View>
      </View>
    </View>
  );
}
