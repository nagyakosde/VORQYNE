import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import * as Linking from 'expo-linking';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from './Brand';
import { supabase } from './supabase';
import WelcomeNeonBackdrop from './components/WelcomeNeonBackdrop';

// High-density Android hero artwork; its outer edge is softened into the vector backdrop.
const heroArtwork = require('./assets/login-hero.png');
const topFilmStripFrames = [
  { source: require('./assets/welcome-creator.jpg'), scale: 1.25, x: -8, y: 0 },
  { source: require('./assets/gifts/aether.jpg'), scale: 1.35, x: 6, y: -4 },
  { source: require('./assets/gifts/prisma.jpg'), scale: 1.3, x: -5, y: 3 },
  { source: require('./assets/gifts/ignis.jpg'), scale: 1.4, x: 7, y: 0 },
  { source: require('./assets/gifts/velocity.jpg'), scale: 1.28, x: -7, y: -3 },
];
const bottomFilmStripFrames = [
  { source: require('./assets/gifts/noctis.jpg'), scale: 1.36, x: 6, y: 2 },
  { source: require('./assets/login-hero.jpg'), scale: 1.45, x: -10, y: 0 },
  { source: require('./assets/gifts/nexus.jpg'), scale: 1.32, x: 5, y: -4 },
  { source: require('./assets/gifts/gift-atlas.jpg'), scale: 1.5, x: -12, y: 4 },
  { source: require('./assets/welcome-creator.jpg'), scale: 1.55, x: 12, y: -6 },
];

const providers = [
  { provider: 'google', label: 'Google' },
  { provider: 'apple', label: 'Apple' },
  { provider: 'facebook', label: 'Facebook' },
] as const;

function GoogleMark() {
  return (
    <View style={{ width: 23, height: 23 }}>
      <View
        style={{
          position: 'absolute', top: 1, left: 1, width: 21, height: 21,
          borderRadius: 12, borderWidth: 3,
          borderTopColor: '#EA4335',
          borderRightColor: '#4285F4',
          borderBottomColor: '#34A853',
          borderLeftColor: '#FBBC05',
        }}
      />
      <View
        style={{
          position: 'absolute', right: 0, top: 10, width: 11, height: 3,
          borderRadius: 2, backgroundColor: '#4285F4',
        }}
      />
    </View>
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
        flex: 1, height: 46, borderRadius: 23,
        flexDirection: 'row', gap: 7,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'rgba(9,8,23,0.88)',
        borderWidth: 1.2, borderColor: '#8B6CC9',
        shadowColor: '#B23BEF', shadowOpacity: 0.28,
        shadowRadius: 12, shadowOffset: { width: 0, height: 0 },
        elevation: 5, opacity: loading ? 0.62 : 1,
      }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={C.purple} />
      ) : provider === 'google' ? (
        <GoogleMark />
      ) : provider === 'facebook' ? (
        <View
          style={{
            width: 25, height: 25, borderRadius: 13,
            backgroundColor: '#1877F2',
            alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Ionicons name="logo-facebook" size={19} color="#FFFFFF" />
        </View>
      ) : (
        <Ionicons name="logo-apple" size={25} color="#FFFFFF" />
      )}
      {!loading && <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>{label}</Text>}
    </TouchableOpacity>
  );
}

