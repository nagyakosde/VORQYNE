import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import * as Linking from 'expo-linking';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { GoogleMark } from '@/components/icons/LogoGoogleMark';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { BrandMark } from './Brand';
import { supabase } from './supabase';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { welcomeHeroArtwork } from './components/WelcomeHeroArtwork';
import { EUROPEAN_LANGUAGES } from '@/lib/i18n/languages';
import { setAppLanguage, useLanguage, useT, useTr} from '@/lib/i18n/translations';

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
  const t = useT(); const tr=useTr();
  const lang = useLanguage();
  const [langOpen, setLangOpen] = useState(false);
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
          : tr("A szolgáltató most nem érhető el. Ellenőrizd a Supabase OAuth-beállításait."),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#05080B' }}>
      <StatusBar style="light" />
      {/* Approved 2026-12-29: language selector top-right, clear of the logo.
          Choosing any of the 32 languages switches the whole app at once
          (setAppLanguage emits LANGUAGE_CHANGED_EVENT, every useT screen
          re-renders) and persists for the next start. */}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t('chooseLanguage')}
        activeOpacity={0.82}
        onPress={() => setLangOpen(true)}
        style={{
          position: 'absolute', top: insets.top + 8, right: 16, zIndex: 20,
          flexDirection: 'row', alignItems: 'center', gap: 6,
          paddingHorizontal: 12, height: 36, borderRadius: 18,
          backgroundColor: 'rgba(14,20,38,0.78)',
          borderWidth: 1, borderColor: 'rgba(221,187,114,0.85)',
        }}
      >
        <Text style={{ fontSize: 15 }}>🌐</Text>
        <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
          {EUROPEAN_LANGUAGES.find((l) => l.code === lang)?.name ?? 'Magyar'}
        </Text>
        <Text style={{ color: '#DDBB72', fontSize: 12, fontWeight: '800' }}>⌄</Text>
      </TouchableOpacity>
      <Modal visible={langOpen} transparent animationType="fade" onRequestClose={() => setLangOpen(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setLangOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(3,6,14,0.72)', justifyContent: 'flex-end' }}
        >
          <View
            onStartShouldSetResponder={() => true}
            style={{
              maxHeight: '78%', margin: 14, marginBottom: insets.bottom + 14,
              borderRadius: 24, paddingVertical: 14,
              backgroundColor: 'rgba(13,18,36,0.97)',
              borderWidth: 1, borderColor: 'rgba(221,187,114,0.55)',
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '900', textAlign: 'center', marginBottom: 8 }}>
              🌐 {t('chooseLanguage')}
            </Text>
            <ScrollView>
              {EUROPEAN_LANGUAGES.map((l) => (
                <TouchableOpacity
                  key={l.code}
                  accessibilityRole="button"
                  accessibilityLabel={l.name}
                  activeOpacity={0.75}
                  onPress={() => { void setAppLanguage(l.code); setLangOpen(false); }}
                  style={{
                    flexDirection: 'row', alignItems: 'center',
                    paddingHorizontal: 22, paddingVertical: 13,
                    backgroundColor: lang === l.code ? 'rgba(221,187,114,0.16)' : 'transparent',
                  }}
                >
                  <Text style={{ flex: 1, color: '#FFFFFF', fontSize: 15, fontWeight: lang === l.code ? '900' : '600' }}>
                    {l.name}
                  </Text>
                  {lang === l.code && (
                    <Text style={{ color: '#DDBB72', fontSize: 16, fontWeight: '900' }}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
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
          accessibilityLabel={tr("Énekes, gamer és kalandor VORQYNE ruhában")}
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
              {t('welcomeHeadline')}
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
              {t('videos')}  ·  LIVE  ·  {t('community')}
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
              accessibilityLabel={t('login')}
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
                  {t('login')}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t('createAccount')}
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
                {t('createAccount')}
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
                {t('orContinue')}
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