export default function Welcome() {
  const [loading, setLoading] = useState(false);
  const { width, height } = useWindowDimensions();
  const compact = height < 760;
  const artworkWidth = Math.min(width * 0.78, 335);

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
    <SafeAreaView style={{ flex: 1, backgroundColor: '#06040F' }}>
      <StatusBar style="light" backgroundColor="#06040F" />
      <LinearGradient
        colors={['#080611', '#070510', '#090617', '#06040F']}
        locations={[0, 0.38, 0.76, 1]}
        style={{ flex: 1, overflow: 'hidden' }}
      >
        <WelcomeNeonBackdrop />

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 24,
            paddingTop: compact ? 34 : 40,
            paddingBottom: compact ? 28 : 34,
          }}
        >
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: compact ? 12 : 15,
            }}
          >
            <BrandMark size={compact ? 38 : 42} />
            <View style={{ alignItems: 'center', marginTop: 4 }}>
              <Wordmark small />
              <Text
                style={{
                  color: '#C8BEDA', fontSize: 9, letterSpacing: 2.5,
                  fontWeight: '700', marginTop: 4,
                }}
              >
                CREATE · CONNECT · INSPIRE
              </Text>
            </View>
          </View>

          <View style={{ width: '112%', alignItems: 'center', justifyContent: 'center', marginBottom: compact ? 12 : 15, marginTop: 18 }}>
            <View
              pointerEvents="none"
              style={{
                position: 'absolute', left: -42, right: -42, top: -24, height: 86,
                transform: [{ rotate: '-7deg' }],
                backgroundColor: 'rgba(8,6,20,0.92)',
                borderTopWidth: 1.2, borderBottomWidth: 1.2,
                borderColor: 'rgba(216,167,255,0.72)',
                paddingVertical: 9, paddingHorizontal: 8,
                flexDirection: 'row', gap: 7,
                shadowColor: '#B23BEF', shadowOpacity: 0.42, shadowRadius: 18, elevation: 7,
              }}
            >
              {topFilmStripFrames.map((frame, index) => (
                <View key={index} style={{ flex: 1, borderRadius: 7, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', backgroundColor: '#17112B' }}>
                  <Image source={frame.source} resizeMode="cover" style={{ width: '100%', height: '100%', opacity: 0.94, transform: [{ scale: frame.scale }, { translateX: frame.x }, { translateY: frame.y }] }} />
                  <View style={{ position: 'absolute', top: 3, left: 4, right: 4, flexDirection: 'row', justifyContent: 'space-between' }}>
                    {[0,1,2].map(dot => <View key={dot} style={{ width: 5, height: 3, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.72)' }} />)}
                  </View>
                  <View style={{ position: 'absolute', bottom: 3, left: 4, right: 4, flexDirection: 'row', justifyContent: 'space-between' }}>
                    {[0,1,2].map(dot => <View key={dot} style={{ width: 5, height: 3, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.72)' }} />)}
                  </View>
                </View>
              ))}
            </View>
            <View
              pointerEvents="none"
              style={{
                position: 'absolute', left: -42, right: -42, bottom: -24, height: 86,
                transform: [{ rotate: '5deg' }],
                backgroundColor: 'rgba(8,6,20,0.92)',
                borderTopWidth: 1.2, borderBottomWidth: 1.2,
                borderColor: 'rgba(216,167,255,0.72)',
                paddingVertical: 9, paddingHorizontal: 8,
                flexDirection: 'row', gap: 7,
                shadowColor: '#B23BEF', shadowOpacity: 0.42, shadowRadius: 18, elevation: 7,
              }}
            >
              {bottomFilmStripFrames.map((frame, index) => (
                <View key={index} style={{ flex: 1, borderRadius: 7, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', backgroundColor: '#17112B' }}>
                  <Image source={frame.source} resizeMode="cover" style={{ width: '100%', height: '100%', opacity: 0.94, transform: [{ scale: frame.scale }, { translateX: frame.x }, { translateY: frame.y }] }} />
                  <View style={{ position: 'absolute', top: 3, left: 4, right: 4, flexDirection: 'row', justifyContent: 'space-between' }}>
                    {[0,1,2].map(dot => <View key={dot} style={{ width: 5, height: 3, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.72)' }} />)}
                  </View>
                  <View style={{ position: 'absolute', bottom: 3, left: 4, right: 4, flexDirection: 'row', justifyContent: 'space-between' }}>
                    {[0,1,2].map(dot => <View key={dot} style={{ width: 5, height: 3, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.72)' }} />)}
                  </View>
                </View>
              ))}
            </View>
          <View
            style={{
              width: artworkWidth,
              height: artworkWidth * 379 / 584,
              maxWidth: 370,
              borderRadius: 28,
              borderWidth: 1.2,
              borderColor: 'rgba(216,167,255,0.72)',
              backgroundColor: 'rgba(16,12,34,0.72)',
              transform: [{ rotate: '-2deg' }],
              marginBottom: 0,
              zIndex: 2,
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              shadowColor: '#D92BD8',
              shadowOpacity: 0.34,
              shadowRadius: 26,
              shadowOffset: { width: 0, height: 0 },
              elevation: 6,
            }}
          >
            <Image
              source={heroArtwork}
              resizeMode="cover"
              accessibilityLabel="A VORQYNE alkotója neonlila és kék fények között"
              style={{
                position: 'absolute',
                width: '108%',
                height: '108%',
                left: '-4%',
                top: '-4%',
                opacity: 0.98,
              }}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['#05030C', 'rgba(5,3,12,0.82)', 'rgba(5,3,12,0)']}
              locations={[0, 0.38, 1]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '19%' }}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(5,3,12,0)', 'rgba(5,3,12,0.82)', '#05030C']}
              locations={[0, 0.62, 1]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '19%' }}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['#05030C', 'rgba(5,3,12,0.78)', 'rgba(5,3,12,0)']}
              locations={[0, 0.42, 1]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '17%' }}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(5,3,12,0)', 'rgba(5,3,12,0.78)', '#05030C']}
              locations={[0, 0.58, 1]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '19%' }}
            />
            <View style={{ position: 'absolute', top: 14, left: 14, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(213,43,190,0.88)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)' }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFFFFF' }} />
              <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '900', letterSpacing: 1 }}>LIVE</Text>
            </View>
          </View>
          </View>

          <View style={{ alignItems: 'center', width: '100%', maxWidth: 410 }}>
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: compact ? 23 : 25,
                lineHeight: compact ? 28 : 31,
                fontWeight: '900',
                letterSpacing: -0.55,
                textAlign: 'center',
                paddingHorizontal: 4,
              }}
            >
              Oszd meg a pillanataidat a világgal!
            </Text>
            <Text
              style={{
                color: '#BDB6CA', fontSize: 14, letterSpacing: 0.45,
                marginTop: 8, textAlign: 'center',
              }}
            >
              Videók  ·  LIVE  ·  Közösség
            </Text>

            <View
              style={{
                flexDirection: 'row', alignItems: 'center',
                justifyContent: 'center', gap: 8,
                marginTop: compact ? 12 : 14,
                marginBottom: compact ? 14 : 16,
              }}
            >
              <View style={{ width: 22, height: 6, borderRadius: 5, backgroundColor: '#E52BD5' }} />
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
                width: '100%', height: compact ? 50 : 53,
                borderRadius: 32, overflow: 'hidden',
                borderWidth: 1.5, borderColor: '#FFD4F7',
                shadowColor: '#F02BC1', shadowOpacity: 0.62,
                shadowRadius: 18, shadowOffset: { width: 0, height: 0 },
                elevation: 9,
              }}
            >
              <LinearGradient
                colors={['#F02BC1', '#BD25DF', '#763CF2']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={{
                  flex: 1, alignItems: 'center', justifyContent: 'center',
                  borderRadius: 32,
                }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 14, letterSpacing: 0.8 }}>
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
                width: '100%', height: compact ? 48 : 51,
                borderRadius: 32, marginTop: 11,
                borderWidth: 1.4, borderColor: '#A995D8',
                backgroundColor: 'rgba(10, 7, 25, 0.82)',
                alignItems: 'center', justifyContent: 'center',
                shadowColor: '#8861D7', shadowOpacity: 0.22,
                shadowRadius: 12, shadowOffset: { width: 0, height: 0 },
                elevation: 4,
              }}
            >
              <Text style={{ color: '#F9F6FF', fontWeight: '900', fontSize: 14, letterSpacing: 1 }}>
                Fiók létrehozása
              </Text>
            </TouchableOpacity>

            <View
              style={{
                width: '100%', flexDirection: 'row', alignItems: 'center',
                gap: 12, marginTop: compact ? 14 : 16, marginBottom: 12,
              }}
            >
              <View style={{ flex: 1, height: 1, backgroundColor: '#6A587D' }} />
              <Text style={{ color: '#C1B8D0', fontSize: 12, letterSpacing: 0.25 }}>
                vagy folytatás
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: '#6A587D' }} />
            </View>

            <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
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
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}
